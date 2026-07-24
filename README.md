# Ship2Shore Ops Center

A HighLevel-style CRM control panel for **Ship2Shore Booking** (TWIC vehicle
escort). React (Vite) front-end on top of the live Supabase backend, built to
white-label to agency clients later.

## Stack

- **React 18 + Vite** — SPA front-end
- **Supabase** — Postgres, Row Level Security, magic-link auth (project `ofntwhbbhujwyttmvlew`)
- **@hello-pangea/dnd** — drag-and-drop pipeline board
- **Netlify** — hosting (`netlify.toml` included, SPA redirect configured)

## Modules

| Route | What it does |
|-------|--------------|
| `/` Dashboard | Live stat tiles (contacts, open jobs, open/won value), recent contacts, upcoming appointments |
| `/contacts` | Searchable/filterable contact list, create new contacts |
| `/contacts/:id` | Contact detail with inline edit + their jobs |
| `/pipeline` | Kanban board over the 6 stages; drag a card to change its stage (writes back to `opportunities.stage_id`) |
| `/conversations` | Unified inbox (email/SMS) — reads `conversations` |
| `/calendar` | Appointments, split upcoming / past — synced from Calendly |

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
```

The Supabase URL and publishable (anon) key ship as built-in defaults, so it
runs with no config. To point at a different tenant, copy `.env.example` to
`.env` and override `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

### Auth note (magic link)

Sign-in uses Supabase magic links. For the link to work, add your app origins
to **Supabase → Authentication → URL Configuration → Redirect URLs**:

- `http://localhost:5173` (local dev)
- your Netlify domain (production)

Only users who have a `profiles` row + `memberships` row for the organization
will see data — Row Level Security scopes every table by org.

## Deploy (Netlify)

- Build command: `npm run build`
- Publish directory: `dist`

Both are already set in `netlify.toml`. Point Netlify at this repo and it
deploys as-is.

## Multi-tenant / white-label

Every table carries `org_id` and is RLS-scoped. The app resolves the signed-in
user's org from their `memberships` row, so a future agency tenant gets an
isolated workspace.

### Self-serve onboarding

A signed-in user with **no** membership is routed to `src/pages/Onboarding.jsx`,
which creates their organization, claims ownership, and seeds a default pipeline
+ the 6 stages — then drops them into the dashboard. New tenants provision
themselves; no manual setup.

This requires the RLS policies in
`supabase/migrations/0001_self_serve_onboarding.sql` (create org, first-owner
claim, seed pipeline/stages — each scoped to `auth.uid()`). Run that migration
before using onboarding.

## Automations (n8n)

`supabase/migrations/0002_n8n_stage_change_emitter.sql` adds a trigger that
POSTs to a per-org n8n webhook whenever an opportunity changes pipeline stage,
so n8n can drive downstream automations. Set each tenant's webhook URL in the
`automation_settings` table (see the file header for the exact insert).

## Migrations

SQL under `supabase/migrations/` is applied against the Supabase project
(`ofntwhbbhujwyttmvlew`) via the SQL editor or `supabase db execute`. Review
each before running — they change RLS and add triggers.
