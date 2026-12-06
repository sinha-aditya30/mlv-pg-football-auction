-- ============================================================================
-- MLV Tournament Football Auction (Season 2026 | 7-a-Side)
-- Supabase PostgreSQL Schema, Storage Bucket, RLS & Realtime Setup
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Teams Table (5 MLV PG buildings, 10,000-pt purse, up to 10 players, no role quota)
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  crest_key text not null default 'default',
  captain text not null default '',
  owner text not null default '',
  color text not null default '#EAB308',
  initial_purse integer not null default 10000 check (initial_purse >= 0),
  remaining_purse integer not null default 10000 check (remaining_purse >= 0),
  required_gk integer not null default 0 check (required_gk >= 0),
  required_outfield integer not null default 0 check (required_outfield >= 0),
  squad_size integer not null default 10 check (squad_size > 0),
  created_at timestamptz not null default now()
);

-- 2. Players Table
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  building_name text not null default 'Parmeshwar Niwas',
  room_number text not null,
  phone text,
  squad_category text not null check (squad_category in ('Goalkeeper', 'Outfield')),
  pitch_position text not null check (pitch_position in ('Goalkeeper', 'Defender', 'Midfielder', 'Forward')),
  preferred_foot text not null default 'Right' check (preferred_foot in ('Right', 'Left', 'Both')),
  play_style text not null default '',
  bio text not null default '' check (char_length(bio) <= 140),
  crop_mode text not null default 'circle' check (crop_mode in ('circle', 'square')),
  photo_url text,
  base_price integer not null default 100 check (base_price >= 100),
  status text not null default 'pending' check (status in ('pending', 'approved', 'sold', 'unsold')),
  sold_price integer check (sold_price is null or sold_price >= 0),
  is_retained boolean not null default false,
  retention_role text check (retention_role is null or retention_role in ('Captain', 'Owner')),
  team_id uuid references public.teams(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists players_unique_name_room_idx
  on public.players (lower(trim(full_name)), lower(trim(room_number)));

-- 3. Auction State Singleton Table (id = 1)
create table if not exists public.auction_state (
  id integer primary key default 1 check (id = 1),
  registration_open boolean not null default true,
  active_player_id uuid references public.players(id) on delete set null,
  current_bid integer not null default 0 check (current_bid >= 0),
  highest_bidder_id uuid references public.teams(id) on delete set null,
  bid_log jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.auction_state (id, registration_open, active_player_id, current_bid, highest_bidder_id, bid_log)
values (1, true, null, 0, null, '[]'::jsonb)
on conflict (id) do nothing;

create or replace function public.set_auction_state_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_auction_state_updated_at on public.auction_state;
create trigger trg_auction_state_updated_at
  before update on public.auction_state
  for each row execute function public.set_auction_state_updated_at();

-- 4. Row Level Security
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.auction_state enable row level security;

drop policy if exists "Public read teams" on public.teams;
create policy "Public read teams" on public.teams for select using (true);
drop policy if exists "Anon write teams" on public.teams;
create policy "Anon write teams" on public.teams for all using (true) with check (true);

drop policy if exists "Public read players" on public.players;
create policy "Public read players" on public.players for select using (true);
drop policy if exists "Anon write players" on public.players;
create policy "Anon write players" on public.players for all using (true) with check (true);

drop policy if exists "Public read auction_state" on public.auction_state;
create policy "Public read auction_state" on public.auction_state for select using (true);
drop policy if exists "Anon write auction_state" on public.auction_state;
create policy "Anon write auction_state" on public.auction_state for all using (true) with check (true);

-- 5. Storage Bucket for Player Photos
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read player photos" on storage.objects;
create policy "Public read player photos"
  on storage.objects for select using (bucket_id = 'player-photos');
drop policy if exists "Public upload player photos" on storage.objects;
create policy "Public upload player photos"
  on storage.objects for insert with check (bucket_id = 'player-photos');
drop policy if exists "Public update player photos" on storage.objects;
create policy "Public update player photos"
  on storage.objects for update using (bucket_id = 'player-photos');
drop policy if exists "Public delete player photos" on storage.objects;
create policy "Public delete player photos"
  on storage.objects for delete using (bucket_id = 'player-photos');

-- 6. Realtime Publication
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'players'
  ) then
    alter publication supabase_realtime add table public.players;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'teams'
  ) then
    alter publication supabase_realtime add table public.teams;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'auction_state'
  ) then
    alter publication supabase_realtime add table public.auction_state;
  end if;
end $$;
