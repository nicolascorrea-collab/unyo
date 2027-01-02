-- 1) Devolver um pedido de IA passa a ser só do servidor. Antes, qualquer conta podia chamar refund_ai() e zerar o próprio limite.
create or replace function public.refund_ai_for(p_user uuid) returns void
 language sql security definer set search_path to ''
as $$
  update public.ai_usage set count = greatest(count - 1, 0)
  where user_id = p_user and day = (now() at time zone 'America/Sao_Paulo')::date;
$$;
revoke all on function public.refund_ai_for(uuid) from public, anon, authenticated;
grant execute on function public.refund_ai_for(uuid) to service_role;
-- A função antiga perde o acesso na migração 202701020004, depois que as funções novas estiverem no ar.

-- 2) Link temporário para o médico. O servidor guarda só o texto cifrado no aparelho. A chave fica depois do "#" do link e nunca chega aqui.
create table if not exists private.doctor_links(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cipher text not null check (length(cipher) between 40 and 120000 and cipher ~ '^[A-Za-z0-9_-]+$'),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  views integer not null default 0
);
create index if not exists doctor_links_user on private.doctor_links(user_id);
create index if not exists doctor_links_expires on private.doctor_links(expires_at);
alter table private.doctor_links enable row level security;
revoke all on private.doctor_links from public, anon, authenticated;

create or replace function public.doctor_link_create(p_cipher text, p_hours integer) returns uuid
 language plpgsql security definer set search_path to ''
as $$
declare uid uuid := auth.uid(); novo uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from public.members where user_id = uid) then raise exception 'not a member' using errcode = '42501'; end if;
  if p_hours is null or p_hours not in (1, 24, 168) then raise exception 'validade' using errcode = '22023'; end if;
  -- Uma criação por vez por pessoa, para o limite valer mesmo com pedidos juntos.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 7));
  delete from private.doctor_links where expires_at <= now();
  if (select count(*) from private.doctor_links where user_id = uid) >= 5 then raise exception 'limite de links' using errcode = 'PT409'; end if;
  insert into private.doctor_links(user_id, cipher, expires_at) values (uid, p_cipher, now() + make_interval(hours => p_hours)) returning id into novo;
  return novo;
end $$;

create or replace function public.doctor_link_list() returns table(id uuid, expires_at timestamptz, views integer)
 language sql stable security definer set search_path to ''
as $$ select l.id, l.expires_at, l.views from private.doctor_links l where l.user_id = auth.uid() and l.expires_at > now() order by l.created_at desc $$;

create or replace function public.doctor_link_revoke(p_id uuid) returns void
 language sql security definer set search_path to ''
as $$ delete from private.doctor_links where id = p_id and user_id = auth.uid() $$;

-- Quem tem o endereço lê o texto cifrado. Sem a chave, ele não serve para nada.
create or replace function public.doctor_link_read(p_id uuid) returns table(cipher text, expires_at timestamptz)
 language sql security definer set search_path to ''
as $$ update private.doctor_links l set views = l.views + 1 where l.id = p_id and l.expires_at > now() returning l.cipher, l.expires_at $$;

revoke all on function public.doctor_link_create(text, integer), public.doctor_link_list(), public.doctor_link_revoke(uuid), public.doctor_link_read(uuid) from public, anon, authenticated;
grant execute on function public.doctor_link_create(text, integer), public.doctor_link_list(), public.doctor_link_revoke(uuid) to authenticated;
grant execute on function public.doctor_link_read(uuid) to anon, authenticated;

-- Limpeza de hora em hora: o que venceu é apagado mesmo sem ninguém abrir o app.
select cron.schedule('doctor-links-limpeza', '17 * * * *', 'delete from private.doctor_links where expires_at <= now()');
