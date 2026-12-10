-- Digest for the scoped Railway-to-Supabase broker. The raw credential stays in Railway.
create table public.velyx_access_gateway (
  id boolean primary key default true check (id),
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$')
);
alter table public.velyx_access_gateway enable row level security;
revoke all on public.velyx_access_gateway from public, anon, authenticated;
grant select on public.velyx_access_gateway to service_role;
