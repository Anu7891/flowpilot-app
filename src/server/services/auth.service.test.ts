import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFakes, userRepo } from '../test/fakes';
import { authService } from './auth.service';

vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);

beforeEach(() => {
  resetFakes();
  userRepo.create.mockImplementation(async (data: object) => ({ id: 'u1', ...data }));
});

describe('authService.signup', () => {
  it('stores a bcrypt hash, never the plain password', async () => {
    await authService.signup({ name: 'Anu', email: 'anu@x.io', password: 'correct horse' });
    const saved = userRepo.create.mock.calls[0][0];
    expect(saved.passwordHash).not.toBe('correct horse');
    expect(await bcrypt.compare('correct horse', saved.passwordHash)).toBe(true);
  });

  it('rejects a duplicate email with 409', async () => {
    userRepo.findByEmail.mockResolvedValue({ id: 'u0' });
    await expect(authService.signup({ name: 'A', email: 'a@x.io', password: '12345678' }))
      .rejects.toMatchObject({ status: 409 });
  });
});

describe('authService.login', () => {
  // Cost 4 keeps the test fast; the real signup uses 12.
  const user = { id: 'u1', email: 'anu@x.io', name: 'Anu', passwordHash: bcrypt.hashSync('right-password', 4) };

  it('returns the user WITHOUT the password hash', async () => {
    userRepo.findByEmail.mockResolvedValue(user);
    const res = await authService.login({ email: 'anu@x.io', password: 'right-password' });
    expect(res).toEqual({ id: 'u1', email: 'anu@x.io', name: 'Anu' });
    expect(res).not.toHaveProperty('passwordHash');
  });

  it('gives the SAME error for wrong password and unknown email (no user enumeration)', async () => {
    userRepo.findByEmail.mockResolvedValue(user);
    const wrongPassword = await authService.login({ email: 'anu@x.io', password: 'nope' }).catch((e) => e);
    userRepo.findByEmail.mockResolvedValue(null);
    const unknownEmail = await authService.login({ email: 'ghost@x.io', password: 'nope' }).catch((e) => e);
    expect(wrongPassword).toMatchObject({ status: 401, message: 'Incorrect email or password.' });
    expect(unknownEmail).toMatchObject({ status: wrongPassword.status, message: wrongPassword.message });
  });

  it('rejects accounts that have no password set', async () => {
    userRepo.findByEmail.mockResolvedValue({ ...user, passwordHash: null });
    await expect(authService.login({ email: 'anu@x.io', password: 'x' })).rejects.toMatchObject({ status: 401 });
  });
});
