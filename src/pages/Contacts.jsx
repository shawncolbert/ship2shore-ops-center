import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import Modal from '../components/Modal.jsx';
import { initials, prettyPhone } from '../lib/format.js';

const SEGMENTS = ['broker', 'dispatcher', 'military', 'transporter', 'private', 'other'];

export default function Contacts() {
  const nav = useNavigate();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [seg, setSeg] = useState('');
  const [adding, setAdding] = useState(false);

  async function load() {
    const { data } = await supabase
      .from('contacts')
      .select('id, full_name, company, phone, email, segment, tags, created_at')
      .order('created_at', { ascending: false });
    setRows(data || []);
  }
  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = q.toLowerCase();
    return rows.filter((c) => {
      if (seg && c.segment !== seg) return false;
      if (!needle) return true;
      return [c.full_name, c.company, c.email, c.phone]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(needle));
    });
  }, [rows, q, seg]);

  return (
    <>
      <Topbar
        title="Contacts"
        sub={rows ? `${rows.length} in your CRM` : 'Loading…'}
        actions={
          <button className="btn primary" onClick={() => setAdding(true)}>
            + New contact
          </button>
        }
      />
      <div className="content">
        <div className="wrap-head">
          <div className="row">
            <div className="search" style={{ width: 320 }}>
              <span className="ico">🔍</span>
              <input
                className="input"
                placeholder="Search name, company, email, phone…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select className="select" style={{ width: 170 }} value={seg} onChange={(e) => setSeg(e.target.value)}>
              <option value="">All segments</option>
              {SEGMENTS.map((s) => (
                <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="muted">{filtered.length} shown</div>
        </div>

        <div className="card">
          {!rows ? (
            <div className="spinner" />
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Company</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Segment</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} onClick={() => nav(`/contacts/${c.id}`)}>
                    <td>
                      <div className="name-cell">
                        <div className="mini-avatar">{initials(c.full_name || c.email)}</div>
                        {c.full_name || <span className="muted">Unnamed</span>}
                      </div>
                    </td>
                    <td>{c.company || <span className="muted">—</span>}</td>
                    <td>{c.phone ? prettyPhone(c.phone) : <span className="muted">—</span>}</td>
                    <td className="muted">{c.email || '—'}</td>
                    <td>{c.segment && <span className={`badge ${c.segment}`}>{c.segment}</span>}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="empty">No contacts match your filters.</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {adding && (
        <AddContact
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            load();
          }}
        />
      )}
    </>
  );
}

function AddContact({ onClose, onSaved }) {
  const [form, setForm] = useState({ full_name: '', company: '', phone: '', email: '', segment: 'other' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    setSaving(true);
    setErr('');
    // org_id is required; pull the caller's org from their membership.
    const { data: mem } = await supabase.from('memberships').select('org_id').limit(1).maybeSingle();
    if (!mem?.org_id) {
      setErr('Could not resolve your organization.');
      setSaving(false);
      return;
    }
    const { error } = await supabase.from('contacts').insert({
      org_id: mem.org_id,
      full_name: form.full_name || null,
      company: form.company || null,
      phone: form.phone || null,
      email: form.email || null,
      segment: form.segment,
      source: 'ops-center',
    });
    setSaving(false);
    if (error) setErr(error.message);
    else onSaved();
  }

  return (
    <Modal
      title="New contact"
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={save} disabled={saving}>
            {saving ? 'Saving…' : 'Save contact'}
          </button>
        </>
      }
    >
      <div className="field">
        <label>Full name</label>
        <input className="input" value={form.full_name} onChange={set('full_name')} autoFocus />
      </div>
      <div className="field">
        <label>Company</label>
        <input className="input" value={form.company} onChange={set('company')} />
      </div>
      <div className="row" style={{ gap: 12 }}>
        <div className="field" style={{ flex: 1 }}>
          <label>Phone</label>
          <input className="input" value={form.phone} onChange={set('phone')} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label>Email</label>
          <input className="input" type="email" value={form.email} onChange={set('email')} />
        </div>
      </div>
      <div className="field">
        <label>Segment</label>
        <select className="select" value={form.segment} onChange={set('segment')}>
          {SEGMENTS.map((s) => (
            <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>
      {err && <div className="notice err">⚠️ {err}</div>}
    </Modal>
  );
}
