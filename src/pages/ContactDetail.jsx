import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../context/AuthContext.jsx';
import Topbar from '../components/Topbar.jsx';
import SendEmailModal from '../components/SendEmailModal.jsx';
import { initials, prettyPhone, money } from '../lib/format.js';
import { calendlyPrefillUrl, mailtoUrl } from '../lib/config.js';

const SEGMENTS = ['broker', 'dispatcher', 'military', 'transporter', 'private', 'other'];

export default function ContactDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { org, user } = useAuth();
  const [c, setC] = useState(null);
  const [opps, setOpps] = useState([]);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);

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
            {c.email && (
              <button className="btn" onClick={() => setEmailOpen(true)}>✉️ Email</button>
            )}
            <a className="btn accent" href={calendlyPrefillUrl(c)} target="_blank" rel="noreferrer">
              📅 Book
            </a>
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
                    <Field label="Phone" value={c.phone
                      ? <a href={`tel:${c.phone}`}>{prettyPhone(c.phone)}</a> : '—'} />
                    <Field label="Email" value={c.email
                      ? <a href={mailtoUrl(c)}>{c.email}</a> : '—'} />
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

        <div style={{ height: 20 }} />
        <DeliveryOrders contact={c} opps={opps} org={org} user={user} />

        <div style={{ height: 20 }} />
        <div className="card">
          <div className="card-head">
            <h3>Schedule appointment</h3>
            <a className="btn ghost" href={calendlyPrefillUrl(c)} target="_blank" rel="noreferrer">Open in new tab ↗</a>
          </div>
          <div className="card-body" style={{ padding: 16 }}>
            <div className="muted" style={{ fontSize: 13, marginBottom: 10 }}>
              Prefilled with {c.full_name || 'this contact'}{c.email ? ` · ${c.email}` : ''}. Pick a time to book.
            </div>
            <iframe
              title="Book on Calendly"
              src={calendlyPrefillUrl(c, { embed: true })}
              style={{ width: '100%', height: 640, border: 0, borderRadius: 10 }}
              loading="lazy"
            />
          </div>
        </div>
      </div>

      {emailOpen && <SendEmailModal contact={c} onClose={() => setEmailOpen(false)} />}
    </>
  );
}

// ── Delivery orders / files ────────────────────────────────────────────────
function DeliveryOrders({ contact, opps, org, user }) {
  const [files, setFiles] = useState(null);
  const [jobId, setJobId] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [info, setInfo] = useState('');
  const inputRef = useRef(null);

  async function load() {
    const { data, error } = await supabase
      .from('attachments')
      .select('id, file_name, file_path, size_bytes, opportunity_id, created_at, opportunities ( title )')
      .eq('contact_id', contact.id)
      .order('created_at', { ascending: false });
    if (error) {
      // Table not migrated yet — degrade gracefully.
      setFiles([]);
      setNote('File storage isn’t set up yet — run migration 0003_attachments_delivery_orders.sql to enable uploads.');
    } else {
      setFiles(data || []);
      setNote('');
    }
  }
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contact.id]);

  async function onPick(e) {
    const chosen = Array.from(e.target.files || []);
    if (!chosen.length || !org?.id) return;
    setBusy(true);
    setNote('');
    try {
      for (const file of chosen) {
        const safe = file.name.replace(/[^\w.\-]+/g, '_');
        const path = `${org.id}/${contact.id}/${Date.now()}-${safe}`;
        const up = await supabase.storage.from('delivery-orders').upload(path, file, { upsert: false });
        if (up.error) throw up.error;
        const { error } = await supabase.from('attachments').insert({
          org_id: org.id,
          contact_id: contact.id,
          opportunity_id: jobId || null,
          file_name: file.name,
          file_path: path,
          mime_type: file.type || null,
          size_bytes: file.size || null,
          uploaded_by: user?.id || null,
        });
        if (error) throw error;
      }
      await load();
    } catch (err) {
      setNote('Upload failed: ' + (err.message || err));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function download(f) {
    const { data, error } = await supabase.storage
      .from('delivery-orders')
      .createSignedUrl(f.file_path, 120);
    if (error) return alert(error.message);
    window.open(data.signedUrl, '_blank', 'noopener');
  }

  async function remove(f) {
    if (!confirm(`Delete ${f.file_name}?`)) return;
    await supabase.storage.from('delivery-orders').remove([f.file_path]);
    await supabase.from('attachments').delete().eq('id', f.id);
    load();
  }

  // Create a shareable link the customer opens to upload their own delivery order.
  async function getUploadLink() {
    if (!org?.id) return;
    setBusy(true); setNote(''); setInfo('');
    try {
      const token = (crypto?.randomUUID?.() || `${Date.now()}${Math.random()}`).replace(/-/g, '');
      const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
      const { error } = await supabase.from('upload_links').insert({
        token,
        org_id: org.id,
        contact_id: contact.id,
        opportunity_id: jobId || null,
        created_by: user?.id || null,
        expires_at: expires,
        label: contact.full_name || null,
      });
      if (error) throw error;
      const url = `${window.location.origin}/u/${token}`;
      try { await navigator.clipboard.writeText(url); } catch { /* clipboard may be blocked */ }
      setInfo(`Customer upload link (copied · valid 30 days): ${url}`);
    } catch (err) {
      setNote('Could not create link: ' + (err.message || err) + ' — run migration 0004_upload_links.sql.');
    } finally {
      setBusy(false);
    }
  }

  const kb = (n) => (n ? `${Math.max(1, Math.round(n / 1024))} KB` : '');

  return (
    <div className="card">
      <div className="card-head">
        <h3>Delivery Orders & Files{files ? ` (${files.length})` : ''}</h3>
        <div className="row" style={{ gap: 8 }}>
          {opps.length > 0 && (
            <select className="select" style={{ width: 170 }} value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">No job link</option>
              {opps.map((o) => <option key={o.id} value={o.id}>{o.title || 'Job'}</option>)}
            </select>
          )}
          <button className="btn" disabled={busy} onClick={getUploadLink} title="Create a link the customer can use to upload their delivery order">
            🔗 Request from customer
          </button>
          <button className="btn primary" disabled={busy} onClick={() => inputRef.current?.click()}>
            {busy ? 'Uploading…' : '⬆️ Upload'}
          </button>
          <input ref={inputRef} type="file" multiple hidden onChange={onPick}
            accept=".pdf,.png,.jpg,.jpeg,.heic,.doc,.docx,.xls,.xlsx" />
        </div>
      </div>
      <div className="card-body">
        {note && <div className="notice err" style={{ margin: 16 }}>⚠️ {note}</div>}
        {info && <div className="notice" style={{ margin: 16, wordBreak: 'break-all' }}>🔗 {info}</div>}
        {files === null ? (
          <div className="spinner" style={{ margin: 30 }} />
        ) : files.length === 0 ? (
          <div className="empty"><div className="big">📄</div>No delivery orders yet. Upload a PDF or photo to attach it to this contact{opps.length ? ' or a job' : ''}.</div>
        ) : (
          <table className="table">
            <tbody>
              {files.map((f) => (
                <tr key={f.id}>
                  <td className="name-cell" onClick={() => download(f)}>
                    <span className="mini-avatar" style={{ background: '#eef1f7' }}>📄</span>
                    <div>
                      <div style={{ fontWeight: 600 }}>{f.file_name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>
                        {kb(f.size_bytes)}{f.opportunities?.title ? ` · ${f.opportunities.title}` : ''}
                      </div>
                    </div>
                  </td>
                  <td className="right">
                    <button className="btn ghost" onClick={() => download(f)}>Download</button>
                    <button className="btn ghost" onClick={() => remove(f)}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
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
