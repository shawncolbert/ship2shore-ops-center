import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState(null); // 'sent' | 'error' | 'sending'
  const [err, setErr] = useState('');

  async function submit(e) {
    e.preventDefault();
    setStatus('sending');
    setErr('');
    const { error } = await signInWithEmail(email.trim());
    if (error) {
      setErr(error.message);
      setStatus('error');
    } else {
      setStatus('sent');
    }
  }

  return (
    <div className="login">
      <div className="login-card">
        <div className="logo-lg">S2</div>
        <h1>Ship2Shore Ops Center</h1>
        <p>Sign in with a magic link — no password needed.</p>

        {status === 'sent' ? (
          <div className="notice">
            ✅ Check <strong>{email}</strong> for a sign-in link. You can close this tab.
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="field">
              <label>Work email</label>
              <input
                className="input"
                type="email"
                required
                autoFocus
                placeholder="you@ship2shore.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <button className="btn accent" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send magic link'}
            </button>
            {status === 'error' && <div className="notice err">⚠️ {err}</div>}
          </form>
        )}
      </div>
    </div>
  );
}
