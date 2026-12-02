import { searchRepo } from '../repositories/search.repository';
import { workspaceService } from './workspace.service';
import type { Actor } from '../types/context';
import type { SearchQuery } from '../validators/search.schema';

export const searchService = {
  /** Any member (even a guest) may search what they could already browse. Non-members get 404. */
  async search(actor: Actor, slug: string, { q, limit }: SearchQuery) {
    const { workspace } = await workspaceService.resolveMember(actor, slug);
    const [projects, tasks] = await Promise.all([
      searchRepo.projects(workspace.id, q, limit),
      searchRepo.tasks(workspace.id, q, limit),
    ]);
    return { query: q, projects, tasks };
  },
};
