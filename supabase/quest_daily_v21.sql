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
 if (select count(*) from public.match_sessions where campaign_id=p_campaign and phone=p_phone and (cfg.play_period='campaign' or started_at>=date_trunc('day',ts,'Asia/Ho_Chi_Minh')))>=coalesce(cfg.max_plays_per_phone,1) then raise exception 'PLAY_LIMIT';end if;
 if cfg.max_total_plays is not null and (select count(*) from public.match_sessions where campaign_id=p_campaign)>=cfg.max_total_plays then raise exception 'CAMPAIGN_LIMIT';end if;
 insert into public.match_sessions(id,campaign_id,phone,board,rng,started_at,expires_at,score_at,origin)
 values(p_id,p_campaign,p_phone,p_board,p_rng,ts,ts+make_interval(secs=>cfg.match_seconds),ts,p_origin) returning * into s;
 return to_jsonb(s);
end $function$
;

create or replace function public.match_result(p_campaign integer,p_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('rank',r.place,'best',r.score,'id',r.id,'used',
   (select count(*) from public.match_sessions where campaign_id=p_campaign and phone=s.phone and (cfg.play_period='campaign' or started_at>=date_trunc('day',now(),'Asia/Ho_Chi_Minh'))))
 from public.match_sessions s join public.settings cfg on cfg.id=s.campaign_id join (
   select id,phone,score,row_number() over(order by score desc,score_at,id) place
   from public.match_best(p_campaign,now())
 ) r on r.phone=s.phone
 where s.id=p_id and s.campaign_id=p_campaign and s.expires_at<=now()
$$;

update public.settings set play_period='daily',max_plays_per_phone=5
where slug='ssss' and game_type='match3' and match_variant='quest' and match_finalized_at is null;
