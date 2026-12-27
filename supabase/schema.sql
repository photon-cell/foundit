create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  description text not null,
  category text not null,
  status text check (status in ('lost', 'found')) not null,
  workflow_status text default 'Looking for matches' not null,
  is_resolved boolean default false not null,
  location text not null,
  date date not null,
  color text not null,
  brand text default '' not null,
  image_url text,
  image_path text,
  reporter_name text not null,
  reporter_initials text not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Keep existing installations in sync when this script is run again.
alter table public.items
  add column if not exists workflow_status text default 'Looking for matches' not null,
  add column if not exists is_resolved boolean default false not null,
  add column if not exists brand text default '' not null,
  add column if not exists image_url text,
  add column if not exists image_path text,
  add column if not exists reporter_name text default 'Community member' not null,
  add column if not exists reporter_initials text default 'CM' not null,
  add column if not exists created_at timestamptz default now() not null,
  add column if not exists updated_at timestamptz default now() not null;

create index if not exists items_created_at_idx on public.items (created_at desc);
create index if not exists items_user_id_idx on public.items (user_id);

alter table public.items enable row level security;

grant select on public.items to anon, authenticated;
grant insert, update, delete on public.items to authenticated;

drop policy if exists "Anyone can view items" on public.items;
create policy "Anyone can view items"
  on public.items for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can insert their own items" on public.items;
create policy "Users can insert their own items"
  on public.items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own items" on public.items;
create policy "Users can update their own items"
  on public.items for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own items" on public.items;
create policy "Users can delete their own items"
  on public.items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'item-images',
  'item-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view item images" on storage.objects;
create policy "Public can view item images"
  on storage.objects for select
  to public
  using (bucket_id = 'item-images');

drop policy if exists "Authenticated users upload their item images" on storage.objects;
create policy "Authenticated users upload their item images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users delete their own item images" on storage.objects;
create policy "Users delete their own item images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'item-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
