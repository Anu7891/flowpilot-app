import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeJwt } from 'jose';

const set = vi.fn();
vi.mock('next/headers', () => ({ cookies: () => ({ set }) }));

import { createSession } from './session';

const DAY_S = 60 * 60 * 24;
const lifetime = () => {
  const [, token, options] = set.mock.calls[0];
  const { iat, exp } = decodeJwt(token);
  return { tokenS: exp! - iat!, maxAge: options.maxAge };
};

describe('createSession', () => {
  beforeEach(() => {
    set.mockClear();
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
