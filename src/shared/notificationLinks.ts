/** Where clicking a notification should take you. */
export type TaskTarget = { slug: string; projectId: string };

export function notificationHref(
  n: { type: string; metadata: unknown },
  /** Tasks the viewer can still open, keyed by task id. */
  tasks: ReadonlyMap<string, TaskTarget>,
): string | null {
  const meta = (n.metadata && typeof n.metadata === 'object' ? n.metadata : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' && v ? v : null);

  const token = str(meta.token);
  if (n.type === 'WORKSPACE_INVITE' && token) return `/invite/${encodeURIComponent(token)}`;

  const taskId = str(meta.taskId);
  if (taskId) {
    const t = tasks.get(taskId);
    return t ? `/w/${t.slug}/projects/${t.projectId}?task=${encodeURIComponent(taskId)}` : null;
  }

  const slug = str(meta.workspaceSlug);
  return slug && n.type !== 'MEMBER_REMOVED' ? `/w/${slug}` : null;
}
