'use client';
import { Icon } from '../ui';
import type { TaskPriority } from '../api';
import { dueKey, todayKey } from '@/src/shared/calendar';
import { useDateFormat } from '../dateContext';

export function PriorityPill({ priority }: { priority: TaskPriority }) {
  if (priority === 'NONE') return null;
  const icon = priority === 'URGENT' ? 'i-zap' : priority === 'HIGH' ? 'i-warn' : 'i-target';
  const label = priority[0] + priority.slice(1).toLowerCase();
  return <span className={`prio prio-${priority}`}><Icon name={icon} /> {label}</span>;
}

export function DueLabel({ due }: { due: string | null }) {
  const fmt = useDateFormat();
  if (!due) return null;
  // Compare and format as calendar days so every timezone sees the same date.
  const overdue = dueKey(due) < todayKey();
  const label = fmt.day(due, false);
  return <span className={`due ${overdue ? 'overdue' : ''}`}><Icon name="i-cal" /> {label}</span>;
}

export const pos = (p: string | number) => (typeof p === 'number' ? p : parseFloat(p) || 0);
