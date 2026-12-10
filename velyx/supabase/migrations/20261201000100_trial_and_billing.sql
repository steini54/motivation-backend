-- Access and billing tables are writable only by the trusted VELYX API.
create table public.velyx_guest_claims (
  token_hash text primary key,
  account_id uuid not null references auth.users(id) on delete cascade
);
create index velyx_guest_claims_account on public.velyx_guest_claims(account_id);

create table public.velyx_trial_attempts (
  id uuid primary key default gen_random_uuid(),
  guest_key text,
  account_id uuid references auth.users(id) on delete cascade,
  pair text not null check (pair in ('it', 'fr', 'en')),
  expires_at timestamptz not null default now() + interval '5 minutes',
  used boolean not null default false,
  check ((guest_key is null) <> (account_id is null))
);
create index velyx_trial_guest on public.velyx_trial_attempts(guest_key, pair) where guest_key is not null;
create index velyx_trial_account on public.velyx_trial_attempts(account_id, pair) where account_id is not null;

create table public.velyx_billing (
  account_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique,
  active boolean not null default false,
  checked_at timestamptz
);

alter table public.velyx_guest_claims enable row level security;
alter table public.velyx_trial_attempts enable row level security;
alter table public.velyx_billing enable row level security;
revoke all on public.velyx_guest_claims, public.velyx_trial_attempts, public.velyx_billing from public, anon, authenticated;
grant select, insert, update, delete on public.velyx_guest_claims, public.velyx_trial_attempts, public.velyx_billing to service_role;

create function public.velyx_trial_access(
  operation text, guest_hash text default null, input_account uuid default null,
  input_pair text default null, attempt_id uuid default null
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  claimed_by uuid;
  reservation uuid;
  current_pair text;
  available integer;
  remaining jsonb := '{}'::jsonb;
begin
  -- Claims, reservations and settlement share a short transaction lock.
  perform pg_catalog.pg_advisory_xact_lock(72294162);
  if operation = 'commit' then
    update public.velyx_trial_attempts set used = true
      where id = attempt_id and not used and expires_at > now();
    return jsonb_build_object('ok', found);
  elsif operation = 'release' then
    delete from public.velyx_trial_attempts where id = attempt_id and not used;
    return jsonb_build_object('ok', true);
  end if;

  if operation not in ('status', 'reserve')
    or (input_account is null and guest_hash is null)
    or (operation = 'reserve' and (input_pair is null or input_pair not in ('it', 'fr', 'en'))) then
    raise exception 'Invalid VELYX trial operation';
  end if;

  if guest_hash is not null then
    select account_id into claimed_by from public.velyx_guest_claims where token_hash = guest_hash;
    if claimed_by is null and input_account is not null then
      insert into public.velyx_guest_claims(token_hash, account_id) values (guest_hash, input_account);
      update public.velyx_trial_attempts set account_id = input_account, guest_key = null where guest_key = guest_hash;
    elsif claimed_by is not null and input_account is null then
      return jsonb_build_object('claimed', true);
    end if;
    -- A guest token already claimed by another account can never transfer usage to this one.
  end if;

  if operation = 'reserve' then
    select greatest(0, 2 - count(*)) into available from public.velyx_trial_attempts
      where pair = input_pair and (used or expires_at > now())
        and ((input_account is not null and account_id = input_account)
          or (input_account is null and guest_key = guest_hash));
    if available > 0 then
      insert into public.velyx_trial_attempts(guest_key, account_id, pair)
        values (case when input_account is null then guest_hash end, input_account, input_pair)
        returning id into reservation;
    end if;
    return jsonb_build_object('id', reservation, 'remaining', greatest(0, available - (reservation is not null)::int));
  end if;

  foreach current_pair in array array['it', 'fr', 'en'] loop
    select greatest(0, 2 - count(*)) into available from public.velyx_trial_attempts
      where pair = current_pair and (used or expires_at > now())
        and ((input_account is not null and account_id = input_account)
          or (input_account is null and guest_key = guest_hash));
    remaining := remaining || jsonb_build_object(current_pair, available);
  end loop;
  return jsonb_build_object('remaining', remaining);
end
$$;

revoke execute on function public.velyx_trial_access(text, text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.velyx_trial_access(text, text, uuid, text, uuid) to service_role;
