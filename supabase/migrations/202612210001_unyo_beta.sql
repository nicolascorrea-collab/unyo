-- Apenas o dono das tabelas e o serviço têm acesso à lista. A API pública só aceita envios.
begin;
create table if not exists public.unyo_waitlist (
  email text not null, kind text not null check(kind in ('personal','business')),
  requested_at timestamptz not null default now(), primary key(email,kind)
);
create table if not exists public.unyo_suggestions (
  id bigint generated always as identity primary key, message text not null,
  version text not null, submitted_at timestamptz not null default now()
);
alter table public.unyo_waitlist enable row level security;
alter table public.unyo_suggestions enable row level security;
revoke all on public.unyo_waitlist, public.unyo_suggestions from public, anon, authenticated;
create or replace function public.unyo_invite_request(p_email text,p_kind text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if length(trim(p_email))>254 or trim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or p_kind not in ('personal','business') then
    raise exception 'invalid request' using errcode='22023';
  end if;
  insert into public.unyo_waitlist(email,kind) values(lower(trim(p_email)),p_kind) on conflict do nothing;
end $$;
create or replace function public.unyo_feedback(p_message text,p_version text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if length(trim(p_message)) not between 1 and 1000 or length(p_version)>20 then
    raise exception 'invalid request' using errcode='22023';
  end if;
  insert into public.unyo_suggestions(message,version) values(trim(p_message),p_version);
end $$;
revoke all on function public.unyo_invite_request(text,text), public.unyo_feedback(text,text) from public;
grant execute on function public.unyo_invite_request(text,text), public.unyo_feedback(text,text) to anon, authenticated;
commit;
