import { beforeEach, describe, expect, it, vi } from 'vitest';
import { invitationRepo, memberRepo, resetFakes, setMember, userRepo, workspaceRepo } from '../test/fakes';
import { invitationService } from './invitation.service';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/invitation.repository', async () => (await import('../test/fakes')).invitationRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);
vi.mock('../repositories/member.repository', async () => (await import('../test/fakes')).memberRepoModule);
vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);
vi.mock('../repositories/activity.repository', async () => (await import('../test/fakes')).activityRepoModule);
vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const invitee = { userId: 'newbie' };
const invite = (over: object = {}) => ({
  id: 'inv_1', workspaceId: 'ws', email: 'n@x.io', role: 'MEMBER', status: 'PENDING',
  expiresAt: new Date(Date.now() + 60_000), inviter: null,
  workspace: { slug: 'acme', name: 'Acme', deletedAt: null }, ...over,
});

beforeEach(() => {
  resetFakes();
  userRepo.findSessionById.mockResolvedValue({ id: 'newbie', email: 'n@x.io', name: 'New' });
  invitationRepo.findByToken.mockResolvedValue(invite());
});

describe('invitationService.accept', () => {
  it('adds the member with the invited role and closes the invitation', async () => {
    await expect(invitationService.accept(invitee, 't')).resolves.toEqual({ workspaceSlug: 'acme', alreadyMember: false });
    expect(memberRepo.add).toHaveBeenCalledWith(expect.objectContaining({ workspaceId: 'ws', userId: 'newbie', role: 'MEMBER' }));
    expect(invitationRepo.setStatus).toHaveBeenCalledWith('inv_1', 'ACCEPTED');
  });

  it('rejects a different email address', async () => {
    userRepo.findSessionById.mockResolvedValue({ id: 'newbie', email: 'other@x.io' });
    await expect(invitationService.accept(invitee, 't')).rejects.toMatchObject({ status: 403 });
    expect(memberRepo.add).not.toHaveBeenCalled();
  });

  it('refuses an expired invitation and persists the expiry', async () => {
    invitationRepo.findByToken.mockResolvedValue(invite({ expiresAt: new Date(Date.now() - 1) }));
    await expect(invitationService.accept(invitee, 't')).rejects.toMatchObject({ status: 409 });
    expect(invitationRepo.setStatus).toHaveBeenCalledWith('inv_1', 'EXPIRED');
  });

  it('does not add an existing member twice', async () => {
    setMember('ws', 'newbie', 'GUEST');
    await expect(invitationService.accept(invitee, 't')).resolves.toMatchObject({ alreadyMember: true });
    expect(memberRepo.add).not.toHaveBeenCalled();
  });

  it('404s when the workspace was deleted', async () => {
    invitationRepo.findByToken.mockResolvedValue(invite({ workspace: { deletedAt: new Date() } }));
    await expect(invitationService.accept(invitee, 't')).rejects.toMatchObject({ status: 404 });
  });
});

describe('archived workspaces', () => {
  const archivedAt = new Date();

  it('cannot be joined, even with a pending invitation', async () => {
    invitationRepo.findByToken.mockResolvedValue(invite({ workspace: { slug: 'acme', name: 'Acme', deletedAt: null, archivedAt } }));
    await expect(invitationService.accept(invitee, 't')).rejects.toMatchObject({ status: 409 });
    expect(memberRepo.add).not.toHaveBeenCalled();
    await expect(invitationService.preview('t')).resolves.toMatchObject({ archived: true });
  });

  it('cannot send or resend invitations', async () => {
    setMember('ws', 'owner', 'OWNER');
    workspaceRepo.findLiveBySlug.mockResolvedValue({ id: 'ws', slug: 'acme', name: 'Acme', archivedAt });
    const owner = { userId: 'owner' };
    await expect(invitationService.create(owner, 'acme', { email: 'z@x.io', role: 'MEMBER' })).rejects.toMatchObject({ status: 409 });
    await expect(invitationService.resend(owner, 'acme', 'inv_1')).rejects.toMatchObject({ status: 409 });
    expect(invitationRepo.create).not.toHaveBeenCalled();
    expect(invitationRepo.refresh).not.toHaveBeenCalled();
  });
});
