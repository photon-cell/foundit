-- Let users update only the copied display-name fields on their own claims and messages.
revoke update (claimant_name, claimant_initials) on public.claims from authenticated;
grant update (claimant_name, claimant_initials) on public.claims to authenticated;

drop policy if exists "Claimants can refresh their display name" on public.claims;
create policy "Claimants can refresh their display name"
  on public.claims for update
  to authenticated
  using ((select auth.uid()) = claimant_id)
  with check ((select auth.uid()) = claimant_id);

revoke update (sender_name) on public.claim_messages from authenticated;
grant update (sender_name) on public.claim_messages to authenticated;

drop policy if exists "Senders can refresh their display name" on public.claim_messages;
create policy "Senders can refresh their display name"
  on public.claim_messages for update
  to authenticated
  using ((select auth.uid()) = sender_id)
  with check ((select auth.uid()) = sender_id);
