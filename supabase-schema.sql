-- Queue Database Schema
-- Run this in Supabase SQL Editor: https://supabase.com/dashboard/project/_/sql

-- Create profiles table
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,

  -- Basic Info
  display_name text not null,
  bio text,
  avatar_url text,
  age integer,
  gender text,

  -- Gaming Info
  games jsonb default '[]'::jsonb, -- Array of games user plays
  platforms jsonb default '[]'::jsonb, -- PC, PlayStation, Xbox, etc

  -- Privacy
  show_age boolean default true,
  show_location boolean default true,

  -- Location (we'll add this later)
  location_lat decimal,
  location_lng decimal,
  city text,

  constraint age_check check (age >= 18 and age <= 100)
);

-- Create game_ranks table (for storing ranks in different games)
create table game_ranks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade not null,
  game text not null, -- 'valorant', 'league-sr', 'league-tft', etc
  rank text not null, -- 'Gold 2', 'Emerald 1', etc
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,

  unique(user_id, game)
);

-- Enable Row Level Security
alter table profiles enable row level security;
alter table game_ranks enable row level security;

-- Profiles policies
create policy "Public profiles are viewable by everyone"
  on profiles for select
  using (true);

create policy "Users can insert their own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update
  using (auth.uid() = id);

-- Game ranks policies
create policy "Game ranks are viewable by everyone"
  on game_ranks for select
  using (true);

create policy "Users can insert their own game ranks"
  on game_ranks for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own game ranks"
  on game_ranks for update
  using (auth.uid() = user_id);

create policy "Users can delete their own game ranks"
  on game_ranks for delete
  using (auth.uid() = user_id);

-- Create indexes
create index profiles_id_idx on profiles(id);
create index game_ranks_user_id_idx on game_ranks(user_id);

-- Create updated_at trigger
create or replace function handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger handle_profiles_updated_at
  before update on profiles
  for each row
  execute function handle_updated_at();
