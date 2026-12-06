import { activityRepo } from '../repositories/activity.repository';
import { workspaceService } from './workspace.service';
import { decodeCursor, afterCursor, page } from '../utils/pagination';
import type { ActivityTarget } from '../../shared/activity';
import type { Actor } from '../types/context';
import type { ListQuery } from '../validators/common';

type Row = { entityType: string; entityId: string };

/**
 * Add a `target` (current name + link) to each row that is about a task or project which
 * still exists. Two batched queries per page, rather than one lookup per row.
 */
async function withTargets<T extends Row>(workspace: { id: string; slug: string }, rows: T[]) {
  // Comment rows are logged against the task they were written on.
  const isTask = (r: Row) => r.entityType === 'TASK' || r.entityType === 'COMMENT';
  const idsOf = (match: (r: Row) => boolean) => [...new Set(rows.filter(match).map((r) => r.entityId))];
  const taskIds = idsOf(isTask);
  const projectIds = idsOf((r) => r.entityType === 'PROJECT');
  const personIds = idsOf((r) => r.entityType === 'MEMBER');
  const [tasks, projects, people] = await Promise.all([
    taskIds.length ? activityRepo.liveTasks(workspace.id, taskIds) : [],
    projectIds.length ? activityRepo.liveProjects(workspace.id, projectIds) : [],
    personIds.length ? activityRepo.userNames(personIds) : [],
  ]);
  const names = new Map(people.map((u) => [u.id, u.name]));

  const base = `/w/${workspace.slug}/projects`;
  const taskTargets = new Map<string, ActivityTarget>(
    tasks.map((t) => [t.id, { label: t.title, href: `${base}/${t.projectId}?task=${encodeURIComponent(t.id)}` }]),
  );
  const projectTargets = new Map<string, ActivityTarget>(
    projects.map((p) => [p.id, { label: p.name, href: `${base}/${p.id}` }]),
  );
  return rows.map((r) => ({
    ...r,
    /** Who a member event is about (added / removed / role changed). */
    person: r.entityType === 'MEMBER' ? names.get(r.entityId) ?? null : null,
    target: (isTask(r) ? taskTargets.get(r.entityId) : r.entityType === 'PROJECT' ? projectTargets.get(r.entityId) : undefined) ?? null,
  }));
}

export const activityService = {
  async list(actor: Actor, slug: string, q: ListQuery) {
    const { workspace } = await workspaceService.resolveMember(actor, slug);
    const rows = await activityRepo.listByWorkspace(workspace.id, { where: afterCursor(decodeCursor(q.cursor)), limit: q.limit });
    const { items, nextCursor } = page(rows, q.limit);
    return { items: await withTargets(workspace, items), nextCursor };
  },
};
