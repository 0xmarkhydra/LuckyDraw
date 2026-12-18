create table public.quest_demo_scores (
 player uuid primary key,
 last_round bigint not null,
 score integer not null check(score >= 0),
 achieved_at timestamptz not null default clock_timestamp()
);
alter table public.quest_demo_scores enable row level security;
revoke all on public.quest_demo_scores from public,anon,authenticated;
grant select,insert,update on public.quest_demo_scores to service_role;
create index quest_demo_order on public.quest_demo_scores(score desc,achieved_at,player);

create function public.quest_demo_board(p_player uuid,p_round bigint,p_score integer,p_offset integer)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
 if p_round is not null then
  insert into public.quest_demo_scores as s(player,last_round,score) values(p_player,p_round,p_score)
  on conflict(player) do update set last_round=excluded.last_round,
   score=greatest(s.score,excluded.score),
   achieved_at=case when excluded.score>s.score then excluded.achieved_at else s.achieved_at end
  where s.last_round<excluded.last_round;
 end if;
 return (with ranked as (
  select player,score,row_number() over(order by score desc,achieved_at,player) as rank from public.quest_demo_scores
 ) select jsonb_build_object('best',max(score) filter(where player=p_player),
  'rank',max(rank) filter(where player=p_player),
  'total',count(*),'rows',coalesce(jsonb_agg(jsonb_build_object('rank',rank,'score',score) order by rank) filter(where rank>p_offset and rank<=p_offset+50),'[]'::jsonb))
 from ranked);
end $$;
revoke execute on function public.quest_demo_board(uuid,bigint,integer,integer) from public,anon,authenticated;
grant execute on function public.quest_demo_board(uuid,bigint,integer,integer) to service_role;
