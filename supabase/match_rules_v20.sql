-- Serialize rule changes and starts on the campaign. Existing deadlines are immutable.
create index match_phone_scores on public.match_sessions(campaign_id,phone,score desc,score_at,id);
alter table public.match_sessions drop constraint match_sessions_campaign_id_phone_key;

create function public.match_save_rules(p_campaign integer,p_revision bigint,p_seconds integer,p_limit integer)
returns void language plpgsql security invoker set search_path='' as $$
declare cfg public.settings%rowtype;
begin
 select * into cfg from public.settings where id=p_campaign and game_type='match3' for update;
 if not found then raise exception 'CAMPAIGN_NOT_FOUND';end if;
 if cfg.match_finalized_at is not null then raise exception 'MATCH_FINALIZED';end if;
 if cfg.revision is distinct from p_revision then raise exception 'STALE_CONFIG';end if;
 if p_seconds is null or p_seconds not in (60,90,120) or p_limit is null or p_limit not between 1 and 10000 then raise exception 'INVALID_SETTINGS';end if;
 update public.settings set match_seconds=p_seconds,max_plays_per_phone=p_limit where id=p_campaign;
end $$;

CREATE OR REPLACE FUNCTION public.match_start(p_campaign integer, p_id uuid, p_phone text, p_board jsonb, p_rng bigint, p_origin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare cfg public.settings%rowtype; s public.match_sessions%rowtype; ts timestamptz;
begin
 select * into cfg from public.settings where id=p_campaign and game_type='match3' for update;
 if not found then raise exception 'CAMPAIGN_NOT_FOUND';end if;
 ts:=clock_timestamp();
 select * into s from public.match_sessions where id=p_id;
 if found then
  if s.campaign_id<>p_campaign or s.phone<>p_phone then raise exception 'INVALID_REQUEST';end if;
  return to_jsonb(s);
 end if;
 if not public.campaign_is_open(cfg,ts) or (cfg.ends_at is not null and cfg.ends_at<ts+make_interval(secs=>cfg.match_seconds)) then raise exception 'GAME_CLOSED';end if;
 if p_origin is not null and (not cfg.widget_enabled or (cardinality(cfg.widget_origins)>0 and not(p_origin=any(cfg.widget_origins)))) then raise exception 'WIDGET_DISABLED';end if;
 if exists(select 1 from public.match_sessions where campaign_id=p_campaign and phone=p_phone and expires_at>ts) then raise exception 'MATCH_IN_PROGRESS';end if;
 if (select count(*) from public.match_sessions where campaign_id=p_campaign and phone=p_phone)>=coalesce(cfg.max_plays_per_phone,1) then raise exception 'PLAY_LIMIT';end if;
 if cfg.max_total_plays is not null and (select count(*) from public.match_sessions where campaign_id=p_campaign)>=cfg.max_total_plays then raise exception 'CAMPAIGN_LIMIT';end if;
 insert into public.match_sessions(id,campaign_id,phone,board,rng,started_at,expires_at,score_at,origin)
 values(p_id,p_campaign,p_phone,p_board,p_rng,ts,ts+make_interval(secs=>cfg.match_seconds),ts,p_origin) returning * into s;
 return to_jsonb(s);
end $function$
;

create function public.match_best(p_campaign integer,p_cutoff timestamptz)
returns setof public.match_sessions language sql stable security invoker set search_path='' as $$
 select distinct on (phone) * from public.match_sessions
 where campaign_id=p_campaign and expires_at<=p_cutoff
 order by phone,score desc,score_at,id
$$;

CREATE OR REPLACE FUNCTION public.match_report(p_campaign integer, p_cutoff timestamp with time zone, p_limit integer, p_offset integer)
 RETURNS TABLE(rank bigint, phone text, score integer, score_at timestamp with time zone, started_at timestamp with time zone, origin text, reward text, code text, delivered_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select row_number() over(order by m.score desc,m.score_at,m.id),m.phone,m.score,m.score_at,m.started_at,m.origin,a.reward,a.code,a.delivered_at
 from public.match_best(p_campaign,least(p_cutoff,now())) m left join public.match_awards a on a.campaign_id=m.campaign_id and a.session_id=m.id
 order by m.score desc,m.score_at,m.id
 limit least(greatest(p_limit,1),500) offset greatest(p_offset,0)
$function$
;

CREATE OR REPLACE FUNCTION public.match_rank(p_campaign integer, p_limit integer, p_offset integer DEFAULT 0)
 RETURNS TABLE(rank bigint, phone text, score integer, score_at timestamp with time zone)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select row_number() over(order by m.score desc,m.score_at,m.id),m.phone,m.score,m.score_at from public.match_best(p_campaign,now()) m order by m.score desc,m.score_at,m.id limit least(greatest(p_limit,1),100) offset greatest(p_offset,0)
$function$
;

create function public.match_result(p_campaign integer,p_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('rank',r.place,'best',r.score,'id',r.id,'used',
   (select count(*) from public.match_sessions where campaign_id=p_campaign and phone=s.phone))
 from public.match_sessions s join (
   select id,phone,score,row_number() over(order by score desc,score_at,id) place
   from public.match_best(p_campaign,now())
 ) r on r.phone=s.phone
 where s.id=p_id and s.campaign_id=p_campaign and s.expires_at<=now()
$$;

CREATE OR REPLACE FUNCTION public.match_position(p_campaign integer, p_id uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
 select (public.match_result(p_campaign,p_id)->>'rank')::bigint
$function$;

CREATE OR REPLACE FUNCTION public.match_finalize(p_campaign integer, p_revision bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare cfg public.settings%rowtype; ts timestamptz; n integer;
begin
 select * into cfg from public.settings where id=p_campaign and game_type='match3' for update;
 if not found then raise exception 'CAMPAIGN_NOT_FOUND';end if;
 if cfg.match_finalized_at is not null then return (select count(*) from public.match_awards where campaign_id=p_campaign);end if;
 if cfg.revision is distinct from p_revision then raise exception 'STALE_CONFIG';end if;
 if cfg.active and (cfg.ends_at is null or cfg.ends_at>clock_timestamp()) then raise exception 'PAUSE_CAMPAIGN';end if;
 -- Synchronize with any move committed just before the timer expired.
 perform id from public.match_sessions where campaign_id=p_campaign order by id for update;
 ts:=clock_timestamp();
 if (cfg.ends_at is null or cfg.ends_at>ts) and not exists(select 1 from public.match_sessions where campaign_id=p_campaign) then raise exception 'MATCH_EMPTY';end if;
 if exists(select 1 from public.match_sessions where campaign_id=p_campaign and expires_at>ts) then raise exception 'MATCH_IN_PROGRESS';end if;
 insert into public.match_awards(campaign_id,session_id,rank,reward,code)
 select p_campaign,r.id,r.rank::integer,trim(tier->>'name'),tier->'codes'->>(r.rank::integer-(tier->>'from')::integer)
 from (select id,score,row_number() over(order by score desc,score_at,id) rank from public.match_best(p_campaign,ts)) r
 cross join jsonb_array_elements(cfg.match_rewards) tier
 where r.score>0 and r.rank between (tier->>'from')::integer and (tier->>'to')::integer;
 get diagnostics n=row_count;
 update public.settings set active=false,match_finalized_at=ts where id=p_campaign;
 return n;
end $function$
;

revoke execute on function public.match_best(integer,timestamptz), public.match_save_rules(integer,bigint,integer,integer), public.match_result(integer,uuid) from public,anon,authenticated;
grant execute on function public.match_best(integer,timestamptz), public.match_save_rules(integer,bigint,integer,integer), public.match_result(integer,uuid) to service_role;
