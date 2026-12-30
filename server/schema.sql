-- Nytårstalequiz. Andre tabelnavne end i Hofbookmakeren, så de to kan ligge i samme skema.
create table if not exists borde (
  code text primary key,
  name text not null,
  delay integer not null default 0,
  shown bigint not null default 0,
  skaerm boolean not null default false,
  created timestamptz not null default now()
);
create table if not exists gaester (
  id bigint generated always as identity primary key,
  token_hash text not null unique,
  name text not null,
  code text references borde(code),
  picks text[] not null default '{}',
  created timestamptz not null default now()
);
create unique index if not exists gaester_navn on gaester (code, lower(name)) where code is not null;
create table if not exists stand (key text primary key, value jsonb not null);
create table if not exists forsoeg (ip_hash text not null, at timestamptz not null default now());
create index if not exists forsoeg_ip on forsoeg (ip_hash, at);
-- Beskeder fra /kontakt. Koden gemmes kun som aftryk, så kun afsenderen kan hente svaret.
create table if not exists henvendelser (
  id bigint generated always as identity primary key,
  kode_hash text not null unique,
  besked text not null,
  svar text,
  created timestamptz not null default now(),
  svaret timestamptz
);
-- Statistik til /tal. Kun samlede tal, så ingen række kan føres tilbage til en person.
create table if not exists maal (
  tid timestamptz not null,
  slags text not null,
  vaerdi text not null,
  n integer not null default 1,
  primary key (tid, slags, vaerdi)
);
