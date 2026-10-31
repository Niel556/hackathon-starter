-- Hackathon starter schema.
-- Run this once against a fresh database:
--   psql "$DATABASE_URL" -f db/schema.sql
-- (or paste it into the Supabase / Neon SQL editor)

create table if not exists notes (
  id         bigint generated always as identity primary key,
  body       text        not null,
  created_at timestamptz not null default now()
);

create index if not exists notes_created_at_idx on notes (created_at desc);
