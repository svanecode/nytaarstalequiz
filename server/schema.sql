create table if not exists tables (code text primary key, name text not null, created timestamptz not null default now());
create table if not exists players (
  id bigint generated always as identity primary key,
  token_hash text not null unique,
  name text not null,
  table_code text references tables(code),
  bets jsonb not null default '{}',
  score integer not null default 0,
  hits integer not null default 0,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);
create unique index if not exists players_name on players (table_code, lower(name)) where table_code is not null;
create index if not exists players_score on players (score desc);
create table if not exists settings (key text primary key, value jsonb not null);
