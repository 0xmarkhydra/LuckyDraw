-- Lucky Draw host-controlled lottery campaigns.
begin;
alter table public.settings drop constraint if exists settings_game_type_check;
alter table public.settings add constraint settings_game_type_check check(game_type in ('wheel','lottery','match3'));
alter table public.settings add column if not exists lottery_state jsonb, add column if not exists lottery_public jsonb;
create or replace function public.lottery_create(p_owner uuid,p_slug text,p_title text)
returns integer language plpgsql security invoker set search_path='' as $$
declare cid integer;
begin
 cid:=public.campaign_create_owned(p_owner,p_slug,p_title);
 update public.settings set game_type='lottery',description='Quay số may mắn theo mã hoặc danh sách cá nhân.' where id=cid;
 return cid;
end $$;
revoke execute on function public.lottery_create(uuid,text,text) from public,anon,authenticated;
grant execute on function public.lottery_create(uuid,text,text) to service_role;
commit;
