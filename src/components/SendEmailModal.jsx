import { useState } from 'react';
import Modal from './Modal.jsx';
import { supabase } from '../lib/supabase.js';

// Sends through the Gmail-backed /.netlify/functions/send-email (ported from the
// dispatch app). Requires that function + its Gmail env vars on this deploy.
export default function SendEmailModal({ contact, onClose }) {
  const [to, setTo] = useState(contact?.email || '');
  const [subject, setSubject] = useState(`Ship2Shore - ${contact?.full_name || ''}`.trim());
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }

  async function send() {
    if (!to || !body.trim()) { setMsg({ ok: false, text: 'Add a recipient and a message.' }); return; }
    setSending(true);
    setMsg(null);
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      const r = await fetch('/.netlify/functions/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ to, subject, body, contactId: contact?.id }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        setMsg({ ok: true, text: 'Sent ✓' });
        setTimeout(onClose, 800);
      } else {
        setMsg({ ok: false, text: j.error || `Send failed (${r.status}). Is the send-email function deployed with Gmail env vars?` });
      }
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      title={`Email ${contact?.full_name || contact?.email || ''}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn accent" onClick={send} disabled={sending}>
            {sending ? 'Sending…' : '✉️ Send'}
          </button>
        </>
      }
    >
      <div className="field">
        <label>To</label>
        <input className="input" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <div className="field">
        <label>Subject</label>
        <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="field">
        <label>Message</label>
        <textarea className="input" rows={8} value={body} onChange={(e) => setBody(e.target.value)} autoFocus />
      </div>
      {msg && <div className={`notice ${msg.ok ? '' : 'err'}`}>{msg.ok ? '✅' : '⚠️'} {msg.text}</div>}
    </Modal>
  );
}
