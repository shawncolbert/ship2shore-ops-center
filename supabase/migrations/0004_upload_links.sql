-- ============================================================================
-- Customer-facing delivery-order upload links
-- ----------------------------------------------------------------------------
-- You generate a share link (/u/<token>) for a contact/job and send it to the
-- customer. They upload their delivery order through the public-upload Netlify
-- function, which validates the token with the service role and writes the file
-- to the 'delivery-orders' bucket + an attachments row. Customers never get
-- direct DB or storage access.
--
-- Run after 0003 (needs the attachments table + delivery-orders bucket).
-- ============================================================================

create table if not exists public.upload_links (
  id             uuid primary key default gen_random_uuid(),
  token          text not null unique,
  org_id         uuid not null references public.organizations(id) on delete cascade,
  contact_id     uuid references public.contacts(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  label          text,
  expires_at     timestamptz,
  use_count      integer not null default 0,
  last_used_at   timestamptz,
  created_by     uuid references public.profiles(id),
  created_at     timestamptz not null default now()
);

create index if not exists upload_links_token_idx on public.upload_links (token);
create index if not exists upload_links_contact_idx on public.upload_links (contact_id);

alter table public.upload_links enable row level security;

-- Only authenticated org members create/read/manage links. The public upload
-- path uses the service role in the Netlify function, so no anon policy here.
drop policy if exists "members read upload_links" on public.upload_links;
create policy "members read upload_links" on public.upload_links
  for select to authenticated
  using (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

drop policy if exists "members create upload_links" on public.upload_links;
create policy "members create upload_links" on public.upload_links
  for insert to authenticated
  with check (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

drop policy if exists "members delete upload_links" on public.upload_links;
create policy "members delete upload_links" on public.upload_links
  for delete to authenticated
  using (org_id in (select org_id from public.memberships where profile_id = auth.uid()));
