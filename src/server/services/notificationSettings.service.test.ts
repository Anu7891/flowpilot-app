import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activityRepo, notificationRepo, resetFakes, setMember, settingsRepo, workspaceRepo } from '../test/fakes';
import { notificationService } from './notification.service';
import { settingsService } from './settings.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);

const me = { userId: 'u1' };

describe('notificationService', () => {
  beforeEach(() => {
    resetFakes();
    notificationRepo.unreadCount.mockResolvedValue(3);
    notificationRepo.openableTasks.mockResolvedValue([]);
  });

  it('lists the caller\'s own notifications, with the unread count', async () => {
    notificationRepo.listForUser.mockResolvedValue([{ id: 'n1', type: 'X', metadata: null, createdAt: new Date() }]);
    const out = await notificationService.list(me, { limit: 10 });
    expect(notificationRepo.listForUser).toHaveBeenCalledWith('u1', expect.objectContaining({ limit: 10 }));
    expect(out.unreadCount).toBe(3);
    expect(out.items).toHaveLength(1);
    expect(out.nextCursor).toBeNull();
  });

  it('links task notifications only when the task is still openable, else href is null', async () => {
    notificationRepo.listForUser.mockResolvedValue([
      { id: 'n1', type: 'TASK_ASSIGNED', metadata: { taskId: 't1' }, createdAt: new Date() },
      { id: 'n2', type: 'TASK_ASSIGNED', metadata: { taskId: 'gone' }, createdAt: new Date() },
    ]);
    notificationRepo.openableTasks.mockResolvedValue([{ id: 't1', projectId: 'p1', project: { workspace: { slug: 'acme' } } }]);
    const out = await notificationService.list(me, { limit: 10 });
    expect(notificationRepo.openableTasks).toHaveBeenCalledWith('u1', ['t1', 'gone']);
    expect(out.items[0].href).toBe('/w/acme/projects/p1?task=t1');
    expect(out.items[1].href).toBeNull();
  });

  it('skips the task lookup when no notification references a task', async () => {
    notificationRepo.listForUser.mockResolvedValue([{ id: 'n1', type: 'X', metadata: {}, createdAt: new Date() }]);
    await notificationService.list(me, { limit: 10 });
    expect(notificationRepo.openableTasks).not.toHaveBeenCalled();
  });

  it('marks read: specific ids vs all, always scoped to the caller', async () => {
    notificationRepo.markRead.mockResolvedValue({ count: 2 });
    notificationRepo.markAllRead.mockResolvedValue({ count: 7 });
    expect(await notificationService.markRead(me, { ids: ['a', 'b'] })).toEqual({ updated: 2 });
    expect(notificationRepo.markRead).toHaveBeenCalledWith('u1', ['a', 'b']);
    expect(await notificationService.markRead(me, { all: true } as never)).toEqual({ updated: 7 });
    expect(notificationRepo.markAllRead).toHaveBeenCalledWith('u1');
  });
});

describe('settingsService', () => {
  beforeEach(() => {
    resetFakes();
    workspaceRepo.findLiveBySlug.mockResolvedValue({ id: 'ws_1', slug: 'acme' });
    setMember('ws_1', 'owner', 'OWNER');
    setMember('ws_1', 'admin', 'ADMIN');
    setMember('ws_1', 'member', 'MEMBER');
    setMember('ws_1', 'guest', 'GUEST');
    settingsRepo.getOrCreate.mockResolvedValue({ timezone: 'UTC' });
    settingsRepo.update.mockResolvedValue({ timezone: 'Asia/Kolkata' });
  });

  it.each(['owner', 'admin', 'member', 'guest'])('lets %s read settings', async (userId) => {
    await expect(settingsService.get({ userId }, 'acme')).resolves.toEqual({ timezone: 'UTC' });
    expect(settingsRepo.getOrCreate).toHaveBeenCalledWith('ws_1');
  });

  it('404s for non-members', async () => {
    await expect(settingsService.get({ userId: 'stranger' }, 'acme')).rejects.toMatchObject({ status: 404 });
  });

  it.each(['owner', 'admin'])('lets %s update settings and logs an activity row', async (userId) => {
    const dto = { timezone: 'Asia/Kolkata' } as never;
    await expect(settingsService.update({ userId }, 'acme', dto)).resolves.toEqual({ timezone: 'Asia/Kolkata' });
    expect(settingsRepo.update).toHaveBeenCalledWith('ws_1', dto);
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'workspace.settings_updated', userId }));
  });

  it.each(['member', 'guest'])('forbids %s from updating settings', async (userId) => {
    await expect(settingsService.update({ userId }, 'acme', {} as never)).rejects.toMatchObject({ status: 403 });
    expect(settingsRepo.update).not.toHaveBeenCalled();
  });
});
