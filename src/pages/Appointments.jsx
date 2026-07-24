import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import { dateTime } from '../lib/format.js';

const STATUS_BADGE = {
  scheduled: 'broker',
  completed: 'military',
  no_show: 'private',
  cancelled: 'other',
};

export default function Appointments() {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('appointments')
        .select('id, title, port, service_code, start_at, end_at, status, source, contacts ( full_name )')
        .order('start_at', { ascending: false })
        .limit(200);
      setRows(data || []);
    })();
  }, []);

  const now = Date.now();
  const upcoming = (rows || []).filter((a) => a.start_at && new Date(a.start_at).getTime() >= now);
  const past = (rows || []).filter((a) => !a.start_at || new Date(a.start_at).getTime() < now);

  return (
    <>
      <Topbar title="Calendar" sub="Escort appointments — synced from Calendly" />
      <div className="content">
        {!rows ? (
          <div className="spinner" />
        ) : (
          <>
            <Section title={`Upcoming (${upcoming.length})`} rows={upcoming} empty="Nothing scheduled ahead." />
            <div style={{ height: 20 }} />
            <Section title={`Past (${past.length})`} rows={past} empty="No past appointments." />
          </>
        )}
      </div>
    </>
  );
}

function Section({ title, rows, empty }) {
  return (
    <div className="card">
      <div className="card-head"><h3>{title}</h3></div>
      <div className="card-body">
        {rows.length === 0 ? (
          <div className="empty"><div className="big">📅</div>{empty}</div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Appointment</th><th>Contact</th><th>When</th><th>Status</th></tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{a.title || 'Escort'}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{[a.service_code, a.port].filter(Boolean).join(' · ') || '—'}</div>
                  </td>
                  <td>{a.contacts?.full_name || <span className="muted">—</span>}</td>
                  <td className="muted" style={{ fontSize: 13 }}>{dateTime(a.start_at)}</td>
                  <td><span className={`badge ${STATUS_BADGE[a.status] || 'other'}`}>{a.status || '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
