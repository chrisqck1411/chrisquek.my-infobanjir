-- Telegram linking: one-time tokens created by the portal (owner-scoped
-- via RLS), consumed by the worker webhook on /start <token>.
create table if not exists telegram_link_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table telegram_link_tokens enable row level security;

create policy "own link tokens" on telegram_link_tokens
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Worker (service role) reads and consumes tokens; users create their own.
grant select, insert, delete on telegram_link_tokens to service_role;
grant select, insert, delete on telegram_link_tokens to authenticated;
grant usage, update on all sequences in schema public to service_role;
