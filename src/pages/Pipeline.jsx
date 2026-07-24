import { useEffect, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { supabase } from '../lib/supabase.js';
import Topbar from '../components/Topbar.jsx';
import { money, initials } from '../lib/format.js';

const STAGE_DOTS = ['#1f6feb', '#14b8a6', '#f59e0b', '#8b5cf6', '#16a34a', '#e5484d'];

export default function Pipeline() {
  const [stages, setStages] = useState(null);
  const [deals, setDeals] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: st } = await supabase
        .from('stages')
        .select('id, name, position')
        .order('position', { ascending: true });
      const { data: op } = await supabase
        .from('opportunities')
        .select('id, title, value, stage_id, service_code, port, contacts ( full_name )')
        .order('created_at', { ascending: false });
      setStages(st || []);
      setDeals(op || []);
    })();
  }, []);

  async function onDragEnd(result) {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const newStageId = destination.droppableId;
    // optimistic update
    setDeals((ds) => ds.map((d) => (d.id === draggableId ? { ...d, stage_id: newStageId } : d)));
    setSaving(true);
    const { error } = await supabase
      .from('opportunities')
      .update({ stage_id: newStageId, updated_at: new Date().toISOString() })
      .eq('id', draggableId);
    setSaving(false);
    if (error) {
      // revert on failure
      setDeals((ds) => ds.map((d) => (d.id === draggableId ? { ...d, stage_id: source.droppableId } : d)));
      alert('Could not move card: ' + error.message);
    }
  }

  if (!stages) return (<><Topbar title="Pipeline" /><div className="spinner" /></>);

  const total = deals.reduce((s, d) => s + Number(d.value || 0), 0);

  return (
    <>
      <Topbar
        title="Pipeline"
        sub={`${deals.length} jobs · ${money(total)} in play`}
        actions={saving && <span className="muted">Saving…</span>}
      />
      <div className="content">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="board">
            {stages.map((stage, i) => {
              const cards = deals.filter((d) => d.stage_id === stage.id);
              const colTotal = cards.reduce((s, d) => s + Number(d.value || 0), 0);
              return (
                <div className="column" key={stage.id}>
                  <div className="column-head">
                    <span>
                      <span className="dot" style={{ background: STAGE_DOTS[i % STAGE_DOTS.length] }} />
                      {stage.name}
                    </span>
                    <span className="count">{cards.length}</span>
                  </div>
                  <div className="muted" style={{ padding: '0 14px 4px', fontSize: 12 }}>{money(colTotal)}</div>
                  <Droppable droppableId={stage.id}>
                    {(provided, snap) => (
                      <div
                        className={`column-body ${snap.isDraggingOver ? 'over' : ''}`}
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                      >
                        {cards.map((d, idx) => (
                          <Draggable key={d.id} draggableId={d.id} index={idx}>
                            {(p, s) => (
                              <div
                                className={`deal ${s.isDragging ? 'dragging' : ''}`}
                                ref={p.innerRef}
                                {...p.draggableProps}
                                {...p.dragHandleProps}
                              >
                                <div className="title">{d.title || 'Untitled job'}</div>
                                <div className="meta">
                                  <div className="mini-avatar" style={{ width: 22, height: 22, fontSize: 10 }}>
                                    {initials(d.contacts?.full_name || '?')}
                                  </div>
                                  {d.contacts?.full_name || 'No contact'}
                                </div>
                                {(d.port || d.service_code) && (
                                  <div className="meta">📍 {[d.service_code, d.port].filter(Boolean).join(' · ')}</div>
                                )}
                                {Number(d.value) > 0 && <div className="value">{money(d.value)}</div>}
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                        {cards.length === 0 && !snap.isDraggingOver && (
                          <div className="muted" style={{ fontSize: 12, textAlign: 'center', padding: 12 }}>Drop here</div>
                        )}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      </div>
    </>
  );
}
