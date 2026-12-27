-- Avisos de remédio no mesmo caminho da água e do "Como foi seu dia" (push_care).
-- A tela bloqueada nunca mostra o nome do remédio. Repete uma vez, 15 minutos depois, se a dose não foi marcada.
create or replace function public.push_care(p_minutes integer default 5)
 returns table(user_id uuid, key text, name text, hhmm text, agent integer, endpoint text, p256dh text, auth text)
 language sql
 security definer
 set search_path to ''
as $function$
  with n as (select (now() at time zone 'America/Sao_Paulo') as agora),
  base as (
    select s.user_id, s.payload->'profile'->'health' as h,
           s.payload->'diary'->to_char(n.agora,'YYYY-MM-DD') as d, n.agora
    from public.states s join public.members m on m.user_id = s.user_id cross join n
    where s.payload->'profile'->'health' is not null
  ),
  -- Doses de hoje ainda sem marcação, em remédios ativos neste dia.
  doses as (
    select s.user_id, n.agora, t.hora,
           case when t.hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then t.hora::time end as at
    from public.states s join public.members m on m.user_id = s.user_id cross join n
    cross join lateral jsonb_array_elements(case when jsonb_typeof(s.payload->'meds') = 'array' then s.payload->'meds' else '[]'::jsonb end) r(med)
    cross join lateral jsonb_array_elements_text(case when jsonb_typeof(r.med->'times') = 'array' then r.med->'times' else '[]'::jsonb end) t(hora)
    where r.med->>'paused' is distinct from 'true'
      and coalesce(r.med->>'start','') <= to_char(n.agora,'YYYY-MM-DD')
      and coalesce(r.med->>'end','9999') >= to_char(n.agora,'YYYY-MM-DD')
      and (jsonb_typeof(r.med->'days') is distinct from 'array' or r.med->'days' = '[]'::jsonb
           or r.med->'days' @> to_jsonb(extract(dow from n.agora)::int))
      and s.payload->'doses'->to_char(n.agora,'YYYY-MM-DD')->((r.med->>'id') || ' ' || t.hora) is null
  ),
  slots as (
    -- Água: a cada 2 horas depois de acordar, até a hora de dormir, enquanto a meta do dia não foi cumprida.
    select b.user_id, 'agua ' || to_char(b.agora,'YYYY-MM-DD') || ' ' || k as key,
           'Hora de um copo de água. Faltam ' || to_char(greatest(0, (b.h->>'goal')::numeric - coalesce((b.d->>'water')::numeric,0))/1000.0, 'FM0D0') || ' L para a meta de hoje.' as name,
           to_char((b.h->>'wake')::time + make_interval(hours => 2*k), 'HH24:MI') as hhmm, 0 as agent,
           (b.h->>'wake')::time + make_interval(hours => 2*k) as at, b.agora
    from base b cross join generate_series(1,8) k
    where coalesce((b.h->>'water')::boolean,false)
      and b.h->>'wake' ~ '^\d{2}:\d{2}$' and b.h->>'goal' ~ '^\d+(\.\d+)?$'
      and coalesce((b.d->>'water')::numeric,0) < (b.h->>'goal')::numeric
      and (b.h->>'wake')::time + make_interval(hours => 2*k) > (b.h->>'wake')::time
      and (b.h->>'sleep' !~ '^\d{2}:\d{2}$' or (b.h->>'sleep')::time <= (b.h->>'wake')::time
           or (b.h->>'wake')::time + make_interval(hours => 2*k) < (b.h->>'sleep')::time)
    union all
    -- Como foi seu dia: no horário escolhido, se o humor de hoje ainda não foi marcado.
    select b.user_id, 'dia ' || to_char(b.agora,'YYYY-MM-DD'), 'Como foi seu dia? Toque para marcar.',
           b.h->>'checkinAt', 0, (b.h->>'checkinAt')::time, b.agora
    from base b
    where coalesce((b.h->>'checkin')::boolean,false) and b.h->>'checkinAt' ~ '^\d{2}:\d{2}$' and b.d->'mood' is null
    union all
    -- Remédios: um aviso por horário, mesmo com vários remédios juntos.
    select x.user_id, 'remedio ' || to_char(x.agora,'YYYY-MM-DD') || ' ' || x.hora || ' ' || r,
           case when count(*) = 1 then case r when 0 then 'Hora do seu remédio.' else 'Já tomou o remédio das ' || x.hora || '?' end
                else case r when 0 then 'Hora dos seus ' || count(*) || ' remédios.' else 'Já tomou os remédios das ' || x.hora || '?' end end,
           x.hora, 0, x.at + make_interval(mins => 15*r), x.agora
    from doses x cross join generate_series(0,1) r
    where x.at is not null and x.at + make_interval(mins => 15*r) >= x.at
    group by x.user_id, x.agora, x.hora, x.at, r
  ),
  due as (
    select * from slots
    where (agora::date + at) >= agora - interval '1 minute'
      and (agora::date + at) < agora + make_interval(mins => greatest(1, least(p_minutes, 30)))
  )
  select d.user_id, d.key, d.name, d.hhmm, d.agent, p.endpoint, p.p256dh, p.auth
  from due d join private.push_subs p on p.user_id = d.user_id
  where not exists (select 1 from private.push_sent x where x.user_id = d.user_id and x.key = d.key);
$function$;
revoke all on function public.push_care(integer) from public, anon, authenticated;
grant execute on function public.push_care(integer) to service_role;
