'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { get, ApiError } from './api';
import { Icon } from './ui';

type Result = {
  query: string;
  projects: { id: string; name: string; icon: string | null; status: string; archived: boolean }[];
  tasks: { id: string; title: string; status: string; projectId: string; project: { name: string; icon: string | null } }[];
};

const label = (s: string) => s.toLowerCase().replace(/_/g, ' ');

export default function SearchPage({ slug }: { slug: string }) {
  const router = useRouter();
  const urlQ = useSearchParams().get('q') ?? '';
  const [text, setText] = useState(urlQ);
  const [q, setQ] = useState(urlQ.trim());

  // Debounce typing: only hit the API 300ms after the user stops, and mirror the term in the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      setQ(text.trim());
      router.replace(`/w/${slug}/search${text.trim() ? `?q=${encodeURIComponent(text.trim())}` : ''}`);
    }, 300);
    return () => clearTimeout(t);
  }, [text, slug, router]);

  const enabled = q.length >= 2;
  const res = useQuery({
    queryKey: ['workspace', slug, 'search', q],
    queryFn: () => get<Result>(`/workspaces/${slug}/search?q=${encodeURIComponent(q)}`),
    enabled,
    staleTime: 15_000,
  });
  const empty = res.data && res.data.projects.length === 0 && res.data.tasks.length === 0;

  return (
    <div className="page" style={{ maxWidth: 760 }}>
      <h1>Search</h1>
      <div className="switcher-search" style={{ margin: '12px 0 20px' }}>
        <Icon name="i-search" />
        <input autoFocus aria-label="Search tasks and projects" placeholder="Search tasks and projects…"
          value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      {!enabled && <p className="muted">Type at least 2 characters.</p>}
      {enabled && res.isPending && <p className="muted" role="status">Searching…</p>}
      {res.isError && <p role="alert">{res.error instanceof ApiError ? res.error.message : 'Search failed.'}</p>}
      {empty && <p className="muted">No results for “{q}”.</p>}

      {res.data && res.data.projects.length > 0 && (
        <section aria-label="Projects">
          <h2 style={{ fontSize: 14 }}>Projects</h2>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {res.data.projects.map((p) => (
              <li key={p.id}><Link className="side-proj" href={`/w/${slug}/projects/${p.id}`}>
                <span className="pic">{p.icon ?? <Icon name="i-layers" />}</span>
                <span className="nm">{p.name}</span><span className="ct">{p.archived ? 'archived' : label(p.status)}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
      {res.data && res.data.tasks.length > 0 && (
        <section aria-label="Tasks">
          <h2 style={{ fontSize: 14 }}>Tasks</h2>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {res.data.tasks.map((t) => (
              <li key={t.id}><Link className="side-proj" href={`/w/${slug}/projects/${t.projectId}`}>
                <span className="nm">{t.title}</span>
                <span className="ct">{t.project.name} · {label(t.status)}</span>
              </Link></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
