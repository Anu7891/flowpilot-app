import { z } from 'zod';
import { idSchema } from './common';

export const markReadSchema = z.union([
  z.object({ ids: z.array(idSchema).min(1).max(100) }).strict(),
  z.object({ all: z.literal(true) }).strict(),
]);
export type MarkReadDto = z.infer<typeof markReadSchema>;

export const listNotificationsSchema = z.object({
  // Not z.coerce.boolean(): that turns the string "false" into true.
  unreadOnly: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
