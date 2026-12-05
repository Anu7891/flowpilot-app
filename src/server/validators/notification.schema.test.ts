import { describe, expect, it } from 'vitest';
import { listNotificationsSchema } from './notification.schema';

describe('listNotificationsSchema', () => {
  it('reads unreadOnly=false as false', () => {
    expect(listNotificationsSchema.parse({ unreadOnly: 'false' }).unreadOnly).toBe(false);
    expect(listNotificationsSchema.parse({ unreadOnly: 'true' }).unreadOnly).toBe(true);
    expect(listNotificationsSchema.parse({}).limit).toBe(20);
  });
});
