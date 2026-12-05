import { notificationRepo } from '../repositories/notification.repository';
import { decodeCursor, afterCursor, page } from '../utils/pagination';
import { notificationHref, type TaskTarget } from '../../shared/notificationLinks';
import type { Actor } from '../types/context';
import type { MarkReadDto } from '../validators/notification.schema';

const taskIdOf = (metadata: unknown) => {
  const id = (metadata as { taskId?: unknown } | null)?.taskId;
  return typeof id === 'string' ? id : null;
};

/** Add an `href` to each notification, resolved against what the user can access right now. */
async function withLinks<T extends { type: string; metadata: unknown }>(userId: string, rows: T[]) {
  const ids = [...new Set(rows.map((r) => taskIdOf(r.metadata)).filter((id): id is string => !!id))];
  const found = ids.length ? await notificationRepo.openableTasks(userId, ids) : [];
  const targets = new Map<string, TaskTarget>(found.map((t) => [t.id, { slug: t.project.workspace.slug, projectId: t.projectId }]));
  return rows.map((r) => ({ ...r, href: notificationHref(r, targets) }));
}

export const notificationService = {
  async list(actor: Actor, q: { unreadOnly?: boolean; cursor?: string; limit: number }) {
    const rows = await notificationRepo.listForUser(actor.userId, {
      unreadOnly: q.unreadOnly, where: afterCursor(decodeCursor(q.cursor)), limit: q.limit,
    });
    const { items, nextCursor } = page(rows, q.limit);
    const unreadCount = await notificationRepo.unreadCount(actor.userId);
    return { items: await withLinks(actor.userId, items), nextCursor, unreadCount };
  },

  async markRead(actor: Actor, dto: MarkReadDto) {
    const result = 'all' in dto
      ? await notificationRepo.markAllRead(actor.userId)
      : await notificationRepo.markRead(actor.userId, dto.ids); // scoped to own rows by design
    return { updated: result.count };
  },
};
