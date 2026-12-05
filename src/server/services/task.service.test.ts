import { decodePositionCursor, encodePositionCursor } from '../utils/pagination';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { activityRepo, notificationRepo, projectRepo, resetFakes, setMember, taskRepo } from '../test/fakes';
import { taskService } from './task.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/task.repository', async () => (await import('../test/fakes')).taskRepoModule);
vi.mock('../repositories/project.repository', async () => (await import('../test/fakes')).projectRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);
vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const WS = 'ws_1';
const project = { id: 'proj_1', workspaceId: WS, name: 'Launch' };
const task = (over: Record<string, unknown> = {}) => ({
  id: 'task_1', title: 'Write tests', status: 'TODO', assigneeId: null, reporterId: 'alice',
  project: { workspaceId: WS, deletedAt: null }, ...over,
});

const alice = { userId: 'alice' }; // MEMBER, reporter of task_1
const bob = { userId: 'bob' };     // MEMBER
const admin = { userId: 'admin' }; // ADMIN
const guest = { userId: 'guest' }; // GUEST
const stranger = { userId: 'stranger' }; // not in the workspace

beforeEach(() => {
  resetFakes();
  setMember(WS, 'alice', 'MEMBER');
  setMember(WS, 'bob', 'MEMBER');
  setMember(WS, 'admin', 'ADMIN');
  setMember(WS, 'guest', 'GUEST');
  projectRepo.findLiveById.mockResolvedValue(project);
  taskRepo.findLiveById.mockResolvedValue(task());
  taskRepo.maxPosition.mockResolvedValue(0);
  taskRepo.create.mockImplementation(async (data: Record<string, unknown>) => ({ id: 'task_new', ...data }));
  taskRepo.update.mockImplementation(async (_id: string, data: Record<string, unknown>) => ({ ...task(), ...data }));
});

describe('taskService.create', () => {
  const dto = { title: 'New task', status: 'TODO' as const, priority: 'NONE' as const };

  it('creates the task at the end of its column, reported by the actor', async () => {
    taskRepo.maxPosition.mockResolvedValue(3072);
    const created = await taskService.create(alice, 'proj_1', dto);
    expect(taskRepo.maxPosition).toHaveBeenCalledWith('proj_1', 'TODO');
    expect(created).toMatchObject({ projectId: 'proj_1', reporterId: 'alice', position: 3072 + 1024 });
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'task.created', workspaceId: WS }));
  });

  it('forbids guests (403)', async () => {
    await expect(taskService.create(guest, 'proj_1', dto)).rejects.toMatchObject({ status: 403 });
    expect(taskRepo.create).not.toHaveBeenCalled();
  });

  it('hides projects from non-members behind a 404', async () => {
    await expect(taskService.create(stranger, 'proj_1', dto)).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });

  it('rejects an assignee from outside the workspace', async () => {
    await expect(taskService.create(alice, 'proj_1', { ...dto, assigneeId: 'stranger' }))
      .rejects.toMatchObject({ message: 'Assignee not found.' });
  });

  it('notifies the assignee — but not when you assign yourself', async () => {
    await taskService.create(alice, 'proj_1', { ...dto, assigneeId: 'bob' });
    expect(notificationRepo.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'bob', type: 'TASK_ASSIGNED' }));

    notificationRepo.create.mockClear();
    await taskService.create(alice, 'proj_1', { ...dto, assigneeId: 'alice' });
    expect(notificationRepo.create).not.toHaveBeenCalled();
  });
});

describe('taskService.update', () => {
  it('logs a status change when a card moves to another column', async () => {
    await taskService.update(bob, 'task_1', { status: 'DONE', position: 2048 });
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({
      action: 'task.status_changed', metadata: { from: 'TODO', to: 'DONE' },
    }));
  });

  it('logs a plain move when only the position changes', async () => {
    await taskService.update(bob, 'task_1', { position: 512 });
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'task.moved' }));
  });

  it('logs an edit when neither status nor position changes', async () => {
    await taskService.update(bob, 'task_1', { title: 'Renamed' });
    expect(activityRepo.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'task.updated' }));
  });

  it('only notifies on a NEW assignee', async () => {
    taskRepo.findLiveById.mockResolvedValue(task({ assigneeId: 'bob' }));
    await taskService.update(alice, 'task_1', { assigneeId: 'bob' });
    expect(notificationRepo.create).not.toHaveBeenCalled();
    await taskService.update(alice, 'task_1', { assigneeId: 'admin' });
    expect(notificationRepo.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'admin' }));
  });

  it('treats a task in a deleted project as not found', async () => {
    taskRepo.findLiveById.mockResolvedValue(task({ project: { workspaceId: WS, deletedAt: new Date() } }));
    await expect(taskService.update(admin, 'task_1', { title: 'x' })).rejects.toMatchObject({ status: 404 });
  });

  it('forbids guests from editing', async () => {
    await expect(taskService.update(guest, 'task_1', { title: 'x' })).rejects.toMatchObject({ status: 403 });
  });
});

describe('taskService.softDelete — "members delete only their own tasks"', () => {
  it('lets a MEMBER delete a task they reported', async () => {
    await taskService.softDelete(alice, 'task_1');
    expect(taskRepo.softDelete).toHaveBeenCalledWith('task_1');
  });

  it("stops a MEMBER deleting someone else's task", async () => {
    await expect(taskService.softDelete(bob, 'task_1')).rejects.toMatchObject({
      status: 403, message: 'You can only delete tasks you created.',
    });
    expect(taskRepo.softDelete).not.toHaveBeenCalled();
  });

  it('lets an ADMIN delete any task', async () => {
    await taskService.softDelete(admin, 'task_1');
    expect(taskRepo.softDelete).toHaveBeenCalledWith('task_1');
  });

  it('forbids guests entirely', async () => {
    await expect(taskService.softDelete(guest, 'task_1')).rejects.toMatchObject({ status: 403 });
  });
});

describe('taskService.list', () => {
  const rows = [1024, 2048, 3072].map((position, i) => ({ id: `t${i}`, position }));

  it('returns a (position, id) cursor when there are more rows than the limit', async () => {
    taskRepo.listByProject.mockResolvedValue(rows);
    const res = await taskService.list(alice, 'proj_1', { limit: 2 });
    expect(res.items).toHaveLength(2);
    expect(decodePositionCursor(res.nextCursor)).toEqual({ position: '2048', id: 't1' });
  });

  it('turns an incoming cursor into a where-clause that keeps tied positions', async () => {
    taskRepo.listByProject.mockResolvedValue([]);
    await taskService.list(alice, 'proj_1', { limit: 2, cursor: encodePositionCursor({ position: 1024, id: 't0' }) });
    expect(taskRepo.listByProject).toHaveBeenCalledWith('proj_1', expect.objectContaining({
      where: { OR: [{ position: { gt: '1024' } }, { position: '1024', id: { gt: 't0' } }] },
    }));
  });

  it('returns no cursor on the last page', async () => {
    taskRepo.listByProject.mockResolvedValue(rows);
    expect((await taskService.list(alice, 'proj_1', { limit: 3 })).nextCursor).toBeNull();
  });
});
