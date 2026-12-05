'use client';
import Link from 'next/link';
import { describeActivity } from '@/src/shared/activity';
import { ApiError } from './api';
import { useActivity } from './hooks';

const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function ActivityFeed({ slug }: { slug: string }) {
  const feed = useActivity(slug);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <section className="card" aria-labelledby="activity-title" style={{ marginTop: 'var(--s-3)' }}>
      <h3 id="activity-title">Recent activity</h3>
      {feed.isPending && <p className="muted" role="status">Loading activity…</p>}
      {feed.isError && (
        <p role="alert">
          {feed.error instanceof ApiError ? feed.error.message : 'Could not load activity.'}{' '}
          <button className="btn btn-secondary btn-sm" onClick={() => (items.length ? feed.fetchNextPage() : feed.refetch())}>Try again</button>
        </p>
      )}
      {feed.isSuccess && items.length === 0 && <p className="muted">Nothing has happened here yet.</p>}

      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {items.map((a) => {
          const { verb, subject, suffix } = describeActivity(a);
          return (
            <li key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13.5, overflowWrap: 'anywhere' }}>
              <strong>{a.user?.name ?? 'Someone'}</strong> {verb}
              {subject && <> {a.target ? <Link href={a.target.href} style={{ textDecoration: 'underline' }}>{subject}</Link> : <span>“{subject}”</span>}</>}
              {suffix && ` ${suffix}`}
              <time className="muted" style={{ display: 'block', fontSize: 12 }} dateTime={a.createdAt}>{when.format(new Date(a.createdAt))}</time>
            </li>
          );
        })}
      </ul>

      {feed.hasNextPage && (
        <button className="btn btn-secondary btn-sm" style={{ marginTop: 'var(--s-1)' }} disabled={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>
          {feed.isFetchingNextPage ? 'Loading…' : 'Show older activity'}
        </button>
      )}
    </section>
  );
}
