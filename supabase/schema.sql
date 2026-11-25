-- Run this once in Supabase: Dashboard → SQL Editor → New query → Run.
-- Users sign up with email + password (Authentication → Providers → Email, on by default).
-- Also set Authentication → URL Configuration → Site URL to your app's address
-- (http://localhost:5173 while developing) so confirmation / reset links come back here.

create table if not exists public.progress (
  user_id      uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  item_id      text        not null,              -- "lc217" for problems, "d56" for mock-week days
  completed_at timestamptz not null default now(), -- drives the heat map
  primary key (user_id, item_id)
);

create index if not exists progress_user_completed_idx
  on public.progress (user_id, completed_at);

alter table public.progress enable row level security;

-- Each user can only see and change their own rows.
drop policy if exists "own rows select" on public.progress;
drop policy if exists "own rows insert" on public.progress;
drop policy if exists "own rows update" on public.progress;
drop policy if exists "own rows delete" on public.progress;

create policy "own rows select" on public.progress for select using (auth.uid() = user_id);
create policy "own rows insert" on public.progress for insert with check (auth.uid() = user_id);
create policy "own rows update" on public.progress for update using (auth.uid() = user_id);
create policy "own rows delete" on public.progress for delete using (auth.uid() = user_id);
