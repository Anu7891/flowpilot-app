import { prisma } from '../db/client';

/** Data access for password reset tokens. Only token HASHES ever reach this layer. */
export const passwordResetRepo = {
  /** Replace any outstanding tokens for the user with a fresh one. */
  async replaceForUser(userId: string, tokenHash: string, expiresAt: Date) {
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } }),
      prisma.passwordResetToken.create({ data: { userId, tokenHash, expiresAt } }),
    ]);
  },

  findByHash: (tokenHash: string) => prisma.passwordResetToken.findUnique({ where: { tokenHash } }),

  /** Set the new password and burn the token (and any other open ones) atomically. */
  async consume(tokenId: string, userId: string, passwordHash: string) {
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash }, select: { id: true } }),
      prisma.passwordResetToken.update({ where: { id: tokenId }, data: { usedAt: new Date() } }),
      prisma.passwordResetToken.deleteMany({ where: { userId, usedAt: null } }),
    ]);
  },
};
