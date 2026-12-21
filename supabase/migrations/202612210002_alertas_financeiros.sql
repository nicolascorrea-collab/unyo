-- Um resumo diário por pessoa. O agendador chama apenas pela função de serviço.
begin;
create table if not exists public.unyo_finance_notified (
 user_id uuid primary key references auth.users(id) on delete cascade,
 sent_on date not null
);
alter table public.unyo_finance_notified enable row level security;
revoke all on public.unyo_finance_notified from public,anon,authenticated;
create or replace function public.unyo_finance_due(p_day date)
returns table(user_id uuid, overdue boolean, today boolean, upcoming boolean, card boolean)
language sql security definer set search_path='' as $$
 with candidates as (
  select s.user_id, s.payload::jsonb as data
  from public.states s join public.members m on m.user_id=s.user_id
  where not exists (select 1 from public.unyo_finance_notified n where n.user_id=s.user_id and n.sent_on>=p_day)
    and (s.payload::jsonb->'bills') is not null
  order by s.user_id
 ), items as (
  select c.user_id,b,original,occurrence,month_key,c.data->'money' as money
  from candidates c
  cross join lateral jsonb_array_elements(case when jsonb_typeof(c.data->'bills')='array' then c.data->'bills' else '[]' end) b
  cross join lateral (values(b->>'date')) x(original)
  cross join lateral (values(p_day-1),(p_day),(p_day+3)) d(occurrence)
  cross join lateral (values(to_char(occurrence,'YYYY-MM'))) k(month_key)
  where original~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and original<=to_char(occurrence,'YYYY-MM-DD')
    and (b->>'income') is distinct from 'true' and (b->>'stop' is null or b->>'stop'>month_key)
    and case when b->>'repeat'='true' then
      extract(day from occurrence)=least(right(original,2)::int,extract(day from (date_trunc('month',occurrence)+interval '1 month - 1 day')))
      else original=to_char(occurrence,'YYYY-MM-DD') end
 ), due as (
  select i.user_id,occurrence,(b->>'cardId') is not null as is_card
  from items i
  cross join lateral (
   select count(*) as payments,coalesce(sum(case when (t->>'amount')~'^-?[0-9]{1,15}$' then -(t->>'amount')::numeric else 0 end),0) as paid
   from jsonb_array_elements(case when jsonb_typeof(money)='array' then money else '[]' end) t
   where t->>'ref'=(b->>'id')||':'||month_key
  ) amounts
  where (b->>'id') is not null and case when b->>'amount'~'^[0-9]{1,15}$' then
   (b->>'amount')::numeric>0 and (payments=0 or ((b->>'cardId') is not null and paid<(b->>'amount')::numeric)) else false end
 )
 select d.user_id,bool_or(occurrence<p_day),bool_or(occurrence=p_day),bool_or(occurrence>p_day),bool_or(is_card)
 from due d group by d.user_id order by d.user_id limit 100
$$;
revoke all on function public.unyo_finance_due(date) from public,anon,authenticated;
grant execute on function public.unyo_finance_due(date) to service_role;
grant select,insert,update on public.unyo_finance_notified to service_role;
commit;
