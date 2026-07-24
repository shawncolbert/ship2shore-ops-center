import { useAuth } from '../context/AuthContext.jsx';

export default function Topbar({ title, sub, actions }) {
  const { user, profile } = useAuth();
  const initials = (profile?.full_name || user?.email || '?')
    .split(/[@ ]/)[0]
    .slice(0, 2)
    .toUpperCase();
  return (
    <div className="topbar">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <div className="row">
        {actions}
        <div className="who">
          <span>{profile?.full_name || user?.email}</span>
          <div className="avatar">{initials}</div>
        </div>
      </div>
    </div>
  );
}
