-- ============================================================================
-- n8n automation: fire a webhook when an opportunity changes pipeline stage
-- ----------------------------------------------------------------------------
-- When opportunities.stage_id changes, POST the change to a per-org n8n webhook
-- so n8n can run automations (send SMS/email, notify Slack, update Wave, etc.).
--
-- Uses pg_net (Supabase's async HTTP extension). The webhook URL is stored per
-- organization in automation_settings, so each white-label tenant points at its
-- own n8n workflow.
--
-- TOMORROW / SETUP:
--   1. Run this migration.
--   2. Insert your n8n webhook URL for your org, e.g.:
--        insert into public.automation_settings (org_id, n8n_webhook_url)
--        values ('<your-org-id>', 'https://your-n8n/webhook/stage-change')
--        on conflict (org_id) do update set n8n_webhook_url = excluded.n8n_webhook_url;
--   3. Move an opportunity between stages and confirm n8n receives the payload.
--
-- Payload shape:
--   { event, opportunity_id, org_id, title, value, contact_id,
--     old_stage_id, new_stage_id, changed_at }
-- ============================================================================

create extension if not exists pg_net;

-- Per-tenant automation configuration.
create table if not exists public.automation_settings (
  org_id          uuid primary key references public.organizations(id) on delete cascade,
  n8n_webhook_url text,
  updated_at      timestamptz not null default now()
);

alter table public.automation_settings enable row level security;

drop policy if exists "members read automation settings" on public.automation_settings;
create policy "members read automation settings" on public.automation_settings
  for select to authenticated
  using (org_id in (select org_id from public.memberships where profile_id = auth.uid()));

drop policy if exists "owners manage automation settings" on public.automation_settings;
create policy "owners manage automation settings" on public.automation_settings
  for all to authenticated
  using (org_id in (select org_id from public.memberships
                    where profile_id = auth.uid() and role in ('owner','admin')))
  with check (org_id in (select org_id from public.memberships
                    where profile_id = auth.uid() and role in ('owner','admin')));

-- Trigger function: on stage change, POST to the org's n8n webhook (if set).
create or replace function public.notify_n8n_stage_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  hook text;
begin
  if new.stage_id is distinct from old.stage_id then
    select n8n_webhook_url into hook
      from public.automation_settings
     where org_id = new.org_id;

    if hook is not null and hook <> '' then
      perform net.http_post(
        url     := hook,
        headers := jsonb_build_object('Content-Type', 'application/json'),
        body    := jsonb_build_object(
          'event',        'opportunity.stage_changed',
          'opportunity_id', new.id,
          'org_id',         new.org_id,
          'title',          new.title,
          'value',          new.value,
          'contact_id',     new.contact_id,
          'old_stage_id',   old.stage_id,
          'new_stage_id',   new.stage_id,
          'changed_at',     now()
        )
      );
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_opportunity_stage_change on public.opportunities;
create trigger trg_opportunity_stage_change
  after update of stage_id on public.opportunities
  for each row
  execute function public.notify_n8n_stage_change();
