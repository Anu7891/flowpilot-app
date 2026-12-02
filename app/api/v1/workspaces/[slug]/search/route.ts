import { route, ok, query } from '@/src/server/utils/http';
import { requireUser } from '@/src/server/permissions/guard';
import { searchQuerySchema } from '@/src/server/validators/search.schema';
import { searchService } from '@/src/server/services/search.service';
import { AppError } from '@/src/server/utils/errors';

type P = { slug: string };

export const GET = route<P>(async (req, { params }) => {
  const actor = await requireUser();
  const parsed = searchQuerySchema.safeParse(Object.fromEntries(query(req)));
  if (!parsed.success) throw new AppError('VALIDATION_ERROR', 400, parsed.error.issues[0]?.message ?? 'Invalid search.');
  return ok(await searchService.search(actor, params.slug, parsed.data));
});
