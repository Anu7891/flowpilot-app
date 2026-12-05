import { beforeEach, describe, expect, it, vi } from 'vitest';
import { notificationRepo, resetFakes, settingsRepo } from '../test/fakes';
import { notify } from './notify';

vi.mock('../repositories/notification.repository', async () => (await import('../test/fakes')).notificationRepoModule);
vi.mock('../repositories/settings.repository', async () => (await import('../test/fakes')).settingsRepoModule);

const row = { userId: 'u1', type: 'TASK_ASSIGNED' as const, title: 'You were assigned "x"' };

describe('notify', () => {
  beforeEach(() => resetFakes());

  it('sends when the workspace has no saved settings', async () => {
    await notify('w1', row);
    expect(notificationRepo.create).toHaveBeenCalledWith(row);
  });

  it('skips a muted kind', async () => {
    settingsRepo.find.mockResolvedValue({ notificationPrefs: { taskAssigned: false } });
    await notify('w1', row);
    expect(settingsRepo.find).toHaveBeenCalledWith('w1');
    expect(notificationRepo.create).not.toHaveBeenCalled();
  });

  it('swallows failures', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    notificationRepo.create.mockRejectedValue(new Error('db down'));
    await expect(notify('w1', row)).resolves.toBeUndefined();
  });
});
