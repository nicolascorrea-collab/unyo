-- "Avisar alguém se eu esquecer": uma pessoa do mesmo Family recebe um aviso quando a dose não foi marcada.
-- Estado de quem toma: payload.profile.health.buddy = {user, name, after}. O nome salvo ali nunca é usado aqui.
-- push_care devolve a linha com o user_id de quem RECEBE, então a função "lembretes" não muda:
-- ela confere as preferências, entrega e marca como enviado para essa pessoa.
-- Depende de public.org_members(org_id, user_id, kind). Se um nome for outro, a criação falha e a versão atual continua valendo.
--
-- Cada pessoa tem o seu relógio: payload.profile.tz (nome IANA, ex.: "Asia/Dubai"). Sem fuso válido, vale America/Sao_Paulo.
-- O aviso de confiança segue o fuso de quem toma o remédio.
-- Dose adiada no app (payload.snoozes) só avisa no novo horário. O aviso de confiança continua contando do original.
-- Remédio de quem a pessoa cuida (med.who) tem aviso próprio, sem dizer de quem é.
-- Também aceita "every" no remédio (a cada N dias, de 2 a 90, a partir de "start") e deixa de quebrar com
-- valores malformados: antes, um único estado ruim interrompia os avisos de todo mundo.
create or replace function public.push_care(p_minutes integer default 5)
 returns table(user_id uuid, key text, name text, hhmm text, agent integer, endpoint text, p256dh text, auth text)
 language sql
 security definer
 set search_path to ''
as $function$
  -- A lista de fusos é lida uma vez por chamada.
  with fusos as materialized (select distinct z.name from pg_catalog.pg_timezone_names z),
  -- "agora" de cada pessoa. Dele saem o dia, o horário e as chaves de todos os avisos abaixo.
  n as materialized (
    select s.user_id, s.payload, now() at time zone coalesce(f.name, 'America/Sao_Paulo') as agora
    from public.states s join public.members m on m.user_id = s.user_id
    left join fusos f on f.name = s.payload->'profile'->>'tz'
  ),
  -- Cada valor só é convertido depois de conferido. O que não serve vira nulo.
  base as (
    select n.user_id, r.h, r.d, n.agora,
           lower(r.h->>'water') in ('true','t','yes','y','on','1') as quer_agua,
           lower(r.h->>'checkin') in ('true','t','yes','y','on','1') as quer_dia,
           case when r.h->>'wake' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (r.h->>'wake')::time end as acorda,
           case when r.h->>'sleep' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (r.h->>'sleep')::time end as dorme,
           case when r.h->>'checkinAt' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then (r.h->>'checkinAt')::time end as dia_as,
           case when r.h->>'goal' ~ '^[0-9]{1,9}([.][0-9]{1,30})?$' then (r.h->>'goal')::numeric end as meta,
           case when r.d->>'water' ~ '^-?[0-9]{1,9}([.][0-9]{1,30})?$' then (r.d->>'water')::numeric else 0 end as bebeu,
           -- Pessoa de confiança e espera. Fora de 30, 60 ou 120 vale o padrão, 60.
           lower(r.h->'buddy'->>'user') as confia,
           case r.h->'buddy'->>'after' when '30' then interval '30 minutes' when '120' then interval '2 hours' else interval '1 hour' end as espera,
           -- Só o primeiro nome. Se parecer link, e-mail ou código, sai um texto neutro.
           case when jsonb_typeof(n.payload->'name') = 'string' and r.nome <> '' and r.nome !~ '[[:cntrl:]/:@<>.\\]' then left(r.nome, 20)
                else 'Alguém da sua Family' end as quem
    from n
    cross join lateral (select n.payload->'profile'->'health' as h,
                               n.payload->'diary'->to_char(n.agora,'YYYY-MM-DD') as d,
                               split_part(btrim(regexp_replace(left(n.payload->>'name', 80), '\s+', ' ', 'g')), ' ', 1) as nome) r
    where n.payload->'profile'->'health' is not null
  ),
  -- Doses de hoje ainda sem marcação, em remédios ativos neste dia.
  doses as (
    select n.user_id, n.agora, t.hora,
           case when t.hora ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then t.hora::time end as at,
           coalesce(r.med->>'who','') <> '' as de_outra,
           case when z.adia ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and z.adia > t.hora then z.adia::time end as adia
    from n
    cross join lateral jsonb_array_elements(case when jsonb_typeof(n.payload->'meds') = 'array' then n.payload->'meds' else '[]'::jsonb end) r(med)
    cross join lateral jsonb_array_elements_text(case when jsonb_typeof(r.med->'times') = 'array' then r.med->'times' else '[]'::jsonb end) t(hora)
    cross join lateral (select n.payload->'snoozes'->to_char(n.agora,'YYYY-MM-DD')->>((r.med->>'id') || ' ' || t.hora) as adia) z
    where r.med->>'paused' is distinct from 'true'
      and coalesce(r.med->>'start','') <= to_char(n.agora,'YYYY-MM-DD')
      and coalesce(r.med->>'end','9999') >= to_char(n.agora,'YYYY-MM-DD')
      and (jsonb_typeof(r.med->'days') is distinct from 'array' or r.med->'days' = '[]'::jsonb
           or r.med->'days' @> to_jsonb(extract(dow from n.agora)::int))
      -- Tratamento que começou no meio do dia: nada antes da primeira dose, e o último dia só completa a conta.
      and not coalesce(r.med->>'start' = to_char(n.agora,'YYYY-MM-DD') and t.hora < r.med->>'first', false)
      and not coalesce(r.med->>'wrap' = 'true' and r.med->>'end' = to_char(n.agora,'YYYY-MM-DD') and t.hora >= r.med->>'first', false)
      -- A cada N dias, contando do primeiro. Sem "start" ou com N inválido, vale todo dia, como no app.
      and case when r.med->>'every' ~ '^([2-9]|[1-8][0-9]|90)$' and coalesce(r.med->>'start','') <> '' then
                 case when r.med->>'start' ~ '^[12][0-9]{3}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' then
                   (n.agora::date - (make_date(left(r.med->>'start',4)::int, substr(r.med->>'start',6,2)::int, 1)
                                     + (right(r.med->>'start',2)::int - 1))) % (r.med->>'every')::int = 0
                 else false end
               else true end
      and n.payload->'doses'->to_char(n.agora,'YYYY-MM-DD')->((r.med->>'id') || ' ' || t.hora) is null
  ),
  slots as (
    -- Água: a cada 2 horas depois de acordar, até a hora de dormir, enquanto a meta do dia não foi cumprida.
    select b.user_id, 'agua ' || to_char(b.agora,'YYYY-MM-DD') || ' ' || k as key,
           'Hora de um copo de água. Faltam ' || to_char(greatest(0, b.meta - b.bebeu)/1000.0, 'FM0D0') || ' L para a meta de hoje.' as name,
           to_char(b.acorda + make_interval(hours => 2*k), 'HH24:MI') as hhmm, 0 as agent,
           b.acorda + make_interval(hours => 2*k) as at, b.agora
    from base b cross join generate_series(1,8) k
    where b.quer_agua and b.acorda is not null and b.meta is not null
      and b.bebeu < b.meta
      and b.acorda + make_interval(hours => 2*k) > b.acorda
      and b.h->>'sleep' is not null
      and (b.dorme is null or b.dorme <= b.acorda or b.acorda + make_interval(hours => 2*k) < b.dorme)
    union all
    -- Como foi seu dia: no horário escolhido, se o humor de hoje ainda não foi marcado.
    select b.user_id, 'dia ' || to_char(b.agora,'YYYY-MM-DD'), 'Como foi seu dia? Toque para marcar.',
           b.h->>'checkinAt', 0, b.dia_as, b.agora
    from base b
    where b.quer_dia and b.dia_as is not null and b.d->'mood' is null
    union all
    -- Remédios: um aviso por horário, mesmo com vários remédios juntos.
    select x.user_id, 'remedio ' || to_char(x.agora,'YYYY-MM-DD') || ' ' || x.hora || ' ' || r || case when x.de_outra then ' c' else '' end,
           case when x.de_outra then case r when 0 then 'Hora do remédio de quem você cuida.' else 'Já deu o remédio das ' || x.hora || '?' end
                when count(*) = 1 then case r when 0 then 'Hora do seu remédio.' else 'Já tomou o remédio das ' || x.hora || '?' end
                else case r when 0 then 'Hora dos seus ' || count(*) || ' remédios.' else 'Já tomou os remédios das ' || x.hora || '?' end end,
           x.hora, 0, x.at + make_interval(mins => 15*r), x.agora
    from doses x cross join generate_series(0,1) r
    where x.at is not null and x.adia is null and x.at + make_interval(mins => 15*r) >= x.at
    group by x.user_id, x.agora, x.hora, x.at, r, x.de_outra
    union all
    -- Adiado: um aviso só, no horário escolhido.
    select x.user_id, 'remedio ' || to_char(x.agora,'YYYY-MM-DD') || ' ' || x.hora || ' a ' || to_char(x.adia,'HH24:MI') || case when x.de_outra then ' c' else '' end,
           case when x.de_outra then 'Você pediu para lembrar do remédio das ' || x.hora || ' de quem você cuida.' else 'Você pediu para lembrar do remédio das ' || x.hora || '.' end,
           to_char(x.adia,'HH24:MI'), 0, x.adia, x.agora
    from doses x
    where x.at is not null and x.adia is not null
    group by x.user_id, x.agora, x.hora, x.adia, x.de_outra
  ),
  -- Pessoa de confiança: um aviso por horário, sem nome, dose nem quantidade de remédios.
  -- As duas pessoas precisam estar no mesmo Family AGORA. Quem sai do grupo deixa de receber.
  confianca as (
    select distinct par.user_id,
           'cuidado:' || x.user_id || ':' || to_char(x.agora,'YYYY-MM-DD') || ':' || x.hora as key,
           b.quem || ' ainda não marcou o remédio das ' || x.hora || '. Vale dar um oi?' as name,
           x.hora as hhmm, 0 as agent
    from doses x
    join base b on b.user_id = x.user_id
    join public.org_members eu on eu.user_id = x.user_id and eu.kind = 'family'
    join public.org_members par on par.org_id = eu.org_id and par.kind = 'family'
                               and par.user_id <> x.user_id and par.user_id::text = b.confia
    -- Nunca antes da hora: a janela olha para trás e tolera um ciclo perdido do agendador.
    -- A conta é sempre sobre a dose de hoje: se a espera passa da meia-noite, não avisa.
    -- Só os remédios da própria pessoa: o de quem ela cuida não entra.
    where x.at is not null and not x.de_outra
      and x.agora >= x.agora::date + x.at + b.espera
      and x.agora < x.agora::date + x.at + b.espera + make_interval(mins => greatest(1, least(p_minutes, 30)) + 10)
  ),
  due as (
    select s.user_id, s.key, s.name, s.hhmm, s.agent from slots s
    where (s.agora::date + s.at) >= s.agora - interval '1 minute'
      and (s.agora::date + s.at) < s.agora + make_interval(mins => greatest(1, least(p_minutes, 30)))
    union all
    select c.user_id, c.key, c.name, c.hhmm, c.agent from confianca c
  )
  select d.user_id, d.key, d.name, d.hhmm, d.agent, p.endpoint, p.p256dh, p.auth
  from due d join private.push_subs p on p.user_id = d.user_id
  where not exists (select 1 from private.push_sent x where x.user_id = d.user_id and x.key = d.key);
$function$;
revoke all on function public.push_care(integer) from public, anon, authenticated;
grant execute on function public.push_care(integer) to service_role;
