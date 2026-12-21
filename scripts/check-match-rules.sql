begin;
do $$
declare
 c integer; a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
 board jsonb:=to_jsonb(array_fill(1,array[64])); phone1 text:='+84912345678';
begin
 c:=public.match_create((select owner_id from public.settings where game_type='match3' limit 1),'qa-'||left(gen_random_uuid()::text,8),'QA');
 update public.settings set play_period='daily',active=true,match_rewards='[{"from":1,"to":2,"name":"QA","codes":[]}]' where id=c;
 perform public.match_start(c,a,phone1,board,1,null);
 perform public.match_save_rules(c,(select revision from public.settings where id=c),60,5);
 assert (select expires_at-started_at=interval '90 seconds' from public.match_sessions where id=a);
 begin
  perform public.match_start(c,b,phone1,board,1,null);
  raise exception 'parallel start allowed';
 exception when raise_exception then if sqlerrm<>'MATCH_IN_PROGRESS' then raise;end if;end;
 update public.match_sessions set expires_at=now()-interval '1 second',score=100 where id=a;
 perform public.match_start(c,b,phone1,board,1,null);
 assert (select expires_at-started_at=interval '60 seconds' from public.match_sessions where id=b);
 update public.match_sessions set expires_at=now()-interval '1 second',score=20 where id=b;
 for i in 3..5 loop
  perform public.match_start(c,gen_random_uuid(),phone1,board,1,null);
  update public.match_sessions set expires_at=now()-interval '1 second' where campaign_id=c;
 end loop;
 assert (public.match_result(c,b)->>'used')::integer=5;
 begin
  perform public.match_start(c,gen_random_uuid(),phone1,board,1,null);
  raise exception 'quota exceeded';
 exception when raise_exception then if sqlerrm<>'PLAY_LIMIT' then raise;end if;end;
 update public.match_sessions set started_at=now()-interval '2 days' where campaign_id=c;
 assert (public.match_result(c,b)->>'used')::integer=0;
 perform public.match_start(c,gen_random_uuid(),phone1,board,1,null);
 update public.match_sessions set expires_at=now()-interval '1 second' where campaign_id=c;
 assert (public.match_result(c,b)->>'used')::integer=1;
 assert (public.match_result(c,b)->>'id')::uuid=a;
 assert (select count(*)=1 and max(score)=100 from public.match_report(c,now(),50,0));
 update public.settings set active=false where id=c;
 assert public.match_finalize(c,(select revision from public.settings where id=c))=1;
 assert exists(select from public.match_awards where campaign_id=c and session_id=a);
end $$;
rollback;
