-- Phrasebook entries for signed-in accounts. Guests keep a local collection on the device.
create table public.velyx_phrases (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source_language text not null check (source_language in ('de', 'it', 'fr', 'en')),
  target_language text not null check (target_language in ('de', 'it', 'fr', 'en')),
  source_text text not null check (char_length(source_text) between 1 and 2000),
  translation text not null check (char_length(translation) between 1 and 2000),
  sprechschrift text not null check (char_length(sprechschrift) between 1 and 2000),
  origin text not null default 'translate' check (origin in ('translate', 'conversation', 'pack')),
  pinned boolean not null default false,
  saved_at timestamptz not null default now(),
  unique (account_id, source_language, target_language, source_text, translation)
);

create index velyx_phrases_account_idx on public.velyx_phrases (account_id, saved_at desc);

alter table public.velyx_phrases enable row level security;

create policy "Own phrases are readable" on public.velyx_phrases
  for select to authenticated using ((select auth.uid()) = account_id);
create policy "Own phrases can be added" on public.velyx_phrases
  for insert to authenticated with check ((select auth.uid()) = account_id);
create policy "Own phrases can be pinned" on public.velyx_phrases
  for update to authenticated using ((select auth.uid()) = account_id) with check ((select auth.uid()) = account_id);
create policy "Own phrases can be deleted" on public.velyx_phrases
  for delete to authenticated using ((select auth.uid()) = account_id);

revoke all on public.velyx_phrases from anon;
grant select, insert, update, delete on public.velyx_phrases to authenticated;
