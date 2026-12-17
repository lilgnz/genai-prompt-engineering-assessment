-- Nocturne Boards — production persistence on Supabase (Postgres + Auth + RLS).
-- Run in Supabase SQL editor, then swap the localStorage adapter in public/app.js
-- for Supabase REST calls (see README "Production persistence").
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null,
  email text not null unique,
  created_at timestamptz not null default now()
);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  title text not null,
  position int not null default 0
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.lists (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  label text not null default '',
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  due_date date,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index boards_owner_idx on public.boards (owner_id);
create index lists_board_idx on public.lists (board_id, position);
create index cards_list_idx on public.cards (list_id, position);

alter table public.profiles enable row level security;
alter table public.boards enable row level security;
alter table public.lists enable row level security;
alter table public.cards enable row level security;

create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "own boards" on public.boards
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "own lists" on public.lists
  for all using (exists (select 1 from public.boards b where b.id = board_id and b.owner_id = auth.uid()))
  with check (exists (select 1 from public.boards b where b.id = board_id and b.owner_id = auth.uid()));

create policy "own cards" on public.cards
  for all using (exists (
    select 1 from public.lists l join public.boards b on b.id = l.board_id
    where l.id = list_id and b.owner_id = auth.uid()))
  with check (exists (
    select 1 from public.lists l join public.boards b on b.id = l.board_id
    where l.id = list_id and b.owner_id = auth.uid()));
