import { prisma } from '../db/client';
import { PUBLIC_USER } from '../db/helpers';
import type { EntityType, Prisma } from '@prisma/client';

export const activityRepo = {
  /** Fire-and-forget style append; failures are logged, never break the main flow. */
  log: async (entry: {
    workspaceId: string; userId: string; entityType: EntityType; entityId: string;
    action: string; metadata?: Prisma.InputJsonValue;
  }) => {
    try {
      await prisma.activityLog.create({ data: entry });
    } catch (e) {
      console.error('[activity] failed to record', entry.action, e);
    }
  },

  listByWorkspace: (workspaceId: string, opts: { where?: object; limit: number }) =>
    prisma.activityLog.findMany({
      where: { workspaceId, ...(opts.where ?? {}) },
      include: { user: { select: PUBLIC_USER } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: opts.limit + 1,
    }),

  /** Tasks of this workspace that can still be opened (neither they nor their project are deleted). */
  liveTasks: (workspaceId: string, ids: string[]) =>
    prisma.task.findMany({
      where: { id: { in: ids }, deletedAt: null, project: { workspaceId, deletedAt: null } },
      select: { id: true, title: true, projectId: true },
    }),

  /** Display names for the people member events are about (they may have left since). */
  userNames: (ids: string[]) =>
    prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),

  liveProjects: (workspaceId: string, ids: string[]) =>
    prisma.project.findMany({
      where: { id: { in: ids }, workspaceId, deletedAt: null },
      select: { id: true, name: true },
    }),
};
