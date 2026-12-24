alter table public.settings add column results_date date,
 add constraint results_after_end check (results_date is null or ends_at is null or results_date >= (ends_at at time zone 'Asia/Ho_Chi_Minh')::date);

create function public.match_save_play_policy(p_campaign integer,p_revision bigint,p_seconds integer,p_limit integer,p_period text,p_date date)
returns void language plpgsql security invoker set search_path='' as $$
declare cfg public.settings%rowtype;
begin
 select * into cfg from public.settings where id=p_campaign and game_type='match3' for update;
 if not found then raise exception 'CAMPAIGN_NOT_FOUND';end if;
 if cfg.match_finalized_at is not null then raise exception 'MATCH_FINALIZED';end if;
 if cfg.revision is distinct from p_revision then raise exception 'STALE_CONFIG';end if;
 if p_period is null or p_period not in ('daily','campaign') or p_seconds is null or p_seconds not in (60,90,120) or p_limit is null or p_limit not between 1 and 10000 then raise exception 'INVALID_SETTINGS';end if;
 update public.settings set play_period=p_period,results_date=p_date,match_seconds=p_seconds,max_plays_per_phone=p_limit where id=p_campaign;
end $$;

revoke all on function public.match_save_play_policy(integer,bigint,integer,integer,text,date) from public,anon,authenticated;
grant execute on function public.match_save_play_policy(integer,bigint,integer,integer,text,date) to service_role;

update public.settings set results_date=date '2027-02-11'
where game_type='match3' and match_variant='quest' and slug in ('ssss','tet-may-man')
 and ends_at=timestamptz '2027-02-11 00:00:00+07' and match_finalized_at is null;
