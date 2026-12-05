import { beforeEach, describe, expect, it, vi } from 'vitest';
import { memberRepo, notificationRepo, resetFakes, setMember, userRepo, workspaceRepo } from '../test/fakes';
import { workspaceService } from './workspace.service';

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

const WS = { id: 'ws_1', slug: 'acme', name: 'Acme', archivedAt: null as Date | null };
const owner = { userId: 'owner' };
const admin = { userId: 'admin' };
const member = { userId: 'member' };

beforeEach(() => {
  resetFakes();
  setMember(WS.id, 'owner', 'OWNER');
  setMember(WS.id, 'admin', 'ADMIN');
  setMember(WS.id, 'member', 'MEMBER');
  workspaceRepo.findLiveBySlug.mockImplementation(async (slug: string) => (slug === WS.slug ? { ...WS } : null));
  workspaceRepo.slugTaken.mockResolvedValue(false);
  workspaceRepo.update.mockImplementation(async (_id: string, data: object) => ({ ...WS, ...data }));
  memberRepo.listByWorkspace.mockResolvedValue([
    { user: { id: 'owner' } }, { user: { id: 'admin' } }, { user: { id: 'member' } },
  ]);
});

describe('workspaceService.create', () => {
  it('refuses a slug that is already taken (409)', async () => {
    workspaceRepo.slugTaken.mockResolvedValue(true);
    await expect(workspaceService.create(owner, { name: 'X', slug: 'acme' })).rejects.toMatchObject({ status: 409 });
    expect(workspaceRepo.createWithOwner).not.toHaveBeenCalled();
  });

  it('makes the creator the owner', async () => {
    await workspaceService.create(owner, { name: 'New', slug: 'new-ws' });
    expect(workspaceRepo.createWithOwner).toHaveBeenCalledWith({ name: 'New', slug: 'new-ws', ownerId: 'owner' });
  });
});

describe('workspaceService.get', () => {
  it("returns the workspace with the caller's role", async () => {
    expect(await workspaceService.get(admin, 'acme')).toMatchObject({ id: 'ws_1', role: 'ADMIN' });
  });

  it('gives non-members a 404, not a 403 (no leaking that it exists)', async () => {
    await expect(workspaceService.get({ userId: 'outsider' }, 'acme')).rejects.toMatchObject({ status: 404 });
  });
});

describe('workspaceService.update', () => {
  it('forbids members from changing settings', async () => {
    await expect(workspaceService.update(member, 'acme', { name: 'Hacked' })).rejects.toMatchObject({ status: 403 });
  });

  it('turns archived:true into an archivedAt timestamp and notifies everyone else', async () => {
    await workspaceService.update(admin, 'acme', { archived: true });
    expect(workspaceRepo.update).toHaveBeenCalledWith('ws_1', { archivedAt: expect.any(Date) });
    await vi.waitFor(() => expect(notificationRepo.createMany).toHaveBeenCalled());
    const notified = notificationRepo.createMany.mock.calls[0][0].map((n: { userId: string }) => n.userId);
    expect(notified).toEqual(['owner', 'member']); // not the admin who did it
  });

  it('turns archived:false into archivedAt:null', async () => {
    await workspaceService.update(owner, 'acme', { archived: false });
    expect(workspaceRepo.update).toHaveBeenCalledWith('ws_1', { archivedAt: null });
  });

  it('only checks slug availability when the slug actually changes', async () => {
    await workspaceService.update(owner, 'acme', { slug: 'acme' });
    expect(workspaceRepo.slugTaken).not.toHaveBeenCalled();
    workspaceRepo.slugTaken.mockResolvedValue(true);
    await expect(workspaceService.update(owner, 'acme', { slug: 'other' })).rejects.toMatchObject({ status: 409 });
  });
});

describe('workspaceService.softDelete', () => {
  it('is owner-only', async () => {
    await expect(workspaceService.softDelete(admin, 'acme')).rejects.toMatchObject({ status: 403 });
    await workspaceService.softDelete(owner, 'acme');
    expect(workspaceRepo.softDelete).toHaveBeenCalledWith('ws_1');
  });
});

describe('workspaceService members', () => {
  it('adds an existing user and notifies them', async () => {
    userRepo.findByEmail.mockResolvedValue({ id: 'newbie' });
    await workspaceService.inviteMember(admin, 'acme', { email: 'new@x.io', role: 'MEMBER' });
    expect(memberRepo.add).toHaveBeenCalledWith({ workspaceId: 'ws_1', userId: 'newbie', role: 'MEMBER', invitedBy: 'admin' });
    expect(notificationRepo.create).toHaveBeenCalledWith(expect.objectContaining({ userId: 'newbie', type: 'MEMBER_JOINED' }));
  });

  it('rejects inviting someone who is already a member', async () => {
    userRepo.findByEmail.mockResolvedValue({ id: 'member' });
    await expect(workspaceService.inviteMember(admin, 'acme', { email: 'm@x.io', role: 'MEMBER' }))
      .rejects.toMatchObject({ status: 409 });
  });

  it('forbids members from inviting', async () => {
    await expect(workspaceService.inviteMember(member, 'acme', { email: 'a@b.io', role: 'GUEST' }))
      .rejects.toMatchObject({ status: 403 });
  });

  it("never changes the owner's role", async () => {
    await expect(workspaceService.updateMemberRole(admin, 'acme', 'owner', { role: 'GUEST' }))
      .rejects.toMatchObject({ status: 403 });
    expect(memberRepo.updateRole).not.toHaveBeenCalled();
  });

  it('lets a member leave on their own without manage_members', async () => {
    await workspaceService.removeMember(member, 'acme', 'member');
    expect(memberRepo.remove).toHaveBeenCalledWith('ws_1', 'member');
    expect(notificationRepo.create).not.toHaveBeenCalled(); // no "you were removed" when you left
  });

  it('stops a member removing someone else', async () => {
    await expect(workspaceService.removeMember(member, 'acme', 'admin')).rejects.toMatchObject({ status: 403 });
  });

  it('never removes the owner', async () => {
    await expect(workspaceService.removeMember(owner, 'acme', 'owner')).rejects.toMatchObject({ status: 403 });
  });
});

describe('workspaceService.switch', () => {
  it('refuses to switch into an archived workspace', async () => {
    workspaceRepo.findLiveBySlug.mockResolvedValue({ ...WS, archivedAt: new Date() });
    await expect(workspaceService.switch(member, 'acme')).rejects.toMatchObject({ status: 403 });
    expect(userRepo.touchActivity).not.toHaveBeenCalled();
  });

  it('remembers the active workspace for the user', async () => {
    await workspaceService.switch(member, 'acme');
    expect(userRepo.touchActivity).toHaveBeenCalledWith('member', 'ws_1');
  });
});
