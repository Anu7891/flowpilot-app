/**
 * In-memory fakes for the repository layer, used by service tests.
 *
 * Services talk to the database only through `src/server/repositories/*` (plus the
 * Prisma membership lookup in `permissions/guard`). A test file swaps those modules
 * for the fakes below with `vi.mock(...)`, so the REAL service + permission logic runs
 * without a database:
 *
 *   vi.mock('../repositories/task.repository', async () => (await import('../test/fakes')).taskRepoModule);
 *
 * Membership is the one piece of state that is modelled for real (a Map), because
 * almost every service rule starts with "is this user a member, and with what role?".
 */
import { vi } from 'vitest';
import type { WorkspaceRole } from '@prisma/client';

const members = new Map<string, WorkspaceRole>();
const key = (workspaceId: string, userId: string) => `${workspaceId}:${userId}`;

/** Put `userId` in `workspaceId` with `role` (overwrites an existing role). */
export function setMember(workspaceId: string, userId: string, role: WorkspaceRole) {
  members.set(key(workspaceId, userId), role);
}

const deletedWorkspaces = new Set<string>();
/** Soft-delete a workspace as far as the membership guard is concerned. */
export const markWorkspaceDeleted = (workspaceId: string) => void deletedWorkspaces.add(workspaceId);

const findMembership = (workspaceId: string, userId: string) => {
  const role = members.get(key(workspaceId, userId));
  return role ? { id: `m_${workspaceId}_${userId}`, role, userId } : null;
};

type MembershipWhere = { where: { workspaceId_userId: { workspaceId: string; userId: string } } };

export const prismaMock = {
  workspaceMember: {
    findUnique: vi.fn(),
  },
};

export const taskRepo = {
  findLiveById: vi.fn(),
  listByProject: vi.fn(),
  maxPosition: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  softDelete: vi.fn(),
};

export const projectRepo = {
  findLiveById: vi.fn(),
  listByWorkspace: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  softDelete: vi.fn(),
};

export const workspaceRepo = {
  findLiveBySlug: vi.fn(),
  findManyForUser: vi.fn(),
  slugTaken: vi.fn(),
  createWithOwner: vi.fn(),
  update: vi.fn(),
  softDelete: vi.fn(),
};

export const memberRepo = {
  listByWorkspace: vi.fn(),
  find: vi.fn(),
  add: vi.fn(),
  updateRole: vi.fn(),
  remove: vi.fn(),
};

export const userRepo = {
  findByEmail: vi.fn(),
  findSessionById: vi.fn(),
  create: vi.fn(),
  touchActivity: vi.fn(),
};

export const commentRepo = {
  listByTask: vi.fn(),
  findLiveById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  softDelete: vi.fn(),
};

export const invitationRepo = {
  listByWorkspace: vi.fn(),
  findPending: vi.fn(),
  findById: vi.fn(),
  findByToken: vi.fn(),
  create: vi.fn(),
  setStatus: vi.fn(),
  refresh: vi.fn(),
};

export const searchRepo = { projects: vi.fn(), tasks: vi.fn() };
export const activityRepo = { log: vi.fn(), listByWorkspace: vi.fn(), liveTasks: vi.fn(), liveProjects: vi.fn(), userNames: vi.fn() };
export const notificationRepo = {
  openableTasks: vi.fn(),
  listForUser: vi.fn(), unreadCount: vi.fn(), markRead: vi.fn(), markAllRead: vi.fn(),
  create: vi.fn(), createMany: vi.fn(),
};
export const settingsRepo = { find: vi.fn(), getOrCreate: vi.fn(), update: vi.fn() };

/** Wipe all state and recorded calls, then reinstall the default behaviours. Call in `beforeEach`. */
export function resetFakes() {
  members.clear();
  deletedWorkspaces.clear();
  vi.resetAllMocks();
  prismaMock.workspaceMember.findUnique.mockImplementation(async ({ where }: MembershipWhere) => {
    const m = findMembership(where.workspaceId_userId.workspaceId, where.workspaceId_userId.userId);
    const deletedAt = deletedWorkspaces.has(where.workspaceId_userId.workspaceId) ? new Date() : null;
    return m ? { role: m.role, workspace: { deletedAt } } : null;
  });
  memberRepo.find.mockImplementation(async (workspaceId: string, userId: string) => findMembership(workspaceId, userId));
  activityRepo.log.mockResolvedValue(undefined);
  activityRepo.liveTasks.mockResolvedValue([]);
  activityRepo.liveProjects.mockResolvedValue([]);
  activityRepo.userNames.mockResolvedValue([]);
  notificationRepo.create.mockResolvedValue(undefined);
  notificationRepo.createMany.mockResolvedValue(undefined);
  invitationRepo.setStatus.mockResolvedValue(undefined);
}

// Module shapes for vi.mock factories (each mirrors the real module's export name).
export const dbClientModule = { prisma: prismaMock };
export const sessionModule = { getSessionUserId: vi.fn() };
export const taskRepoModule = { taskRepo };
export const projectRepoModule = { projectRepo };
export const workspaceRepoModule = { workspaceRepo };
export const memberRepoModule = { memberRepo };
export const searchRepoModule = { searchRepo };
export const settingsRepoModule = { settingsRepo };
export const commentRepoModule = { commentRepo };
export const invitationRepoModule = { invitationRepo };
export const userRepoModule = { userRepo };
export const activityRepoModule = { activityRepo };
export const notificationRepoModule = { notificationRepo };
