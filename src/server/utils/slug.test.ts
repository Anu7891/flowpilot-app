import { describe, expect, it } from 'vitest';
import { slugify } from './slug';
import { slugSchema } from '../validators/workspace.schema';

describe('slugify', () => {
  it('lowercases and joins words with dashes', () => {
    expect(slugify('Acme Design Team')).toBe('acme-design-team');
  });

  it('collapses runs of symbols/whitespace into one dash', () => {
    expect(slugify('Hello,   World!!  & Co.')).toBe('hello-world-co');
  });

  it('trims leading and trailing dashes', () => {
    expect(slugify('  --Launch 2026--  ')).toBe('launch-2026');
  });

  it('drops non-ASCII letters rather than keeping them', () => {
    expect(slugify('Café Über')).toBe('caf-ber');
  });

  it('caps length at 32 characters', () => {
    expect(slugify('a'.repeat(50))).toHaveLength(32);
  });

  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('');
  });

  it('produces slugs the workspace slug schema accepts for normal names', () => {
    for (const name of ['My Team', 'FlowPilot HQ', 'Project 42']) {
      expect(slugSchema.safeParse(slugify(name)).success).toBe(true);
    }
  });
});
