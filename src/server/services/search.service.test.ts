import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetFakes, searchRepo, setMember, workspaceRepo } from '../test/fakes';
import { searchService } from './search.service';
import { searchQuerySchema } from '../validators/search.schema';

vi.mock('../db/client', async () => (await import('../test/fakes')).dbClientModule);
vi.mock('../auth/session', async () => (await import('../test/fakes')).sessionModule);
vi.mock('../repositories/search.repository', async () => (await import('../test/fakes')).searchRepoModule);
vi.mock('../repositories/workspace.repository', async () => (await import('../test/fakes')).workspaceRepoModule);

beforeEach(() => {
  resetFakes();
  workspaceRepo.findLiveBySlug.mockResolvedValue({ id: 'ws_1', slug: 'acme' });
  setMember('ws_1', 'guest', 'GUEST');
  searchRepo.projects.mockResolvedValue([{ id: 'p1', name: 'Launch' }]);
  searchRepo.tasks.mockResolvedValue([{ id: 't1', title: 'Launch checklist' }]);
});

describe('searchService.search', () => {
  it('searches only the actor\'s workspace and returns both kinds (guests allowed)', async () => {
    const out = await searchService.search({ userId: 'guest' }, 'acme', { q: 'launch', limit: 8 });
    expect(searchRepo.projects).toHaveBeenCalledWith('ws_1', 'launch', 8);
    expect(searchRepo.tasks).toHaveBeenCalledWith('ws_1', 'launch', 8);
    expect(out.projects).toHaveLength(1);
    expect(out.tasks).toHaveLength(1);
  });

  it('404s for non-members without touching the search repo', async () => {
    await expect(searchService.search({ userId: 'stranger' }, 'acme', { q: 'launch', limit: 8 }))
      .rejects.toMatchObject({ status: 404 });
    expect(searchRepo.projects).not.toHaveBeenCalled();
    expect(searchRepo.tasks).not.toHaveBeenCalled();
  });
});

describe('searchQuerySchema', () => {
  it('trims, defaults the limit, and rejects too-short or huge input', () => {
    expect(searchQuerySchema.parse({ q: '  hi  ' })).toEqual({ q: 'hi', limit: 8 });
    expect(searchQuerySchema.safeParse({ q: 'a' }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: 'ok', limit: '50' }).success).toBe(false);
  });
});
