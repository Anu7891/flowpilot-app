import { route, ok, parseBody } from '@/src/server/utils/http';
import { resetPasswordSchema } from '@/src/server/validators/auth.schema';
import { passwordResetService } from '@/src/server/services/passwordReset.service';
import { allowRequest } from '@/src/server/utils/ratelimit';
import { rateLimited } from '@/src/server/utils/errors';

export const POST = route(async (req) => {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!allowRequest(`reset:${ip}`, 10, 60_000)) throw rateLimited();
  const dto = await parseBody(req, resetPasswordSchema);
  await passwordResetService.reset(dto);
  return ok({ reset: true });
});
