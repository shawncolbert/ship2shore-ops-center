import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import { money, dateTime, initials } from '../lib/format.js';

export default function Dashboard() {
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [upcoming, setUpcoming] = useState([]);

  useEffect(() => {
    (async () => {
      const [contacts, opps, appts, recentContacts] = await Promise.all([
        supabase.from('contacts').select('id', { count: 'exact', head: true }),
        supabase.from('opportunities').select('value, status'),
        supabase
          .from('appointments')
          .select('id, title, start_at, status, contacts ( full_name )')
          .gte('start_at', new Date().toISOString())
          .order('start_at', { ascending: true })
          .limit(6),
        supabase
          .from('contacts')
          .select('id, full_name, company, segment, created_at')
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      const oppRows = opps.data || [];
      const open = oppRows.filter((o) => o.status === 'open');
      const won = oppRows.filter((o) => o.status === 'won');
      setStats({
        contacts: contacts.count ?? 0,
        openCount: open.length,
        openValue: open.reduce((s, o) => s + Number(o.value || 0), 0),
        wonValue: won.reduce((s, o) => s + Number(o.value || 0), 0),
        apptCount: appts.data?.length ?? 0,
      });
      setUpcoming(appts.data || []);
      setRecent(recentContacts.data || []);
    })();
  }, []);

  return (
    <>
      <Topbar title="Dashboard" sub="Your booking operation at a glance" />
      <div className="content">
        {!stats ? (
          <div className="spinner" />
        ) : (
          <>
            <div className="stat-grid">
              <div className="stat">
                <div className="label">👥 Contacts</div>
                <div className="value">{stats.contacts}</div>
                <div className="foot">Total in CRM</div>
              </div>
              <div className="stat">
                <div className="label">🗂️ Open jobs</div>
                <div className="value">{stats.openCount}</div>
                <div className="foot">In the pipeline now</div>
              </div>
              <div className="stat">
                <div className="label">💰 Open value</div>
                <div className="value">{money(stats.openValue)}</div>
                <div className="foot">Un-won opportunity value</div>
              </div>
              <div className="stat">
                <div className="label">✅ Won</div>
                <div className="value" style={{ color: 'var(--won)' }}>{money(stats.wonValue)}</div>
                <div className="foot">Closed / paid</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-head">
                  <h3>Recent contacts</h3>
                  <button className="btn ghost" onClick={() => nav('/contacts')}>View all →</button>
                </div>
                <div className="card-body">
                  <table className="table">
                    <tbody>
                      {recent.map((c) => (
                        <tr key={c.id} onClick={() => nav(`/contacts/${c.id}`)}>
                          <td>
                            <div className="name-cell">
                              <div className="mini-avatar">{initials(c.full_name)}</div>
                              <div>
                                {c.full_name || 'Unnamed'}
                                {c.company && <div className="muted" style={{ fontSize: 12 }}>{c.company}</div>}
                              </div>
                            </div>
                          </td>
                          <td className="right">
                            {c.segment && <span className={`badge ${c.segment}`}>{c.segment}</span>}
                          </td>
                        </tr>
                      ))}
                      {recent.length === 0 && (
                        <tr><td className="muted" style={{ padding: 24 }}>No contacts yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <h3>Upcoming appointments</h3>
                  <button className="btn ghost" onClick={() => nav('/calendar')}>Calendar →</button>
                </div>
                <div className="card-body">
                  {upcoming.length === 0 ? (
                    <div className="empty"><div className="big">📅</div>Nothing scheduled ahead.</div>
                  ) : (
                    <table className="table">
                      <tbody>
                        {upcoming.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <div style={{ fontWeight: 600 }}>{a.title || 'Escort'}</div>
                              <div className="muted" style={{ fontSize: 12 }}>{a.contacts?.full_name || '—'}</div>
                            </td>
                            <td className="right muted" style={{ fontSize: 13 }}>{dateTime(a.start_at)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
