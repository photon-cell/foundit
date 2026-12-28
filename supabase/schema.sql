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

create table if not exists public.saved_items (
  user_id uuid references auth.users(id) on delete cascade not null,
  item_id uuid references public.items(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  primary key (user_id, item_id)
);

create index if not exists saved_items_user_created_idx
  on public.saved_items (user_id, created_at desc);

alter table public.saved_items enable row level security;
revoke all on public.saved_items from anon, authenticated;
grant select, insert, delete on public.saved_items to authenticated;

drop policy if exists "Users can view their saved items" on public.saved_items;
create policy "Users can view their saved items"
  on public.saved_items for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can save their own items" on public.saved_items;
create policy "Users can save their own items"
  on public.saved_items for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can remove their saved items" on public.saved_items;
create policy "Users can remove their saved items"
  on public.saved_items for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null check (char_length(trim(name)) between 1 and 80),
  filters jsonb not null check (jsonb_typeof(filters) = 'object'),
  created_at timestamptz default now() not null
);

create index if not exists saved_searches_user_created_idx
  on public.saved_searches (user_id, created_at desc);

alter table public.saved_searches enable row level security;
revoke all on public.saved_searches from anon, authenticated;
grant select, insert, delete on public.saved_searches to authenticated;

drop policy if exists "Users can view their saved searches" on public.saved_searches;
create policy "Users can view their saved searches"
  on public.saved_searches for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their saved searches" on public.saved_searches;
create policy "Users can create their saved searches"
  on public.saved_searches for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their saved searches" on public.saved_searches;
create policy "Users can delete their saved searches"
  on public.saved_searches for delete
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
