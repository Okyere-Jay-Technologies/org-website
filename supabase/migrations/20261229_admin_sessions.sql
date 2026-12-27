-- Server-side admin sessions.
--
-- A sign-in creates one row here and gives the browser a random session id in an httpOnly cookie.
-- Only the SHA-256 hash of that id is stored, so a database leak does not expose usable sessions.
-- Every admin page and API checks the row: it must belong to the signed-in user, be unrevoked,
-- be younger than its absolute lifetime and have been used within the idle timeout.
-- A Supabase login cookie on its own is therefore no longer enough to reach the admin area.

create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique check (char_length(token_hash) = 64),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  revoked_reason text check (char_length(revoked_reason) <= 40),
  ip_hash text check (char_length(ip_hash) <= 64),
  user_agent text check (char_length(user_agent) <= 200)
);

create index if not exists admin_sessions_user_active_idx
  on public.admin_sessions (user_id)
  where revoked_at is null;

create index if not exists admin_sessions_expires_idx on public.admin_sessions (expires_at);

alter table public.admin_sessions enable row level security;

drop policy if exists "service role manages admin sessions" on public.admin_sessions;
create policy "service role manages admin sessions"
  on public.admin_sessions
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

revoke all on public.admin_sessions from anon, authenticated;
grant all on public.admin_sessions to service_role;
