-- ============================================================================
-- Ben Younes Immobilier — database schema
-- Run once on a fresh Supabase project: Dashboard → SQL Editor → New query.
-- Safe to re-run: every statement is idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Users (one profile row per Supabase Auth account)
-- ---------------------------------------------------------------------------
create table if not exists public.utilisateur (
  uuid        uuid primary key references auth.users (id) on delete cascade,
  nom         text not null,
  email       text not null unique,
  type        text not null default 'client'
              check (type in ('client', 'locateur', 'admin')),
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Property listings
-- ---------------------------------------------------------------------------
create table if not exists public.properties (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid references public.utilisateur (uuid) on delete cascade,
  title           text not null,
  type            text not null check (type in ('habitation', 'commerciale')),
  location        text not null,
  rooms           integer check (rooms >= 0),
  toilets         integer check (toilets >= 0),
  description     text,
  images          text[] not null default '{}',
  price_day       numeric(10, 2) check (price_day >= 0),
  price_week      numeric(10, 2) check (price_week >= 0),
  price_month     numeric(10, 2) check (price_month >= 0),
  price_longterm  numeric(12, 2) check (price_longterm >= 0),
  status          text not null default 'pending'
                  check (status in ('pending', 'approved', 'declined')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists properties_status_created_idx on public.properties (status, created_at desc);
create index if not exists properties_owner_idx on public.properties (owner_id);

-- ---------------------------------------------------------------------------
-- Reservations
-- ---------------------------------------------------------------------------
create table if not exists public.reservations (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.utilisateur (uuid) on delete cascade,
  property_id     uuid not null references public.properties (id) on delete cascade,
  duration_type   text not null check (duration_type in ('day', 'week', 'month', 'longterm')),
  start_date      date not null,
  end_date        date not null,
  total_price     numeric(12, 2) not null default 0 check (total_price >= 0),
  status          text not null default 'pending'
                  check (status in ('pending', 'confirmed', 'cancelled')),
  payment_status  text not null default 'unpaid'
                  check (payment_status in ('unpaid', 'paid', 'refunded')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint reservations_dates_check check (end_date > start_date)
);

create index if not exists reservations_client_idx on public.reservations (client_id);
create index if not exists reservations_property_idx on public.reservations (property_id, start_date);

-- ---------------------------------------------------------------------------
-- Keep updated_at current
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists properties_set_updated_at on public.properties;
create trigger properties_set_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists reservations_set_updated_at on public.reservations;
create trigger reservations_set_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- The API connects with the service-role key, which bypasses RLS and enforces
-- permissions itself. These policies only govern direct access with the public
-- anon key: anyone may read approved listings, and nothing else is exposed.
-- ---------------------------------------------------------------------------
alter table public.utilisateur  enable row level security;
alter table public.properties   enable row level security;
alter table public.reservations enable row level security;

drop policy if exists "Approved listings are public" on public.properties;
create policy "Approved listings are public"
  on public.properties for select
  using (status = 'approved');
