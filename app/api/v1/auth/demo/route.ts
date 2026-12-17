import { route, ok } from '@/src/server/utils/http';
import { demoEnabled, demoService } from '@/src/server/services/demo.service';
import { createSession } from '@/src/server/auth/session';
import { allowRequest } from '@/src/server/utils/ratelimit';
import { notFound, rateLimited } from '@/src/server/utils/errors';

export const POST = route(async (req) => {
  if (!demoEnabled()) throw notFound('Demo'); // looks like any unknown URL when switched off
  // Every call creates database rows, so keep it tight.
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!allowRequest(`demo:${ip}`, 5, 3_600_000)) throw rateLimited();
  const { userId, workspaceSlug } = await demoService.start();
  await createSession(userId, { remember: false });
  return ok({ workspaceSlug });
});
