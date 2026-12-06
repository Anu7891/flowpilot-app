import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activityRepo, notificationRepo, resetFakes, setMember, settingsRepo, workspaceRepo } from '../test/fakes';
import { encodeCursor } from '../utils/pagination';
import { activityService } from './activity.service';
import { notificationService } from './notification.service';
import { settingsService } from './settings.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);
vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const admin = { userId: 'admin' };
const member = { userId: 'member' };
const outsider = { userId: 'outsider' };
const row = (id: string) => ({ id, createdAt: new Date('2026-01-01T00:00:00Z') });

beforeEach(() => {
  resetFakes();
  setMember('ws', 'admin', 'ADMIN');
  setMember('ws', 'member', 'MEMBER');
  workspaceRepo.findLiveBySlug.mockResolvedValue({ id: 'ws', slug: 'acme', name: 'Acme', archivedAt: null });
});

describe('settingsService', () => {
  it('lets any member read, but hides the workspace from outsiders', async () => {
    settingsRepo.getOrCreate.mockResolvedValue({ timezone: 'UTC' });
    await expect(settingsService.get(member, 'acme')).resolves.toEqual({ timezone: 'UTC' });
    await expect(settingsService.get(outsider, 'acme')).rejects.toMatchObject({ status: 404 });
  });

  it('only lets admins and owners change settings', async () => {
    await expect(settingsService.update(member, 'acme', { timezone: 'UTC' })).rejects.toMatchObject({ status: 403 });
    expect(settingsRepo.update).not.toHaveBeenCalled();
    await settingsService.update(admin, 'acme', { timezone: 'UTC' });
    expect(settingsRepo.update).toHaveBeenCalledWith('ws', { timezone: 'UTC' });
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'workspace.settings_updated' }));
  });
});

describe('notificationService', () => {
  it("lists only the actor's notifications, with a cursor when there are more", async () => {
    notificationRepo.listForUser.mockResolvedValue([row('b'), row('a')]);
    notificationRepo.unreadCount.mockResolvedValue(2);
    const res = await notificationService.list(member, { limit: 1 });
    expect(notificationRepo.listForUser).toHaveBeenCalledWith('member', expect.objectContaining({ limit: 1 }));
    expect(res).toEqual({ items: [{ ...row('b'), href: null }], nextCursor: encodeCursor(row('b')), unreadCount: 2 });
  });

  it('links task notifications only to tasks the actor can still open', async () => {
    notificationRepo.listForUser.mockResolvedValue([
      { ...row('b'), type: 'TASK_ASSIGNED', metadata: { taskId: 't1' } },
      { ...row('a'), type: 'COMMENT_ADDED', metadata: { taskId: 'gone' } },
    ]);
    notificationRepo.openableTasks.mockResolvedValue([{ id: 't1', projectId: 'p1', project: { workspace: { slug: 'acme' } } }]);
    const res = await notificationService.list(member, { limit: 20 });
    expect(notificationRepo.openableTasks).toHaveBeenCalledWith('member', ['t1', 'gone']);
    expect(res.items.map((n) => n.href)).toEqual(['/w/acme/projects/p1?task=t1', null]);
  });

  it('marks either the given ids or everything, always scoped to the actor', async () => {
    notificationRepo.markRead.mockResolvedValue({ count: 1 });
    notificationRepo.markAllRead.mockResolvedValue({ count: 5 });
    await expect(notificationService.markRead(member, { ids: ['n1'] })).resolves.toEqual({ updated: 1 });
    expect(notificationRepo.markRead).toHaveBeenCalledWith('member', ['n1']);
    await expect(notificationService.markRead(member, { all: true })).resolves.toEqual({ updated: 5 });
    expect(notificationRepo.markAllRead).toHaveBeenCalledWith('member');
  });
});

describe('activityService', () => {
  it('pages the activity of a workspace for members only', async () => {
    activityRepo.listByWorkspace.mockResolvedValue([row('a')]);
    await expect(activityService.list(member, 'acme', { limit: 20 })).resolves.toEqual({ items: [{ ...row('a'), target: null, person: null }], nextCursor: null });
    await expect(activityService.list(outsider, 'acme', { limit: 20 })).rejects.toMatchObject({ status: 404 });
  });
});
