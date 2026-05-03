-- =====================================================
-- RESET COMPLET + RECREATION COMPLETE DE LA BASE
-- Script unique à coller dans Supabase SQL Editor
-- Attention : ce script supprime les tables existantes
-- =====================================================

create extension if not exists "pgcrypto";

-- =====================================================
-- Suppression des anciennes policies storage si elles existent
-- =====================================================
drop policy if exists "Public can view gallery storage objects" on storage.objects;
drop policy if exists "Authenticated users can upload gallery storage objects" on storage.objects;
drop policy if exists "Authenticated users can update gallery storage objects" on storage.objects;
drop policy if exists "Authenticated users can delete gallery storage objects" on storage.objects;

drop policy if exists "Public can view menu item storage objects" on storage.objects;
drop policy if exists "Authenticated users can upload menu item storage objects" on storage.objects;
drop policy if exists "Authenticated users can update menu item storage objects" on storage.objects;
drop policy if exists "Authenticated users can delete menu item storage objects" on storage.objects;

-- =====================================================
-- Suppression des anciennes tables / type
-- =====================================================
drop table if exists public.menu_items cascade;
drop table if exists public.menu_categories cascade;
drop table if exists public.gallery_images cascade;
drop table if exists public.reservations cascade;
drop table if exists public.user_roles cascade;
drop type if exists public.app_role cascade;

-- =====================================================
-- Buckets Storage
-- =====================================================
insert into storage.buckets (id, name, public)
values
  ('gallery', 'gallery', true),
  ('menu-items', 'menu-items', true)
on conflict (id) do update
set public = excluded.public;

-- =====================================================
-- Enum
-- =====================================================
create type public.app_role as enum ('admin', 'user');

-- =====================================================
-- Tables
-- =====================================================
create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.menu_categories(id) on delete cascade,
  name text not null,
  description text,
  price text not null,
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  alt_text text not null default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  created_at timestamptz not null default now()
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null,
  date date not null,
  time text not null,
  guests text not null,
  message text,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- =====================================================
-- Index
-- =====================================================
create index idx_menu_categories_sort_order
  on public.menu_categories(sort_order);

create index idx_menu_items_category_id
  on public.menu_items(category_id);

create index idx_menu_items_sort_order
  on public.menu_items(sort_order);

create index idx_gallery_images_sort_order
  on public.gallery_images(sort_order);

create index idx_user_roles_user_id
  on public.user_roles(user_id);

-- =====================================================
-- RLS
-- =====================================================
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.gallery_images enable row level security;
alter table public.user_roles enable row level security;
alter table public.reservations enable row level security;
alter table public.site_settings enable row level security;

-- =====================================================
-- Policies tables
-- =====================================================
create policy "Public can view menu categories"
on public.menu_categories
for select
to anon, authenticated
using (true);

create policy "Authenticated users can manage menu categories"
on public.menu_categories
for all
to authenticated
using (true)
with check (true);

create policy "Public can view menu items"
on public.menu_items
for select
to anon, authenticated
using (true);

create policy "Authenticated users can manage menu items"
on public.menu_items
for all
to authenticated
using (true)
with check (true);

create policy "Public can view gallery images"
on public.gallery_images
for select
to anon, authenticated
using (true);

create policy "Authenticated users can manage gallery images"
on public.gallery_images
for all
to authenticated
using (true)
with check (true);

create policy "Users can view their roles"
on public.user_roles
for select
to authenticated
using (auth.uid() = user_id);

create policy "Authenticated users can manage roles"
on public.user_roles
for all
to authenticated
using (true)
with check (true);

-- =====================================================
-- Policies reservations
-- =====================================================
create policy "Authenticated users can view reservations"
on public.reservations
for select
to authenticated
using (true);

create policy "Enable insert for all"
on public.reservations
for insert
to public
with check (true);

create policy "Authenticated users can delete reservations"
on public.reservations
for delete
to authenticated
using (true);

-- =====================================================
-- Policies site_settings
-- =====================================================
create policy "Public can view site settings"
on public.site_settings
for select
to anon, authenticated
using (true);

create policy "Authenticated users can manage site settings"
on public.site_settings
for all
to authenticated
using (true)
with check (true);

-- Valeur par défaut
insert into public.site_settings (key, value) values ('reservations_enabled', 'true')
on conflict (key) do nothing;

-- =====================================================
-- Policies storage : gallery
-- =====================================================
create policy "Public can view gallery storage objects"
on storage.objects
for select
to public
using (bucket_id = 'gallery');

create policy "Authenticated users can upload gallery storage objects"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'gallery');

create policy "Authenticated users can update gallery storage objects"
on storage.objects
for update
to authenticated
using (bucket_id = 'gallery')
with check (bucket_id = 'gallery');

create policy "Authenticated users can delete gallery storage objects"
on storage.objects
for delete
to authenticated
using (bucket_id = 'gallery');

-- =====================================================
-- Policies storage : menu-items
-- =====================================================
create policy "Public can view menu item storage objects"
on storage.objects
for select
to public
using (bucket_id = 'menu-items');

create policy "Authenticated users can upload menu item storage objects"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'menu-items');

create policy "Authenticated users can update menu item storage objects"
on storage.objects
for update
to authenticated
using (bucket_id = 'menu-items')
with check (bucket_id = 'menu-items');

create policy "Authenticated users can delete menu item storage objects"
on storage.objects
for delete
to authenticated
using (bucket_id = 'menu-items');

-- =====================================================
-- Realtime (temps réel pour le toggle réservations)
-- =====================================================
alter publication supabase_realtime add table public.site_settings;
alter publication supabase_realtime add table public.reservations;
