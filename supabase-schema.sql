-- ─────────────────────────────────────────────────────────────────────────────
-- Maya — Supabase schema (OPTIONAL, for durability across redeploys).
-- The app ships with an in-memory store that works immediately. When you're
-- ready for data to survive restarts, create these tables and wire store.js to
-- read/write them (the functions in store.js are the single swap point).
-- Paste this into Supabase → SQL Editor → Run.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists users (
  id          text primary key,
  name        text not null,
  email       text unique not null,
  pass_hash   text not null,
  created_at  timestamptz default now()
);

create table if not exists agents (
  id            text primary key,
  owner_id      text references users(id) on delete cascade,
  industry      text not null,            -- cafe | dental | realestate | plumber | clinic | bank
  name          text not null,
  number        text,
  meta_phone_id text,                     -- Meta phone_number_id → routes the webhook
  system        text,                     -- the agent's system prompt
  knowledge     jsonb default '[]',       -- editable knowledge blocks
  settings      jsonb default '{}',       -- toggles, manager phone, calling flags
  created_at    timestamptz default now()
);
create index if not exists agents_owner_idx on agents(owner_id);
create index if not exists agents_phone_idx on agents(meta_phone_id);

create table if not exists conversations (
  id           text primary key,
  agent_id     text references agents(id) on delete cascade,
  name         text,
  phone        text,
  tag          text,                      -- ORDER | APPT | JOB | LEAD | COMPLAINT | CALLBACK
  needs_human  boolean default false,
  taken_over   boolean default false,
  pipeline_col int default 0,
  amt          text,
  descr        text,
  updated_at   timestamptz default now(),
  unique (agent_id, phone)
);
create index if not exists conv_agent_idx on conversations(agent_id);

create table if not exists messages (
  id         bigserial primary key,
  conv_id    text references conversations(id) on delete cascade,
  sender     text not null,               -- them | us
  by_ai      boolean default false,
  text       text not null,
  created_at timestamptz default now()
);
create index if not exists msg_conv_idx on messages(conv_id, created_at);

create table if not exists broadcasts (
  id         bigserial primary key,
  agent_id   text references agents(id) on delete cascade,
  segments   jsonb,
  message    text,
  created_at timestamptz default now()
);
