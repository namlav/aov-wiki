-- ============================================================================
-- 001: Create `public.contacts` table for Contact Me form on namlav.me
-- Run in Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.contacts (
  id bigint generated always as identity primary key,
  name text not null check (char_length(trim(name)) between 2 and 120),
  email text not null check (
    char_length(trim(email)) <= 254
    and trim(email) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  message text null check (message is null or char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  created_at timestamptz not null default now()
);

create index if not exists contacts_created_at_idx
  on public.contacts (created_at desc);

create index if not exists contacts_status_idx
  on public.contacts (status);

-- Enable Row Level Security (RLS)
alter table public.contacts enable row level security;

-- Allow public visitors (anon / authenticated) to INSERT contact requests only.
-- SELECT / UPDATE / DELETE remain restricted to service_role & Supabase Dashboard
-- so visitor emails are never publicly readable.
drop policy if exists "Allow public contact submission" on public.contacts;
create policy "Allow public contact submission"
  on public.contacts
  for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 120
    and trim(email) ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  );

grant usage on schema public to anon, authenticated;
grant insert (name, email, message) on public.contacts to anon, authenticated;
