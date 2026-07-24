import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { supabase } from '../lib/supabase.js';

const DEFAULT_STAGES = [
  { name: 'New Booking', position: 0 },
  { name: 'Scheduled', position: 1 },
  { name: 'In Progress', position: 2 },
  { name: 'Completed', position: 3 },
  { name: 'Paid', position: 4, is_won: true },
  { name: 'Canceled', position: 5, is_lost: true },
];

const slugify = (s) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

export default function Onboarding() {
  const { user, reloadWorkspace, signOut } = useAuth();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function createWorkspace(e) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      // 1. Ensure a profile row exists for this auth user.
      await supabase
        .from('profiles')
        .upsert({ id: user.id, email: user.email, full_name: user.user_metadata?.full_name || null })
        .throwOnError();

      // 2. Create the organization (tenant root).
      const { data: orgRow } = await supabase
        .from('organizations')
        .insert({ name: name.trim(), slug: slugify(name) || null })
        .select('id')
        .single()
        .throwOnError();

      // 3. Make this user the owner.
      await supabase
        .from('memberships')
        .insert({ org_id: orgRow.id, profile_id: user.id, role: 'owner' })
        .throwOnError();

      // 4. Seed the default pipeline + stages so the board works immediately.
      const { data: pipe } = await supabase
        .from('pipelines')
        .insert({ org_id: orgRow.id, name: 'Sales Pipeline', is_default: true })
        .select('id')
        .single()
        .throwOnError();

      await supabase
        .from('stages')
        .insert(
          DEFAULT_STAGES.map((s) => ({
            org_id: orgRow.id,
            pipeline_id: pipe.id,
            name: s.name,
            position: s.position,
            is_won: !!s.is_won,
            is_lost: !!s.is_lost,
          }))
        )
        .throwOnError();

      // 5. Re-read the workspace so the app drops into the dashboard.
      await reloadWorkspace();
    } catch (e) {
      setErr(e.message || 'Could not create workspace. Check your permissions and try again.');
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="logo-lg">S2</div>
        <h1>Create your workspace</h1>
        <p>Name your company to set up its CRM — contacts, pipeline, and inbox, all isolated to your organization.</p>

        <form onSubmit={createWorkspace}>
          <div className="field">
            <label>Company / workspace name</label>
            <input
              className="input"
              required
              autoFocus
              placeholder="e.g. Ship2Shore Booking"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {name.trim() && (
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                Workspace URL slug: <code>{slugify(name) || '—'}</code>
              </div>
            )}
          </div>
          <button className="btn accent" disabled={busy || !name.trim()}>
            {busy ? 'Setting up…' : 'Create workspace →'}
          </button>
          {err && <div className="notice err">⚠️ {err}</div>}
        </form>

        <div style={{ marginTop: 18, fontSize: 13 }} className="muted">
          Signed in as {user?.email}. <button className="btn ghost" style={{ padding: '2px 6px' }} onClick={signOut}>Sign out</button>
        </div>
      </div>
    </div>
  );
}
