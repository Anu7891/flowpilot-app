import { beforeEach, describe, expect, it, vi } from 'vitest';
import { markWorkspaceDeleted, projectRepo, resetFakes, setMember } from '../test/fakes';
import { projectService } from './project.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/project.repository', async () => (await import('../test/fakes')).projectRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);
vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const member = { userId: 'mem' };
const guest = { userId: 'gus' };

beforeEach(() => {
  resetFakes();
  setMember('ws', 'mem', 'MEMBER');
  setMember('ws', 'gus', 'GUEST');
  projectRepo.findLiveById.mockResolvedValue({ id: 'proj_1', workspaceId: 'ws', name: 'P' });
});

describe('projectService access', () => {
  it('lets a guest read but not edit', async () => {
    await expect(projectService.get(guest, 'proj_1')).resolves.toMatchObject({ id: 'proj_1' });
    await expect(projectService.update(guest, 'proj_1', { name: 'x' })).rejects.toMatchObject({ status: 403 });
  });

  it('does not let a plain member delete', async () => {
    await expect(projectService.softDelete(member, 'proj_1')).rejects.toMatchObject({ status: 403 });
    expect(projectRepo.softDelete).not.toHaveBeenCalled();
  });

  it('hides projects of other tenants as 404', async () => {
    await expect(projectService.get({ userId: 'eve' }, 'proj_1')).rejects.toMatchObject({ status: 404 });
  });

  it('hides projects of a deleted workspace, even when addressed by id', async () => {
    markWorkspaceDeleted('ws');
    await expect(projectService.get(member, 'proj_1')).rejects.toMatchObject({ status: 404 });
  });
});
