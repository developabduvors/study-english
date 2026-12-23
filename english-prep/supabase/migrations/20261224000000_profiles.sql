-- One row per app user: the login name and the Telegram username that may receive
-- password reset codes from the bot. Auth itself (password hash, sessions) lives in auth.users.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  telegram_username text not null unique check (telegram_username ~ '^[a-z0-9_]{5,32}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Writes happen only on the server with the secret key (bypasses RLS).
-- Signed-in users may read their own row; nobody else sees any row.
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);
