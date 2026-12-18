-- The desk Google account, connected from admin Account. One row only.
-- RLS is on with no policies, so only the server (service role) can read the token.
create table if not exists public.google_connection (
  id smallint primary key default 1 check (id = 1),
  email text,
  refresh_token text not null,
  connected_at timestamptz not null default now(),
  last_error text,
  last_error_at timestamptz
);

alter table public.google_connection enable row level security;
revoke all on public.google_connection from anon, authenticated;
