-- Avisos de tarefas e hábitos no relógio de cada pessoa (payload.profile.tz). Sem fuso válido, America/Sao_Paulo.
-- São as funções que já estavam em produção, com o fuso por pessoa e conversões que não quebram com um estado ruim.
create or replace function public.push_due(p_minutes integer default 5)
 returns table(user_id uuid, key text, name text, hhmm text, agent integer, endpoint text, p256dh text, auth text)
 language sql
 security definer
 set search_path to ''
as $function$
  with fusos as materialized (select distinct z.name from pg_catalog.pg_timezone_names z),
  n as materialized (
    select s.user_id, s.payload, now() at time zone coalesce(f.name, 'America/Sao_Paulo') as agora
    from public.states s join public.members m on m.user_id = s.user_id
    left join fusos f on f.name = s.payload->'profile'->>'tz'
  ),
  tarefas as materialized (
    select n.user_id, n.agora, t.tk, t.tk->>'name' as name, t.tk->>'time' as hhmm, t.tk->>'date' as dia
    from n cross join lateral jsonb_array_elements(case when jsonb_typeof(n.payload->'tasks') = 'array' then n.payload->'tasks' else '[]'::jsonb end) t(tk)
    where coalesce(t.tk->>'done', 'false') <> 'true'
      and coalesce(t.tk->>'remind', '') <> 'off'
      and t.tk->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      -- Texto AAAA-MM-DD compara como data, sem converter valores estranhos.
      and t.tk->>'date' ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
      and t.tk->>'date' between to_char(n.agora, 'YYYY-MM-DD') and to_char(n.agora + interval '8 days', 'YYYY-MM-DD')
  ),
  due as (
    select user_id, name, hhmm, case when tk->>'agent' ~ '^[0-6]$' then (tk->>'agent')::int else 2 end as agent,
           dia || ' ' || hhmm || ' ' || md5(name) as key,
           -- quando avisar: horário da tarefa menos o aviso escolhido (padrão: na hora)
           make_date(left(dia,4)::int, substr(dia,6,2)::int, 1) + (right(dia,2)::int - 1) + hhmm::time
             - make_interval(mins => case when tk->>'remind' ~ '^[0-9]{1,6}$' then least((tk->>'remind')::int, 10080) else 0 end) as at,
           agora
    from tarefas
  )
  select d.user_id, d.key, d.name, d.hhmm, d.agent, p.endpoint, p.p256dh, p.auth
  from due d join private.push_subs p on p.user_id = d.user_id
  where d.at >= d.agora - interval '1 minute'
    and d.at < d.agora + make_interval(mins => greatest(1, least(p_minutes, 30)))
    and not exists (select 1 from private.push_sent x where x.user_id = d.user_id and x.key = d.key);
$function$;
revoke all on function public.push_due(integer) from public, anon, authenticated;
grant execute on function public.push_due(integer) to service_role;

create or replace function public.push_habits(p_minutes integer default 5)
 returns table(user_id uuid, key text, name text, hhmm text, agent integer, endpoint text, p256dh text, auth text)
 language sql
 security definer
 set search_path to ''
as $function$
  with fusos as materialized (select distinct z.name from pg_catalog.pg_timezone_names z),
  n as materialized (
    select s.user_id, s.payload, now() at time zone coalesce(f.name, 'America/Sao_Paulo') as agora
    from public.states s join public.members m on m.user_id = s.user_id
    left join fusos f on f.name = s.payload->'profile'->>'tz'
  ),
  due as materialized (
    select n.user_id, 'habito ' || to_char(n.agora,'YYYY-MM-DD') || ' ' || md5(h->>'name') as key,
           h->>'name' as name, h->>'time' as hhmm, case when h->>'agent' ~ '^[0-6]$' then (h->>'agent')::int else 0 end as agent, n.agora
    from n cross join lateral jsonb_array_elements(case when jsonb_typeof(n.payload->'habits') = 'array' then n.payload->'habits' else '[]'::jsonb end) t(h)
    where h->>'time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
      -- dias da semana do hábito (sem lista = todo dia); 0 = domingo
      and (jsonb_typeof(h->'freq') is distinct from 'array' or h->'freq' = '[]'::jsonb
           or h->'freq' @> to_jsonb(extract(dow from n.agora)::int))
      -- ainda não marcado hoje
      and not coalesce(h->'days' @> to_jsonb(to_char(n.agora,'YYYY-MM-DD')), false)
  )
  select d.user_id, d.key, d.name, d.hhmm, d.agent, p.endpoint, p.p256dh, p.auth
  from due d join private.push_subs p on p.user_id = d.user_id
  where d.agora::date + d.hhmm::time >= d.agora - interval '1 minute'
    and d.agora::date + d.hhmm::time < d.agora + make_interval(mins => greatest(1, least(p_minutes, 30)))
    and not exists (select 1 from private.push_sent x where x.user_id = d.user_id and x.key = d.key);
$function$;
revoke all on function public.push_habits(integer) from public, anon, authenticated;
grant execute on function public.push_habits(integer) to service_role;
