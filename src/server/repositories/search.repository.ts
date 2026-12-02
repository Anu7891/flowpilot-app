import { prisma } from '../db/client';
import { notDeleted } from '../db/helpers';

/** Case-insensitive "contains" search. Always scoped to ONE workspace and skips soft-deleted rows. */
export const searchRepo = {
  projects: (workspaceId: string, q: string, limit: number) =>
    prisma.project.findMany({
      where: {
        workspaceId, ...notDeleted,
        OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }],
      },
      select: { id: true, name: true, icon: true, status: true, archived: true },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    }),

  tasks: (workspaceId: string, q: string, limit: number) =>
    prisma.task.findMany({
      where: {
        ...notDeleted,
        project: { workspaceId, ...notDeleted },
        OR: [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }],
      },
      select: {
        id: true, title: true, status: true, priority: true, projectId: true,
        project: { select: { name: true, icon: true } },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    }),
};
