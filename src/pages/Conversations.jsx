import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import { initials, dateTime } from '../lib/format.js';

export default function Conversations() {
  const [convos, setConvos] = useState(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from('conversations')
        .select('id, channel, unread, last_message_at, contacts ( full_name, email )')
        .order('last_message_at', { ascending: false, nullsFirst: false })
        .limit(100);
      setConvos(data || []);
    })();
  }, []);

  return (
    <>
      <Topbar title="Conversations" sub="Unified inbox — email & SMS" />
      <div className="content">
        <div className="card">
          {!convos ? (
            <div className="spinner" />
          ) : convos.length === 0 ? (
            <div className="empty">
              <div className="big">💬</div>
              <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>No conversations yet</div>
              Inbound email threads and messages will appear here as they arrive.
              <div style={{ marginTop: 6, fontSize: 12 }}>SMS is dormant until A2P is provisioned per tenant.</div>
            </div>
          ) : (
            <table className="table">
              <tbody>
                {convos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="name-cell">
                        <div className="mini-avatar">{initials(c.contacts?.full_name || c.contacts?.email)}</div>
                        <div>
                          {c.contacts?.full_name || c.contacts?.email || 'Unknown'}
                          <div className="muted" style={{ fontSize: 12 }}>{c.contacts?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="badge">{c.channel}</span></td>
                    <td className="right muted" style={{ fontSize: 13 }}>
                      {c.unread && <span className="badge broker" style={{ marginRight: 8 }}>unread</span>}
                      {dateTime(c.last_message_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
