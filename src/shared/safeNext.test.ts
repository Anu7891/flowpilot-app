import { describe, expect, it } from 'vitest';
import { safeNextPath, withNext } from './safeNext';

describe('safeNextPath', () => {
  it('accepts paths on this site, keeping query and hash', () => {
    expect(safeNextPath('/invite/abc123')).toBe('/invite/abc123');
    expect(safeNextPath('/w/acme/projects?new=1#top')).toBe('/w/acme/projects?new=1#top');
  });

  it.each([
    'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', '/..//evil.com',
    '/.//evil.com', 'javascript:alert(1)', 'invite/abc', '',
  ])('rejects %j', (next) => {
    expect(safeNextPath(next)).toBeNull();
  });

  it('rejects missing or repeated parameters', () => {
    expect(safeNextPath(undefined)).toBeNull();
    expect(safeNextPath(['/a', '/b'])).toBeNull();
  });
});

describe('withNext', () => {
  it('adds an encoded next only when there is one', () => {
    expect(withNext('/signup', '/invite/a?x=1')).toBe('/signup?next=%2Finvite%2Fa%3Fx%3D1');
    expect(withNext('/signup', null)).toBe('/signup');
  });
});
