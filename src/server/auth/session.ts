import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE = 'fp_session';
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days
const SHORT_AGE_S = 60 * 60 * 24; // "remember me" off

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET missing/too short - set it in .env');
  return new TextEncoder().encode(s);
}

/**
 * `remember: false` sets a cookie without maxAge (the browser drops it when it closes)
 * and a token that expires after a day even if the browser keeps it around.
 */
export async function createSession(userId: string, { remember = true } = {}): Promise<void> {
  const ageS = remember ? MAX_AGE_S : SHORT_AGE_S;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ageS)
    .sign(secret());
  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    ...(remember ? { maxAge: MAX_AGE_S } : {}),
  });
}

export async function getSessionUserId(): Promise<string | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.sub ?? null;
  } catch {
    return null; // expired/tampered -> treated as signed out
  }
}

export function destroySession(): void {
  cookies().delete(COOKIE);
}
