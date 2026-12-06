import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);

import { activityRepo, resetFakes, setMember, workspaceRepo } from '../test/fakes';
import { activityService } from './activity.service';

const actor = { userId: 'u1' } as never;
const row = (id: string, entityType: string, entityId: string) => ({
  id, entityType, entityId, action: 'x', metadata: {}, createdAt: new Date('2026-01-01'),
});

describe('activityService.list', () => {
  beforeEach(() => {
    resetFakes();
    workspaceRepo.findLiveBySlug.mockResolvedValue({ id: 'w1', slug: 'acme', deletedAt: null });
    setMember('w1', 'u1', 'GUEST');
    activityRepo.liveTasks.mockResolvedValue([{ id: 't1', title: 'Ship it', projectId: 'p1' }]);
    activityRepo.liveProjects.mockResolvedValue([{ id: 'p1', name: 'Launch' }]);
  });

  it('links tasks, comments and projects that still exist', async () => {
    activityRepo.listByWorkspace.mockResolvedValue([
      row('a', 'TASK', 't1'), row('b', 'COMMENT', 't1'), row('c', 'PROJECT', 'p1'),
      row('d', 'TASK', 'gone'), row('e', 'MEMBER', 'u2'),
    ]);
    const { items } = await activityService.list(actor, 'acme', { limit: 10 });
    const task = { label: 'Ship it', href: '/w/acme/projects/p1?task=t1' };
    expect(items.map((i) => i.target)).toEqual([task, task, { label: 'Launch', href: '/w/acme/projects/p1' }, null, null]);
    expect(activityRepo.liveTasks).toHaveBeenCalledWith('w1', ['t1', 'gone']);
    expect(activityRepo.liveProjects).toHaveBeenCalledWith('w1', ['p1']);
  });

  it('names the person member events are about, in one batched lookup', async () => {
    activityRepo.userNames.mockResolvedValue([{ id: 'u2', name: 'Priya' }]);
    activityRepo.listByWorkspace.mockResolvedValue([row('a', 'MEMBER', 'u2'), row('b', 'MEMBER', 'u2'), row('c', 'MEMBER', 'ghost'), row('d', 'TASK', 't1')]);
    const { items } = await activityService.list(actor, 'acme', { limit: 10 });
    expect(items.map((i) => i.person)).toEqual(['Priya', 'Priya', null, null]);
    expect(activityRepo.userNames).toHaveBeenCalledTimes(1);
    expect(activityRepo.userNames).toHaveBeenCalledWith(['u2', 'ghost']);
  });

  it('hides the workspace from non-members', async () => {
    await expect(activityService.list({ userId: 'stranger' } as never, 'acme', { limit: 10 })).rejects.toMatchObject({ status: 404 });
    expect(activityRepo.listByWorkspace).not.toHaveBeenCalled();
  });
});
