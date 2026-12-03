'use client';
import { useMemo, useRef, useState } from 'react';
import { addMonths, groupByDueDay, isOverdue, monthGrid, todayKey, type Month } from '@/src/shared/calendar';
import type { Task } from '../api';
import { Icon } from '../ui';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const utcLabel = (key: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(key).toLocaleDateString('en-GB', { ...opts, timeZone: 'UTC' });

export default function CalendarView({
  tasks, onOpen, onReschedule,
}: {
  tasks: Task[];
  onOpen: (id: string) => void;
  /** `day` is a YYYY-MM-DD key, or null to clear the due date. */
  onReschedule: (id: string, day: string | null) => void;
}) {
  const today = todayKey();
  const [month, setMonth] = useState<Month>(() => ({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 }));
  const [over, setOver] = useState<string | null>(null);
  const dragId = useRef<string | null>(null);

  const cells = useMemo(() => monthGrid(month), [month]);
  const { byDay, unscheduled } = useMemo(() => groupByDueDay(tasks), [tasks]);
  const title = utcLabel(new Date(Date.UTC(month.year, month.month, 1)).toISOString(), { month: 'long', year: 'numeric' });

  /** Props that turn an element into a drop zone. `zone` is a day key or 'none'. */
  const dropZone = (zone: string) => ({
    onDragOver: (e: React.DragEvent) => { if (dragId.current) { e.preventDefault(); setOver(zone); } },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const id = dragId.current;
      dragId.current = null;
      setOver(null);
      if (id) onReschedule(id, zone === 'none' ? null : zone);
    },
  });

  const chip = (t: Task) => (
    <button
      key={t.id}
      type="button"
      className={`cal-chip ${isOverdue(t, today) ? 'overdue' : ''} ${t.status === 'DONE' || t.status === 'CANCELED' ? 'closed' : ''}`}
      title={isOverdue(t, today) ? `${t.title} (overdue)` : t.title}
      draggable
      onDragStart={(e) => { dragId.current = t.id; e.dataTransfer.setData('text/plain', t.id); }}
      onDragEnd={() => { dragId.current = null; setOver(null); }}
      onClick={() => onOpen(t.id)}
    >
      <span className={`dot st-${t.status}`} />
      <span className="tt">{t.title}</span>
    </button>
  );

  return (
    <div className="cal">
      <div className="cal-bar">
        <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}><Icon name="i-chev-l" /></button>
        <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}><Icon name="i-chev-r" /></button>
        <h2 aria-live="polite">{title}</h2>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMonth({ year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) - 1 })}>Today</button>
      </div>

      <div className="cal-scroll">
        <div className="cal-grid">
          {WEEKDAYS.map((d) => <div key={d} className="cal-wd">{d}</div>)}
          {cells.map((c) => (
            <div
              key={c.key}
              role="group"
              aria-label={utcLabel(c.key, { weekday: 'long', day: 'numeric', month: 'long' })}
              className={`cal-day ${c.inMonth ? '' : 'out'} ${c.key === today ? 'today' : ''} ${over === c.key ? 'drop' : ''}`}
              {...dropZone(c.key)}
            >
              <span className="num">{c.day}</span>
              {byDay.get(c.key)?.map(chip)}
            </div>
          ))}
        </div>
      </div>

      <div className={`cal-unscheduled ${over === 'none' ? 'drop' : ''}`} {...dropZone('none')}>
        <h3>No due date <span className="n">{unscheduled.length}</span></h3>
        {unscheduled.length === 0
          ? <p className="muted">Every work item has a date. Drag one here to clear it.</p>
          : <div className="list">{unscheduled.map(chip)}</div>}
      </div>
    </div>
  );
}
