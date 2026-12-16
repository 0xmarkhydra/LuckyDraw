begin;
alter table public.settings add column match_variant text
 check (match_variant is null or (game_type='match3' and match_variant='quest'));

create function public.quest_create(p_owner uuid,p_slug text,p_title text)
returns integer language plpgsql security invoker set search_path='' as $$
declare cid integer;
begin
 cid:=public.match_create(p_owner,p_slug,p_title);
 update public.settings set match_variant='quest',description='Cùng Reka ghép biểu tượng tri thức và chinh phục Top 20.' where id=cid;
 return cid;
end $$;
revoke execute on function public.quest_create(uuid,text,text) from public,anon,authenticated;
grant execute on function public.quest_create(uuid,text,text) to service_role;
commit;
