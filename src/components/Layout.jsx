import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = [
  { to: '/', ico: '📊', label: 'Dashboard', short: 'Home', end: true },
  { to: '/contacts', ico: '👥', label: 'Contacts', short: 'Contacts' },
  { to: '/pipeline', ico: '🗂️', label: 'Pipeline', short: 'Pipeline' },
  { to: '/conversations', ico: '💬', label: 'Conversations', short: 'Inbox' },
  { to: '/calendar', ico: '📅', label: 'Calendar', short: 'Calendar' },
];

export default function Layout({ children }) {
  const { org, user, profile, signOut } = useAuth();
  const initials = (profile?.full_name || user?.email || '?')
    .split(/[@ ]/)[0]
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">S2</div>
          <div className="name">
            Ship2Shore
            <small>Ops Center</small>
          </div>
        </div>
        <nav className="nav">
          <div className="nav-label">Workspace</div>
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              <span className="ico">{l.ico}</span>
              <span>{l.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="org">{org?.name || 'Loading…'}</div>
          <small>{user?.email}</small>
          <br />
          <button onClick={signOut}>Sign out →</button>
        </div>
      </aside>
      <main className="main">{children}</main>

      {/* Mobile bottom navigation — shown only on phone-sized screens */}
      <nav className="bottom-nav">
        {LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            <span className="ico">{l.ico}</span>
            <span className="bn-label">{l.short}</span>
          </NavLink>
        ))}
        <button type="button" onClick={signOut}>
          <span className="ico">⎋</span>
          <span className="bn-label">Sign out</span>
        </button>
      </nav>
    </div>
  );
}
