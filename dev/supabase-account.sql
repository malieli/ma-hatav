-- 'החשבון שלי' (Mali 12.12): one row per person — the saved copy of the game's progress, the settings and 'השירים שלי'.
-- Only a signed-in person with an e-mail (not an anonymous hall-of-fame user) can read or write, and only their own row.
create table if not exists public.account_data (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb check (octet_length(data::text) < 300000),
  updates    boolean not null default false,   -- wants an e-mail about new songs
  updated_at timestamptz not null default now()
);
alter table public.account_data enable row level security;

create policy "own row: read" on public.account_data for select to authenticated
  using (auth.uid() = user_id and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);
create policy "own row: add" on public.account_data for insert to authenticated
  with check (auth.uid() = user_id and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false);
create policy "own row: change" on public.account_data for update to authenticated
  using (auth.uid() = user_id and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false)
  with check (auth.uid() = user_id);
