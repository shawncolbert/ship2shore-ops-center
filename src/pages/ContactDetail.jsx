import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import { initials, prettyPhone, money, dateShort } from '../lib/format.js';

const SEGMENTS = ['broker', 'dispatcher', 'military', 'transporter', 'private', 'other'];

export default function ContactDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [c, setC] = useState(null);
  const [opps, setOpps] = useState([]);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('contacts').select('*').eq('id', id).maybeSingle();
      setC(data);
      setForm(data || {});
      const { data: o } = await supabase
        .from('opportunities')
        .select('id, title, value, status, stages ( name )')
        .eq('contact_id', id)
        .order('created_at', { ascending: false });
      setOpps(o || []);
    })();
  }, [id]);

  async function save() {
    setSaving(true);
    const patch = {
      full_name: form.full_name || null,
      company: form.company || null,
      phone: form.phone || null,
      email: form.email || null,
      segment: form.segment || null,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('contacts').update(patch).eq('id', id);
    setSaving(false);
    if (error) return alert(error.message);
    setC({ ...c, ...patch });
    setEdit(false);
  }

  if (!c) return (<><Topbar title="Contact" /><div className="spinner" /></>);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <Topbar
        title={c.full_name || 'Contact'}
        sub={c.company || c.email}
        actions={
          <>
            <button className="btn ghost" onClick={() => nav('/contacts')}>← Back</button>
            {edit ? (
              <>
                <button className="btn" onClick={() => { setEdit(false); setForm(c); }}>Cancel</button>
                <button className="btn primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
              </>
            ) : (
              <button className="btn primary" onClick={() => setEdit(true)}>Edit</button>
            )}
          </>
        }
      />
      <div className="content">
        <div className="grid-2">
          <div className="card">
            <div className="card-head"><h3>Details</h3></div>
            <div className="card-body" style={{ padding: 20 }}>
              {edit ? (
                <>
                  <Row label="Full name"><input className="input" value={form.full_name || ''} onChange={set('full_name')} /></Row>
                  <Row label="Company"><input className="input" value={form.company || ''} onChange={set('company')} /></Row>
                  <Row label="Phone"><input className="input" value={form.phone || ''} onChange={set('phone')} /></Row>
                  <Row label="Email"><input className="input" value={form.email || ''} onChange={set('email')} /></Row>
                  <Row label="Segment">
                    <select className="select" value={form.segment || 'other'} onChange={set('segment')}>
                      {SEGMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Row>
                  <Row label="Notes"><textarea className="input" rows={4} value={form.notes || ''} onChange={set('notes')} /></Row>
                </>
              ) : (
                <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
                  <div className="mini-avatar" style={{ width: 56, height: 56, fontSize: 20 }}>{initials(c.full_name || c.email)}</div>
                  <div style={{ flex: 1 }}>
                    <Field label="Phone" value={c.phone ? prettyPhone(c.phone) : '—'} />
                    <Field label="Email" value={c.email || '—'} />
                    <Field label="Company" value={c.company || '—'} />
                    <Field label="Segment" value={c.segment ? <span className={`badge ${c.segment}`}>{c.segment}</span> : '—'} />
                    <Field label="Source" value={c.source || '—'} />
                    {c.tags?.length > 0 && (
                      <Field label="Tags" value={c.tags.map((t) => <span key={t} className="tag">{t}</span>)} />
                    )}
                    {c.notes && <Field label="Notes" value={c.notes} />}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-head"><h3>Jobs ({opps.length})</h3></div>
            <div className="card-body">
              {opps.length === 0 ? (
                <div className="empty"><div className="big">🗂️</div>No jobs for this contact.</div>
              ) : (
                <table className="table">
                  <tbody>
                    {opps.map((o) => (
                      <tr key={o.id} onClick={() => nav('/pipeline')}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{o.title || 'Job'}</div>
                          <div className="muted" style={{ fontSize: 12 }}>{o.stages?.name}</div>
                        </td>
                        <td className="right" style={{ fontWeight: 700 }}>{money(o.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const Row = ({ label, children }) => (
  <div className="field"><label>{label}</label>{children}</div>
);
const Field = ({ label, value }) => (
  <div style={{ marginBottom: 14 }}>
    <div className="muted" style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em' }}>{label}</div>
    <div style={{ marginTop: 3 }}>{value}</div>
  </div>
);
