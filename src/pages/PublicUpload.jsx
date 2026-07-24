import { useState } from 'react';
import { useParams } from 'react-router-dom';

// Public, no-auth page a customer opens via a share link (/u/<token>) to upload
// their delivery order. Posts to the public-upload function which validates the
// token server-side.
function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PublicUpload() {
  const { token } = useParams();
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) { setErr('File is too large (max 8 MB).'); setStatus('error'); return; }
    setStatus('sending');
    setErr('');
    try {
      const dataBase64 = await toBase64(file);
      const r = await fetch('/.netlify/functions/public-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, filename: file.name, contentType: file.type, dataBase64 }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) setStatus('done');
      else { setErr(j.error || `Upload failed (${r.status}).`); setStatus('error'); }
    } catch (e2) {
      setErr(e2.message);
      setStatus('error');
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="logo-lg">S2</div>
        <h1>Send your delivery order</h1>
        <p>Upload your delivery order or paperwork for Ship2Shore. PDF or photo, up to 8&nbsp;MB.</p>

        {status === 'done' ? (
          <div className="notice">✅ Received — thank you! Your delivery order was sent to Ship2Shore. You can upload another if needed.
            <div style={{ marginTop: 10 }}>
              <button className="btn" onClick={() => { setFile(null); setStatus('idle'); }}>Upload another</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label>File</label>
              <input
                className="input"
                type="file"
                required
                accept=".pdf,.png,.jpg,.jpeg,.heic,.doc,.docx,.xls,.xlsx"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file && <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>{file.name} · {Math.max(1, Math.round(file.size / 1024))} KB</div>}
            </div>
            <button className="btn accent" disabled={status === 'sending' || !file}>
              {status === 'sending' ? 'Uploading…' : 'Upload delivery order'}
            </button>
            {status === 'error' && <div className="notice err">⚠️ {err}</div>}
          </form>
        )}
      </div>
    </div>
  );
}
