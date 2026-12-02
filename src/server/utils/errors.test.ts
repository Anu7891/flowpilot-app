import { describe, expect, it } from 'vitest';
import { AppError, conflict, forbidden, notFound, rateLimited, unauthorized } from './errors';

describe('AppError helpers', () => {
  it.each([
    [unauthorized(), 'UNAUTHORIZED', 401],
    [forbidden(), 'FORBIDDEN', 403],
    [notFound(), 'NOT_FOUND', 404],
    [conflict('Slug taken.'), 'CONFLICT', 409],
    [rateLimited(), 'RATE_LIMITED', 429],
  ])('%s has the right code and HTTP status', (err, code, status) => {
    expect(err).toBeInstanceOf(AppError);
    expect(err).toBeInstanceOf(Error);
    expect(err.code).toBe(code);
    expect(err.status).toBe(status);
    expect(err.name).toBe('AppError');
  });

  it('notFound names the missing thing', () => {
    expect(notFound('Workspace').message).toBe('Workspace not found.');
  });

  it('allows overriding default messages', () => {
    expect(forbidden('Owners only.').message).toBe('Owners only.');
    expect(unauthorized('Session expired.').message).toBe('Session expired.');
  });

  it('carries optional details', () => {
    expect(new AppError('VALIDATION_ERROR', 400, 'Bad', { field: 'x' }).details).toEqual({ field: 'x' });
  });
});
