-- Infobanjir phase 1 schema. Run in Supabase SQL editor (auth schema exists there).

create table if not exists stations (
  key text primary key,                    -- {STATE}:{graphId or slug}
  source_id text,                          -- raw JPS station ID; not unique
  name text not null,
  district text,
  main_basin text,
  sub_basin text,
  state_code text not null,
  graph_id text,
  threshold_normal double precision,
  threshold_alert double precision,
  threshold_warning double precision,
  threshold_danger double precision,
  last_level double precision,
  last_source_ts timestamptz,              -- source reading time (UTC+8 parsed)
  status text not null default 'no_data',  -- normal | alert | warning | danger | no_data
  updated_at timestamptz not null default now()
);

create table if not exists readings (
  station_key text not null references stations(key) on delete cascade,
  ts timestamptz not null,                 -- source reading time
  level double precision,
  status text not null,
  fetched_at timestamptz not null default now(),
  primary key (station_key, ts)
);
create index if not exists readings_station_ts_idx on readings (station_key, ts desc);

-- One row per status transition (enter/escalate/resolve).
create table if not exists alert_events (
  id bigint generated always as identity primary key,
  station_key text not null references stations(key) on delete cascade,
  from_status text not null,
  to_status text not null,
  level double precision,
  ts timestamptz not null default now()
);
create index if not exists alert_events_station_idx on alert_events (station_key, ts desc);

-- Telegram linkage: one Telegram chat per account.
create table if not exists telegram_links (
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_id bigint not null,
  linked_at timestamptz not null default now(),
  primary key (user_id)
);

-- Per-user, per-station, per-channel subscriptions.
create table if not exists subscriptions (
  user_id uuid not null references auth.users(id) on delete cascade,
  station_key text not null references stations(key) on delete cascade,
  channel text not null check (channel in ('telegram', 'push')),
  created_at timestamptz not null default now(),
  primary key (user_id, station_key, channel)
);

create table if not exists notification_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  station_key text,
  channel text not null,
  message text not null,
  sent_at timestamptz not null default now()
);

-- Worker (service role) needs full CRUD. New Supabase projects do NOT
-- auto-grant service_role privileges on SQL-editor-created tables.
grant all on all tables in schema public to service_role;
grant usage, update on all sequences in schema public to service_role;

-- Public data: portal is public read-only.
-- (Worker writes via service key, which bypasses RLS.)
grant select on stations to anon, authenticated;
grant select on readings to anon, authenticated;
grant select on alert_events to anon, authenticated;

-- RLS + explicit public-read policies: anon sees rows, service role
-- bypasses RLS, no other role reads anything.
alter table stations enable row level security;
alter table readings enable row level security;
alter table alert_events enable row level security;

create policy "public read stations" on stations
  for select to anon, authenticated using (true);
create policy "public read readings" on readings
  for select to anon, authenticated using (true);
create policy "public read alert_events" on alert_events
  for select to anon, authenticated using (true);
grant select on readings to anon, authenticated;
grant select on alert_events to anon, authenticated;

-- User-owned rows: owner-only access (RLS + policies), with table
-- privileges granted to the authenticated role. Policies filter rows;
-- grants permit access — both are required.
grant select, insert, update, delete on subscriptions to authenticated;
grant select, insert, update, delete on telegram_links to authenticated;
grant select, insert, update, delete on notification_log to authenticated;

alter table telegram_links enable row level security;
alter table subscriptions enable row level security;
alter table notification_log enable row level security;

create policy "own telegram link" on telegram_links
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own subscriptions" on subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own notifications" on notification_log
  for select using (auth.uid() = user_id);
