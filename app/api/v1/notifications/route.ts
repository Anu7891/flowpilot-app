import { route, ok, query } from '@/src/server/utils/http';
import { requireUser } from '@/src/server/permissions/guard';
import { listNotificationsSchema } from '@/src/server/validators/notification.schema';
import { notificationService } from '@/src/server/services/notification.service';

export const GET = route(async (req) => {
  const actor = await requireUser();
  const q = listNotificationsSchema.parse(Object.fromEntries(query(req)));
  const { items, nextCursor, unreadCount } = await notificationService.list(actor, q);
  return ok(items, { nextCursor, unreadCount });
});
