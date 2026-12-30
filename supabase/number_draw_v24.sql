alter table public.settings add column if not exists wheel_variant text;
alter table public.settings drop constraint if exists settings_wheel_variant_check;
alter table public.settings add constraint settings_wheel_variant_check check (wheel_variant is null or (game_type='wheel' and wheel_variant='lottery'));

create or replace function public.number_draw_create(p_owner uuid,p_slug text,p_title text)
returns integer language plpgsql security invoker set search_path='' as $$
declare cid integer;
begin
 cid:=public.campaign_create_owned(p_owner,p_slug,p_title);
 update public.settings set wheel_variant='lottery',description='Quay số để nhận quà may mắn.' where id=cid;
 return cid;
end $$;
revoke execute on function public.number_draw_create(uuid,text,text) from public,anon,authenticated;
grant execute on function public.number_draw_create(uuid,text,text) to service_role;
