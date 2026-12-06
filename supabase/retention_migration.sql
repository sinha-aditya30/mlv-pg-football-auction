-- ============================================================================
-- MLV PG Football Auction (Season 2026 | 7-a-Side)
-- Migration: Official Captains, Owners & Retained Players
-- Run this in Supabase SQL Editor on an existing database.
-- ============================================================================

-- 1. Add owner column to teams & retention columns to players
alter table public.teams
  add column if not exists owner text not null default '';

alter table public.players
  add column if not exists is_retained boolean not null default false,
  add column if not exists retention_role text;

-- Relax sold_price check to allow 0 for retained players
alter table public.players drop constraint if exists players_sold_price_check;
alter table public.players
  add constraint players_sold_price_check check (sold_price is null or sold_price >= 0);

alter table public.players drop constraint if exists players_retention_role_check;
alter table public.players
  add constraint players_retention_role_check check (retention_role is null or retention_role in ('Captain', 'Owner'));

-- 2. Set official Season 2026 Captains & Owners on all 5 building teams
update public.teams set captain = 'Mayank Raj',     owner = 'Om Sharma'    where lower(trim(name)) = 'parmeshwar niwas';
update public.teams set captain = 'Khushagra',      owner = 'Ritik Raj'    where lower(trim(name)) = 'shiv niwas';
update public.teams set captain = 'Ayush Barai',    owner = 'Nitish'       where lower(trim(name)) = 'ganesh niwas';
update public.teams set captain = 'Ripon Roy',      owner = 'Ashish Kumar' where lower(trim(name)) = 'kartikeya niwas';
update public.teams set captain = 'Shubham Tiwari', owner = 'Nalin'        where lower(trim(name)) = 'shankar niwas';

-- 3. Auto-retain any registered Captains & Owners into their respective building teams
with leadership(team_name, captain_name, owner_name) as (
  values
    ('Parmeshwar Niwas', 'Mayank Raj',     'Om Sharma'),
    ('Shiv Niwas',       'Khushagra',      'Ritik Raj'),
    ('Ganesh Niwas',     'Ayush Barai',    'Nitish'),
    ('Kartikeya Niwas',  'Ripon Roy',      'Ashish Kumar'),
    ('Shankar Niwas',    'Shubham Tiwari', 'Nalin')
),
matched as (
  select
    p.id as player_id,
    t.id as team_id,
    case
      when lower(trim(p.full_name)) = lower(l.captain_name)
        or (position(' ' in l.captain_name) = 0 and lower(trim(p.building_name)) = lower(l.team_name) and lower(trim(p.full_name)) like lower(l.captain_name) || ' %')
        then 'Captain'
      when lower(trim(p.full_name)) = lower(l.owner_name)
        or (position(' ' in l.owner_name) = 0 and lower(trim(p.building_name)) = lower(l.team_name) and lower(trim(p.full_name)) like lower(l.owner_name) || ' %')
        then 'Owner'
    end as role_match
  from public.players p
  join leadership l on true
  join public.teams t on lower(trim(t.name)) = lower(l.team_name)
  where
    lower(trim(p.full_name)) = lower(l.captain_name)
    or lower(trim(p.full_name)) = lower(l.owner_name)
    or (position(' ' in l.captain_name) = 0 and lower(trim(p.building_name)) = lower(l.team_name) and lower(trim(p.full_name)) like lower(l.captain_name) || ' %')
    or (position(' ' in l.owner_name) = 0 and lower(trim(p.building_name)) = lower(l.team_name) and lower(trim(p.full_name)) like lower(l.owner_name) || ' %')
)
update public.players p
set
  status = 'sold',
  team_id = m.team_id,
  sold_price = coalesce(p.sold_price, 0),
  is_retained = true,
  retention_role = m.role_match
from matched m
where p.id = m.player_id
  and m.role_match is not null;
