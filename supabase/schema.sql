-- Run this in Supabase SQL Editor.
-- Creates required tables + RLS policies for roles: author | viewer | admin

create extension if not exists "pgcrypto";

-- 1) Users table (profile + role)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  role text not null check (role in ('author','viewer','admin')),
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

-- Auto-create a public.users row when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_role text;
  desired_name text;
begin
  desired_role := coalesce(new.raw_user_meta_data->>'role', 'viewer');
  if desired_role not in ('author','viewer','admin') then
    desired_role := 'viewer';
  end if;

  desired_name := coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1));

  insert into public.users (id, name, email, role)
  values (new.id, desired_name, new.email, desired_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- 2) Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  image_url text,
  author_id uuid not null references public.users(id) on delete restrict,
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_title_idx on public.posts using gin (to_tsvector('simple', title));

alter table public.posts enable row level security;

-- 3) Comments
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  comment_text text not null,
  created_at timestamptz not null default now()
);

create index if not exists comments_post_id_idx on public.comments (post_id, created_at desc);

alter table public.comments enable row level security;

-- Helpers
create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.users where id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((public.current_role() = 'admin'), false)
$$;

create or replace function public.is_author()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((public.current_role() = 'author'), false)
$$;

-- Keep updated_at in sync
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_posts_updated_at on public.posts;
create trigger trg_posts_updated_at
before update on public.posts
for each row execute function public.set_updated_at();

-- RLS: Users
drop policy if exists "Users can read own profile" on public.users;
create policy "Users can read own profile"
on public.users
for select
to authenticated
using (id = auth.uid());

drop policy if exists "Users can update own profile (not role)" on public.users;
create policy "Users can update own profile (not role)"
on public.users
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid() and role = (select role from public.users u2 where u2.id = auth.uid()));

drop policy if exists "Admins can read all profiles" on public.users;
create policy "Admins can read all profiles"
on public.users
for select
to authenticated
using (public.is_admin());

-- RLS: Posts (publicly readable)
drop policy if exists "Anyone can read posts" on public.posts;
create policy "Anyone can read posts"
on public.posts
for select
to anon, authenticated
using (true);

drop policy if exists "Authors/Admins can create posts" on public.posts;
create policy "Authors/Admins can create posts"
on public.posts
for insert
to authenticated
with check (
  (public.is_admin() or public.is_author())
  and author_id = auth.uid()
);

drop policy if exists "Authors can update own posts, Admins any" on public.posts;
create policy "Authors can update own posts, Admins any"
on public.posts
for update
to authenticated
using (
  public.is_admin()
  or author_id = auth.uid()
)
with check (
  public.is_admin()
  or author_id = auth.uid()
);

-- Optional: only admins can delete
drop policy if exists "Admins can delete posts" on public.posts;
create policy "Admins can delete posts"
on public.posts
for delete
to authenticated
using (public.is_admin());

-- RLS: Comments
drop policy if exists "Anyone can read comments" on public.comments;
create policy "Anyone can read comments"
on public.comments
for select
to anon, authenticated
using (true);

drop policy if exists "Authenticated can create comments" on public.comments;
create policy "Authenticated can create comments"
on public.comments
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "Users update own comments; Admin any" on public.comments;
create policy "Users update own comments; Admin any"
on public.comments
for update
to authenticated
using (public.is_admin() or user_id = auth.uid())
with check (public.is_admin() or user_id = auth.uid());

drop policy if exists "Users delete own comments; Admin any" on public.comments;
create policy "Users delete own comments; Admin any"
on public.comments
for delete
to authenticated
using (public.is_admin() or user_id = auth.uid());

