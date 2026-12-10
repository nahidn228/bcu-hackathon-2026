-- CareWatch Stage 1 — Initial PostgreSQL Schema
-- Stores UTC timestamps, latest device states, chronological events,
-- deduplicated alerts, medication dose records, and feed connection health.

create extension if not exists pgcrypto;

create table if not exists public.residents (
  resident_id text primary key,
  name text not null,
  assigned_room text not null check (assigned_room in ('A', 'B', 'C')),
  wearable_id text not null unique
);

insert into public.residents (resident_id, name, assigned_room, wearable_id)
values
  ('resident-01', 'Alice Morgan', 'A', 'wearable-01'),
  ('resident-02', 'Daniel Reed', 'B', 'wearable-02'),
  ('resident-03', 'Priya Shah', 'C', 'wearable-03')
on conflict (resident_id) do update
set
  name = excluded.name,
  assigned_room = excluded.assigned_room,
  wearable_id = excluded.wearable_id;

create table if not exists public.device_states (
  device_id text primary key,
  device_type text not null check (device_type in ('wearable', 'door', 'pillbox', 'kettle', 'bed')),
  room_id text null check (room_id in ('A', 'B', 'C')),
  state_value text null,
  position_x double precision null,
  position_y double precision null,
  updated_at timestamptz not null,
  last_payload jsonb not null
);

create table if not exists public.device_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('state_snapshot', 'state_change', 'fall_detected')),
  device_id text null,
  event_time timestamptz not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_device_events_event_time
  on public.device_events (event_time desc);

create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  dedupe_key text not null unique,
  priority text not null check (priority in ('red', 'amber')),
  alert_type text not null,
  resident_id text not null references public.residents(resident_id),
  device_id text null,
  description text not null,
  occurred_at timestamptz not null,
  position_x double precision null,
  position_y double precision null,
  first_reported_at timestamptz not null,
  last_reported_at timestamptz not null,
  report_count integer not null default 1,
  acknowledged boolean not null default false,
  acknowledged_at timestamptz null,
  acknowledged_by text null
);

create index if not exists idx_alerts_occurred_at
  on public.alerts (occurred_at desc);

create table if not exists public.medication_doses (
  id uuid primary key default gen_random_uuid(),
  dose_key text not null unique,
  resident_id text not null references public.residents(resident_id),
  uk_date date not null,
  scheduled_time text not null,
  scheduled_at_utc timestamptz not null,
  status text not null check (status in ('pending', 'taken_on_time', 'taken_late', 'overdue')),
  pillbox_opened_at timestamptz null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_medication_doses_uk_date
  on public.medication_doses (uk_date desc, resident_id);

create table if not exists public.feed_health (
  id integer primary key default 1 check (id = 1),
  last_message_at timestamptz null,
  last_snapshot_at timestamptz null,
  last_heartbeat_at timestamptz null,
  total_messages bigint not null default 0,
  total_heartbeats bigint not null default 0
);

insert into public.feed_health (id)
values (1)
on conflict (id) do nothing;
