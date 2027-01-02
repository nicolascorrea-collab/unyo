-- Convites do Lazer: votação de data ou lugar e roteiro para amigos, sem conta.
-- O servidor guarda só texto cifrado no aparelho. A chave não vem junto: fica no link e na conta de quem criou.
create table if not exists private.convites(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cipher text not null check (length(cipher) between 40 and 24000 and cipher ~ '^[A-Za-z0-9_-]+$'),
  closed boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists convites_user on private.convites(user_id);
create index if not exists convites_expires on private.convites(expires_at);
create table if not exists private.convite_respostas(
  convite uuid not null references private.convites(id) on delete cascade,
  voter uuid not null,
  cipher text not null check (length(cipher) between 40 and 3000 and cipher ~ '^[A-Za-z0-9_-]+$'),
  updated_at timestamptz not null default now(),
  primary key (convite, voter)
);
alter table private.convites enable row level security;
alter table private.convite_respostas enable row level security;
revoke all on private.convites, private.convite_respostas from public, anon, authenticated;

create or replace function public.convite_create(p_cipher text, p_days integer) returns uuid
 language plpgsql security definer set search_path to ''
as $$
declare uid uuid := auth.uid(); novo uuid;
begin
  if uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from public.members where user_id = uid) then raise exception 'not a member' using errcode = '42501'; end if;
  if p_days is null or p_days not between 1 and 90 then raise exception 'validade' using errcode = '22023'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 11));
  delete from private.convites where user_id = uid and expires_at <= now();
  if (select count(*) from private.convites where user_id = uid) >= 20 then raise exception 'limite de convites' using errcode = 'PT409'; end if;
  insert into private.convites(user_id, cipher, expires_at) values (uid, p_cipher, now() + make_interval(days => p_days)) returning id into novo;
  return novo;
end $$;

-- Quem criou pode trocar o texto, encerrar a votação ou apagar.
create or replace function public.convite_update(p_id uuid, p_cipher text, p_closed boolean) returns boolean
 language plpgsql security definer set search_path to ''
as $$
begin
  update private.convites set cipher = coalesce(p_cipher, cipher), closed = coalesce(p_closed, closed)
  where id = p_id and user_id = auth.uid() and expires_at > now();
  return found;
end $$;
create or replace function public.convite_delete(p_id uuid) returns void
 language sql security definer set search_path to ''
as $$ delete from private.convites where id = p_id and user_id = auth.uid() $$;

-- Quem tem o link lê o convite e as respostas, tudo cifrado. O código de quem votou vai só como resumo, para ninguém trocar o voto de outra pessoa.
create or replace function public.convite_read(p_id uuid) returns table(cipher text, closed boolean, expires_at timestamptz, replies jsonb)
 language sql stable security definer set search_path to ''
as $$
  select c.cipher, c.closed, c.expires_at,
    coalesce((select jsonb_agg(jsonb_build_object('w', left(encode(sha256(convert_to(r.voter::text, 'UTF8')), 'hex'), 16), 'c', r.cipher) order by r.updated_at) from private.convite_respostas r where r.convite = c.id), '[]'::jsonb)
  from private.convites c where c.id = p_id and c.expires_at > now()
$$;
create or replace function public.convite_reply(p_id uuid, p_voter uuid, p_cipher text) returns void
 language plpgsql security definer set search_path to ''
as $$
declare aberto boolean;
begin
  if p_voter is null then raise exception 'voter' using errcode = '22023'; end if;
  -- Uma resposta por vez em cada convite, para o limite valer.
  select not c.closed into aberto from private.convites c where c.id = p_id and c.expires_at > now() for update;
  if aberto is null then raise exception 'convite' using errcode = 'PT404'; end if;
  if not aberto then raise exception 'encerrado' using errcode = 'PT409'; end if;
  if (select count(*) from private.convite_respostas r where r.convite = p_id and r.voter <> p_voter) >= 60 then raise exception 'cheio' using errcode = 'PT429'; end if;
  insert into private.convite_respostas(convite, voter, cipher) values (p_id, p_voter, p_cipher)
  on conflict (convite, voter) do update set cipher = excluded.cipher, updated_at = now();
end $$;

revoke all on function public.convite_create(text, integer), public.convite_update(uuid, text, boolean), public.convite_delete(uuid), public.convite_read(uuid), public.convite_reply(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.convite_create(text, integer), public.convite_update(uuid, text, boolean), public.convite_delete(uuid) to authenticated;
grant execute on function public.convite_read(uuid), public.convite_reply(uuid, uuid, text) to anon, authenticated;

select cron.schedule('convites-limpeza', '23 * * * *', 'delete from private.convites where expires_at <= now()');
