import { route, ok, parseBody } from '@/src/server/utils/http';
import { forgotPasswordSchema } from '@/src/server/validators/auth.schema';
import { passwordResetService } from '@/src/server/services/passwordReset.service';
import { allowRequest } from '@/src/server/utils/ratelimit';
import { rateLimited } from '@/src/server/utils/errors';

export const POST = route(async (req) => {
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!allowRequest(`forgot:${ip}`, 5, 60_000)) throw rateLimited();
  const dto = await parseBody(req, forgotPasswordSchema);
  // APP_URL avoids trusting the request's Host header when building the emailed link.
  const baseUrl = process.env.APP_URL ?? new URL(req.url).origin;
  await passwordResetService.request(dto, baseUrl);
  return ok({ sent: true }); // same answer whether or not the email exists
});
