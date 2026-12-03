'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useProjects, useCreateProject, usePrefetchProject } from '../hooks';
import Modal from '../Modal';
import { Icon, useToast } from '../ui';

export default function ProjectsPage({ slug, openCreate = false }: { slug: string; openCreate?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const projectsQuery = useProjects(slug);
  const createMut = useCreateProject(slug);
  const prefetchProject = usePrefetchProject();

  const projects = projectsQuery.data ?? null;
  const error = projectsQuery.isError
    ? projectsQuery.error instanceof Error ? projectsQuery.error.message : 'Could not load projects.'
    : null;

  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const [desc, setDesc] = useState('');
  const saving = createMut.isPending;

  // `?new=1` (the sidebar's "+") opens the dialog; drop the flag so it works again.
  useEffect(() => {
    if (!openCreate) return;
    setCreating(true);
    router.replace(`/w/${slug}/projects`);
  }, [openCreate, router, slug]);

  function create(e: React.FormEvent) {
    e.preventDefault();
    createMut.mutate(
      { name, description: desc || undefined, icon: icon.trim() || undefined },
      {
        onSuccess: (p) => {
          setCreating(false); setName(''); setIcon(''); setDesc('');
          toast({ msg: 'Project created.' });
          router.push(`/w/${slug}/projects/${p.id}`);
        },
        onError: (err) => {
          toast({ msg: err instanceof Error ? err.message : 'Could not create project.', err: true });
        },
      },
    );
  }

  return (
    <div className="page">
      <div className="page-head" style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h1>Projects</h1>
          <p>Every project gets its own board. Click one to plan and track work.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Icon name="i-plus" /> New project</button>
      </div>

      {error && (
        <div className="center-state" role="alert">
          <Icon name="i-warn" className="ic" /><h2>Couldn’t load projects</h2><p>{error}</p>
          <button className="btn btn-primary" onClick={() => projectsQuery.refetch()}>Try again</button>
        </div>
      )}

      {!error && (
        <div className="proj-grid">
          {!projects && <div className="loading"><span className="spinner" /> Loading…</div>}
          {projects?.map((p) => (
            <button key={p.id} className="proj-card" onMouseEnter={() => prefetchProject(p.id)} onClick={() => router.push(`/w/${slug}/projects/${p.id}`)}>
              <div className="top">
                <span className="proj-ic">{p.icon ?? <Icon name="i-layers" />}</span>
                <span className="nm">{p.name}</span>
              </div>
              <div className="desc">{p.description || 'No description yet.'}</div>
              <div className="foot">
                <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{p.status.toLowerCase()}</span>
                <span className="muted" style={{ fontSize: 12 }}>{p._count?.tasks ?? 0} tasks</span>
              </div>
            </button>
          ))}
          {projects && (
            <button className="proj-card new" onClick={() => setCreating(true)}><Icon name="i-plus" /> New project</button>
          )}
        </div>
      )}

      {creating && (
        <Modal onClose={() => setCreating(false)} labelledBy="cp-title">
          <form onSubmit={create}>
            <h3 id="cp-title">Create project</h3>
            <div style={{ display: 'flex', gap: 'var(--s-2)', alignItems: 'flex-end' }}>
              <div className="field" style={{ maxWidth: 90 }}>
                <label htmlFor="p-icon">Icon</label>
                <input id="p-icon" className="input" value={icon} maxLength={2} placeholder="🗂️" onChange={(e) => setIcon(e.target.value)} />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="p-name">Name</label>
                <input id="p-name" className="input" required autoFocus value={name} placeholder="Website redesign" onChange={(e) => setName(e.target.value)} />
              </div>
            </div>
            <div className="field" style={{ marginTop: 'var(--s-2)' }}>
              <label htmlFor="p-desc">Description <span className="muted">(optional)</span></label>
              <textarea id="p-desc" className="input" style={{ minHeight: 70, padding: '10px 12px', fontFamily: 'inherit' }} value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <div className="card-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving || !name.trim()}>
                {saving ? <><span className="spinner" /> Creating…</> : 'Create project'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
