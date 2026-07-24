-- ============================================================================
-- Delivery orders / file attachments for contacts and jobs
-- ----------------------------------------------------------------------------
-- Lets you attach delivery orders / PDFs to a contact (and optionally link them
-- to a specific job/opportunity). Files live in a private Storage bucket named
-- 'delivery-orders'; the attachments table tracks metadata + the pipeline link.
-- Path convention: <org_id>/<contact_id>/<timestamp>-<filename>
--
-- Run after 0001 (needs organizations/memberships/contacts/opportunities).
-- ============================================================================

create table if not exists public.attachments (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  contact_id     uuid references public.contacts(id) on delete cascade,
  opportunity_id uuid references public.opportunities(id) on delete set null,
  file_name      text not null,
  file_path      text not null,             -- object path in the 'delivery-orders' bucket
  mime_type      text,
  size_bytes     bigint,
  kind           text default 'delivery_order',
  uploaded_by    uuid references public.profiles(id),
  created_at     timestamptz not null default now()
);

create index if not exists attachments_contact_idx on public.attachments (contact_id);
create index if not exists attachments_opportunity_idx on public.attachments (opportunity_id);

alter table public.attachments enable row level security;

drop policy if exists "members read attachments" on public.attachments;
create policy "members read attachments" on public.attachments
  for select to authenticated
  using (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

drop policy if exists "members write attachments" on public.attachments;
create policy "members write attachments" on public.attachments
  for insert to authenticated
  with check (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

drop policy if exists "members delete attachments" on public.attachments;
create policy "members delete attachments" on public.attachments
  for delete to authenticated
  using (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

-- ── Storage bucket (private) ────────────────────────────────────────────────
insert into storage.buckets (id, name, public)
values ('delivery-orders', 'delivery-orders', false)
on conflict (id) do nothing;

-- Storage object policies: an org's members may read/write/delete objects whose
-- path begins with their org_id (the first path segment).
drop policy if exists "org members read delivery orders" on storage.objects;
create policy "org members read delivery orders" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'delivery-orders'
    and (split_part(name, '/', 1))::uuid in
        (select org_id from public.memberships where profile_id = auth.uid())
  );

drop policy if exists "org members upload delivery orders" on storage.objects;
create policy "org members upload delivery orders" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'delivery-orders'
    and (split_part(name, '/', 1))::uuid in
        (select org_id from public.memberships where profile_id = auth.uid())
  );

drop policy if exists "org members delete delivery orders" on storage.objects;
create policy "org members delete delivery orders" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'delivery-orders'
    and (split_part(name, '/', 1))::uuid in
        (select org_id from public.memberships where profile_id = auth.uid())
  );
