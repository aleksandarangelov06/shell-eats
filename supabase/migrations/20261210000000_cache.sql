-- Shared cache for Shell Eats. Only the Edge Function (service role) touches
-- these tables: row level security is on with no policies, so the public
-- keys can't read or write them directly.

create table if not exists public.menus (
  hall_id text not null,
  date date not null,
  data jsonb not null,
  fetched_at timestamptz not null default now(),
  primary key (hall_id, date)
);

-- One row per item seen on any menu. data is the parsed nutrition label,
-- null until fetched (or when UMD hides nutrition out of season).
create table if not exists public.labels (
  rec_num text primary key,
  data jsonb,
  fetched_at timestamptz
);

alter table public.menus enable row level security;
alter table public.labels enable row level security;
