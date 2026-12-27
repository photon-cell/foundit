create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid references public.items(id) on delete cascade not null,
  claimant_id uuid references auth.users(id) on delete cascade not null,
  owner_id uuid references auth.users(id) on delete cascade not null,
  claimant_name text not null,
  claimant_initials text not null,
  status text check (status in ('pending', 'accepted', 'declined')) default 'pending' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  constraint claims_item_claimant_unique unique (item_id, claimant_id)
);

create table if not exists public.claim_messages (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid references public.claims(id) on delete cascade not null,
  sender_id uuid references auth.users(id) on delete cascade not null,
  sender_name text not null,
  body text not null check (char_length(body) between 1 and 1000 and length(trim(body)) > 0),
  created_at timestamptz default now() not null
);

create index if not exists claims_owner_id_created_at_idx
  on public.claims (owner_id, created_at desc);
create index if not exists claims_claimant_id_created_at_idx
  on public.claims (claimant_id, created_at desc);
create index if not exists claim_messages_claim_id_created_at_idx
  on public.claim_messages (claim_id, created_at);

alter table public.claims enable row level security;
alter table public.claim_messages enable row level security;

grant select, insert, delete on public.claims to authenticated;
revoke update on public.claims from authenticated;
grant update (status, updated_at) on public.claims to authenticated;
grant select, insert on public.claim_messages to authenticated;
revoke all on public.claims from anon, public;
revoke all on public.claim_messages from anon, public;

drop policy if exists "Claim participants can view claims" on public.claims;
create policy "Claim participants can view claims"
  on public.claims for select
  to authenticated
  using ((select auth.uid()) = claimant_id or (select auth.uid()) = owner_id);

drop policy if exists "Users can claim reports they do not own" on public.claims;
create policy "Users can claim reports they do not own"
  on public.claims for insert
  to authenticated
  with check (
    (select auth.uid()) = claimant_id
    and claimant_id <> owner_id
    and status = 'pending'
    and exists (
      select 1
      from public.items as item
      where item.id = claims.item_id
        and item.user_id = claims.owner_id
        and item.is_resolved = false
    )
  );

drop policy if exists "Owners can update claim status" on public.claims;
create policy "Owners can update claim status"
  on public.claims for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Claim participants can delete claims" on public.claims;
create policy "Claim participants can delete claims"
  on public.claims for delete
  to authenticated
  using ((select auth.uid()) = claimant_id or (select auth.uid()) = owner_id);

drop policy if exists "Claim participants can view messages" on public.claim_messages;
create policy "Claim participants can view messages"
  on public.claim_messages for select
  to authenticated
  using (
    exists (
      select 1
      from public.claims
      where claims.id = claim_messages.claim_id
        and ((select auth.uid()) = claims.claimant_id or (select auth.uid()) = claims.owner_id)
    )
  );

drop policy if exists "Claim participants can send messages" on public.claim_messages;
create policy "Claim participants can send messages"
  on public.claim_messages for insert
  to authenticated
  with check (
    (select auth.uid()) = sender_id
    and exists (
      select 1
      from public.claims
      where claims.id = claim_messages.claim_id
        and ((select auth.uid()) = claims.claimant_id or (select auth.uid()) = claims.owner_id)
    )
  );
