-- ============================================================================
-- Self-serve white-label onboarding — RLS policies
-- ----------------------------------------------------------------------------
-- Lets a freshly signed-in user (via magic link) create their own workspace:
-- an organization, claim ownership, and seed a pipeline + stages. This is what
-- src/pages/Onboarding.jsx does client-side, so these policies must exist for
-- that flow to succeed.
--
-- Review before running. Every rule is scoped to the calling user (auth.uid())
-- and the "claim ownership" rule only allows becoming the FIRST member of an
-- org that has no members yet — so a user can never add themselves into another
-- tenant's workspace.
--
-- Run:  supabase db execute --file supabase/migrations/0001_self_serve_onboarding.sql
--   or paste into the Supabase SQL editor.
-- ============================================================================

-- profiles: a user may create/update only their own profile row.
drop policy if exists "self can upsert own profile" on public.profiles;
create policy "self can upsert own profile" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "self can update own profile" on public.profiles;
create policy "self can update own profile" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- organizations: any authenticated user may create a new organization.
drop policy if exists "authenticated can create org" on public.organizations;
create policy "authenticated can create org" on public.organizations
  for insert to authenticated
  with check (true);

-- memberships: a user may add THEMSELVES as the first member (owner) of an org
-- that currently has no members. Prevents self-joining a populated tenant.
drop policy if exists "claim ownership of empty org" on public.memberships;
create policy "claim ownership of empty org" on public.memberships
  for insert to authenticated
  with check (
    profile_id = auth.uid()
    and not exists (
      select 1 from public.memberships m where m.org_id = memberships.org_id
    )
  );

-- pipelines: members of an org may create pipelines for that org.
drop policy if exists "members can create pipelines" on public.pipelines;
create policy "members can create pipelines" on public.pipelines
  for insert to authenticated
  with check (
    org_id in (select org_id from public.memberships where profile_id = auth.uid())
  );

-- stages: members of an org may create stages for that org.
drop policy if exists "members can create stages" on public.stages;
create policy "members can create stages" on public.stages
  for insert to authenticated
  with check (
    org_id in (select org_id from public.memberships where profile_id = auth.uid())
  );
