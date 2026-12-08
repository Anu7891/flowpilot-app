import { createHmac } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { userRepo } from '../repositories/user.repository';

const COOKIE = 'fp_session';
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days
const SHORT_AGE_S = 60 * 60 * 24; // "remember me" off

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET missing/too short - set it in .env');
  return new TextEncoder().encode(s);
}

/**
 * Ties a token to the password it was issued under: change the password and every older
 * session stops matching. Keyed with AUTH_SECRET so the cookie reveals nothing about the hash.
 * Returns null if the user no longer exists.
 */
async function passwordFingerprint(userId: string): Promise<string | null> {
  const user = await userRepo.findPasswordHash(userId);
  if (!user) return null;
  return createHmac('sha256', secret()).update(user.passwordHash ?? '').digest('base64url');
}

/**
 * `remember: false` sets a cookie without maxAge (the browser drops it when it closes)
 * and a token that expires after a day even if the browser keeps it around.
 */
export async function createSession(userId: string, { remember = true } = {}): Promise<void> {
  const ageS = remember ? MAX_AGE_S : SHORT_AGE_S;
  const pv = await passwordFingerprint(userId);
  if (!pv) throw new Error('Cannot create a session for a missing user');
  const token = await new SignJWT({ pv })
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
  let payload;
  try {
    ({ payload } = await jwtVerify(token, secret()));
  } catch {
    return null; // expired/tampered -> treated as signed out
  }
  if (!payload.sub) return null;
  // Outside the try: a database error must surface as an error, not as "signed out".
  const pv = await passwordFingerprint(payload.sub);
  return pv && payload.pv === pv ? payload.sub : null;
}

export function destroySession(): void {
  cookies().delete(COOKIE);
}
