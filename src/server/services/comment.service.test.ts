import { beforeEach, describe, expect, it, vi } from 'vitest';
import { commentRepo, markWorkspaceDeleted, notificationRepo, resetFakes, setMember, taskRepo } from '../test/fakes';
import { commentService } from './comment.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/comment.repository', async () => (await import('../test/fakes')).commentRepoModule);
vi.mock('../repositories/task.repository', async () => (await import('../test/fakes')).taskRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const alice = { userId: 'alice' };
const bob = { userId: 'bob' };
const admin = { userId: 'admin' };
const task = { id: 'task_1', title: 'Ship it', reporterId: 'bob', assigneeId: 'carol', project: { workspaceId: 'ws', deletedAt: null } };
const comment = { id: 'c_1', userId: 'alice', task: { id: 'task_1', deletedAt: null, project: { workspaceId: 'ws', deletedAt: null } } };
const notified = () => notificationRepo.create.mock.calls.map(([n]) => n.userId);

beforeEach(() => {
  resetFakes();
  setMember('ws', 'alice', 'MEMBER');
  setMember('ws', 'bob', 'MEMBER');
  setMember('ws', 'carol', 'GUEST');
  setMember('ws', 'admin', 'ADMIN');
  taskRepo.findLiveById.mockResolvedValue(task);
  commentRepo.findLiveById.mockResolvedValue(comment);
  commentRepo.create.mockResolvedValue({ id: 'c_2' });
});

describe('commentService.create', () => {
  it('notifies reporter and assignee', async () => {
    await commentService.create(alice, 'task_1', { message: 'hi' });
    expect(notified()).toEqual(['bob', 'carol']);
  });

  it('never notifies the commenter', async () => {
    await commentService.create(bob, 'task_1', { message: 'hi' });
    expect(notified()).toEqual(['carol']);
  });

  it('skips people who are no longer in the workspace', async () => {
    taskRepo.findLiveById.mockResolvedValue({ ...task, assigneeId: 'gone' });
    await commentService.create(alice, 'task_1', { message: 'hi' });
    expect(notified()).toEqual(['bob']);
  });

  it('404s for outsiders and for a deleted workspace', async () => {
    await expect(commentService.create({ userId: 'eve' }, 'task_1', { message: 'x' })).rejects.toMatchObject({ status: 404 });
    markWorkspaceDeleted('ws');
    await expect(commentService.create(alice, 'task_1', { message: 'x' })).rejects.toMatchObject({ status: 404 });
    expect(commentRepo.create).not.toHaveBeenCalled();
  });
});

describe('commentService edit and delete', () => {
  it('only the author may edit, even over an admin', async () => {
    await expect(commentService.update(admin, 'c_1', { message: 'x' })).rejects.toMatchObject({ status: 403 });
  });

  it('lets an admin moderate but not another member', async () => {
    await expect(commentService.softDelete(bob, 'c_1')).rejects.toMatchObject({ status: 403 });
    await commentService.softDelete(admin, 'c_1');
    expect(commentRepo.softDelete).toHaveBeenCalledWith('c_1');
  });
});
