-- Messages Database Schema
-- Run this in Supabase SQL Editor after the main schema

-- Create messages table
create table messages (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,

  sender_id uuid references profiles(id) on delete cascade not null,
  receiver_id uuid references profiles(id) on delete cascade not null,
  content text not null,
  read boolean default false,

  -- Ensure users can only message their matches
  constraint valid_match check (
    exists (
      select 1 from connections
      where (user_id = sender_id and target_user_id = receiver_id and status = 'matched')
         or (user_id = receiver_id and target_user_id = sender_id and status = 'matched')
    )
  )
);

-- Create index for faster queries
create index messages_sender_id_idx on messages(sender_id);
create index messages_receiver_id_idx on messages(receiver_id);
create index messages_created_at_idx on messages(created_at desc);

-- Enable Row Level Security
alter table messages enable row level security;

-- Messages policies
create policy "Users can view their own messages"
  on messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);

create policy "Users can send messages to their matches"
  on messages for insert
  with check (auth.uid() = sender_id);

create policy "Users can update their own messages (mark as read)"
  on messages for update
  using (auth.uid() = receiver_id);
