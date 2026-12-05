'use client';
import Link from 'next/link';
import { ApiError, type Notification } from './api';
import { useMarkRead, useNotifications } from './hooks';
import { Icon, useToast } from './ui';

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function NotificationsPage() {
  const toast = useToast();
  const list = useNotifications();
  const markRead = useMarkRead();
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const unread = list.data?.pages[0]?.unreadCount ?? 0;

  function mark(dto: { ids: string[] } | { all: true }) {
    markRead.mutate(dto, { onError: (e) => toast({ msg: e instanceof Error ? e.message : 'Could not update.', err: true }) });
  }

  function body(n: Notification) {
    return (
      <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <span style={{ fontWeight: n.isRead ? 400 : 600 }}>{!n.isRead && <span aria-label="Unread">● </span>}{n.title}</span>
        <time className="muted" style={{ fontSize: 12 }} dateTime={n.createdAt}>{when.format(new Date(n.createdAt))}</time>
      </span>
    );
  }

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h1>Inbox</h1>
        {unread > 0 && <button className="btn" disabled={markRead.isPending} onClick={() => mark({ all: true })}>Mark all as read</button>}
      </div>

      {list.isPending && <p className="muted" role="status">Loading notifications…</p>}
      {list.isError && (
        <p role="alert">
          {list.error instanceof ApiError ? list.error.message : 'Could not load notifications.'}{' '}
          <button className="btn" onClick={() => list.refetch()}>Try again</button>
        </p>
      )}
      {list.isSuccess && items.length === 0 && <p className="muted">You’re all caught up.</p>}

      <ul style={{ listStyle: 'none', padding: 0 }}>
        {items.map((n) => (
          <li key={n.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {n.href
                ? <Link href={n.href} onClick={() => { if (!n.isRead) mark({ ids: [n.id] }); }}>{body(n)}</Link>
                : body(n)}
            </div>
            {!n.isRead && (
              <button className="btn" aria-label={`Mark as read: ${n.title}`} title="Mark as read" onClick={() => mark({ ids: [n.id] })}>
                <Icon name="i-check" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {list.hasNextPage && (
        <button className="btn" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>
          {list.isFetchingNextPage ? 'Loading…' : 'Show older notifications'}
        </button>
      )}
    </div>
  );
}
