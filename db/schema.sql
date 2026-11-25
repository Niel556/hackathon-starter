-- Settle schema.
-- Run once against a fresh database:
--   psql "$DATABASE_URL" -f db/schema.sql
-- (or paste it into the Supabase / Neon SQL editor)

create table if not exists bills (
  id                    bigint generated always as identity primary key,
  provider              text not null,
  currency              text not null default 'PKR',
  consumer_number       text,

  amount_due            numeric(12,2) not null,
  amount_after_due_date numeric(12,2),

  issue_date            date,
  due_date              date,
  period_start          date,
  period_end            date,

  units_consumed        numeric(12,2),
  units_label           text,
  unit_rate             numeric(12,4),
  fixed_charges         numeric(12,2),
  taxes                 numeric(12,2),
  arrears               numeric(12,2),

  confidence            numeric(3,2),
  needs_review          boolean not null default false,

  -- The image lives in the row so a deploy never loses the demo material.
  -- ~400 KB per compressed bill; fine for dozens. Move to object storage later.
  image_mime            text,
  image_data            text,

  raw_extraction        jsonb,
  created_at            timestamptz not null default now()
);

create table if not exists bill_lines (
  id         bigint generated always as identity primary key,
  bill_id    bigint not null references bills(id) on delete cascade,
  position   int not null default 0,
  label      text not null,
  amount     numeric(12,2) not null,
  category   text not null default 'other'
);

create index if not exists bills_provider_period_idx
  on bills (provider, period_end desc nulls last);

create index if not exists bill_lines_bill_idx on bill_lines (bill_id);

-- Kept from the starter scaffold; harmless, delete when you no longer need the
-- /dashboard reference page.
create table if not exists notes (
  id         bigint generated always as identity primary key,
  body       text        not null,
  created_at timestamptz not null default now()
);
