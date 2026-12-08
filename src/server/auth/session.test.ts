import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeJwt } from 'jose';

const set = vi.fn();
const get = vi.fn();
vi.mock('next/headers', () => ({ cookies: () => ({ set, get }) }));
const { findPasswordHash } = vi.hoisted(() => ({ findPasswordHash: vi.fn() }));
vi.mock('../repositories/user.repository', () => ({ userRepo: { findPasswordHash } }));

import { SignJWT } from 'jose';
import { createSession, getSessionUserId } from './session';

const DAY_S = 60 * 60 * 24;
const lifetime = () => {
  const [, token, options] = set.mock.calls[0];
  const { iat, exp } = decodeJwt(token);
  return { tokenS: exp! - iat!, maxAge: options.maxAge };
};

describe('createSession', () => {
  beforeEach(() => {
    set.mockClear();
    get.mockReset();
    findPasswordHash.mockReset().mockResolvedValue({ passwordHash: 'old-hash' });
    vi.stubEnv('AUTH_SECRET', 'unit-test-secret-0123456789');
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('lasts 30 days by default', async () => {
    await createSession('u1');
    expect(lifetime()).toEqual({ tokenS: 30 * DAY_S, maxAge: 30 * DAY_S });
  });

  it('without "remember me": no cookie maxAge, token lasts one day', async () => {
    await createSession('u1', { remember: false });
    expect(lifetime()).toEqual({ tokenS: DAY_S, maxAge: undefined });
  });
});

describe('getSessionUserId', () => {
  const SECRET = 'unit-test-secret-0123456789';
  const useCookie = (value: string) => get.mockReturnValue({ value });
  const signIn = async () => {
    await createSession('u1');
    useCookie(set.mock.calls[0][1]);
  };

  beforeEach(() => {
    set.mockClear();
    get.mockReset();
    findPasswordHash.mockReset().mockResolvedValue({ passwordHash: 'old-hash' });
    vi.stubEnv('AUTH_SECRET', SECRET);
  });
  afterEach(() => vi.unstubAllEnvs());

  it('accepts a session while the password is unchanged', async () => {
    await signIn();
    expect(await getSessionUserId()).toBe('u1');
  });

  it('rejects it once the password has changed', async () => {
    await signIn();
    findPasswordHash.mockResolvedValue({ passwordHash: 'new-hash' });
    expect(await getSessionUserId()).toBeNull();
  });

  it('rejects it when the user no longer exists', async () => {
    await signIn();
    findPasswordHash.mockResolvedValue(null);
    expect(await getSessionUserId()).toBeNull();
  });

  it('rejects a correctly signed token that has no fingerprint (issued before this check)', async () => {
    useCookie(await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('u1')
      .setExpirationTime('1h').sign(new TextEncoder().encode(SECRET)));
    expect(await getSessionUserId()).toBeNull();
  });

  it('lets database errors through instead of treating them as signed out', async () => {
    await signIn();
    findPasswordHash.mockRejectedValue(new Error('db down'));
    await expect(getSessionUserId()).rejects.toThrow('db down');
  });
});
