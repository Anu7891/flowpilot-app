import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { userRepo } from '../test/fakes';

const repo = vi.hoisted(() => ({ replaceForUser: vi.fn(), findByHash: vi.fn(), consume: vi.fn() }));
const mail = vi.hoisted(() => ({ sendEmail: vi.fn() }));
vi.mock('../repositories/user.repository', async () => (await import('../test/fakes')).userRepoModule);
vi.mock('../repositories/passwordReset.repository', () => ({ passwordResetRepo: repo }));
vi.mock('../email/sendEmail', () => mail);

import { passwordResetService, hashToken, RESET_TTL_MS } from './passwordReset.service';

const user = { id: 'u1', name: 'Ana', email: 'ana@x.com', passwordHash: 'h' };

beforeEach(() => { vi.resetAllMocks(); });
afterEach(() => { vi.useRealTimers(); });

describe('passwordResetService.request', () => {
  it('stores only a hash and emails the raw token link', async () => {
    userRepo.findByEmail.mockResolvedValue(user);
    await passwordResetService.request({ email: user.email }, 'https://app.test');
    const [uid, hash, expires] = repo.replaceForUser.mock.calls[0];
    const text: string = mail.sendEmail.mock.calls[0][0].text;
    const token = /token=([\w-]+)/.exec(text)![1];
    expect(uid).toBe('u1');
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toContain(token);
    expect(text).toContain('https://app.test/reset-password?token=');
    expect(expires.getTime()).toBeGreaterThan(Date.now() + RESET_TTL_MS - 5000);
  });

  it('does nothing (and does not throw) for unknown emails or social accounts', async () => {
    userRepo.findByEmail.mockResolvedValueOnce(null);
    await expect(passwordResetService.request({ email: 'no@x.com' }, 'u')).resolves.toBeUndefined();
    userRepo.findByEmail.mockResolvedValueOnce({ ...user, passwordHash: null });
    await passwordResetService.request({ email: user.email }, 'u');
    expect(mail.sendEmail).not.toHaveBeenCalled();
    expect(repo.replaceForUser).not.toHaveBeenCalled();
  });
});

describe('passwordResetService.reset', () => {
  const token = 'a'.repeat(43);
  const valid = { id: 't1', userId: 'u1', usedAt: null, expiresAt: new Date(Date.now() + 60_000) };

  it('sets a bcrypt hash and consumes the token', async () => {
    repo.findByHash.mockResolvedValue(valid);
    await passwordResetService.reset({ token, password: 'newpassword1' });
    expect(repo.findByHash).toHaveBeenCalledWith(hashToken(token));
    const [tid, uid, hash] = repo.consume.mock.calls[0];
    expect([tid, uid]).toEqual(['t1', 'u1']);
    expect(hash).toMatch(/^\$2[aby]\$/);
  });

  it.each([
    ['unknown', null],
    ['already used', { ...valid, usedAt: new Date() }],
    ['expired', { ...valid, expiresAt: new Date(Date.now() - 1) }],
  ])('rejects %s tokens', async (_n, rec) => {
    repo.findByHash.mockResolvedValue(rec);
    await expect(passwordResetService.reset({ token, password: 'newpassword1' })).rejects.toMatchObject({ status: 400 });
    expect(repo.consume).not.toHaveBeenCalled();
  });
});
