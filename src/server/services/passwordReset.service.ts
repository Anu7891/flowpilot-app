import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { userRepo } from '../repositories/user.repository';
import { passwordResetRepo } from '../repositories/passwordReset.repository';
import { sendEmail } from '../email/sendEmail';
import { AppError } from '../utils/errors';
import type { ForgotPasswordDto, ResetPasswordDto } from '../validators/auth.schema';

export const RESET_TTL_MS = 30 * 60 * 1000;
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export const passwordResetService = {
  /**
   * Always resolves the same way, whether or not the email exists,
   * so attackers cannot use this endpoint to discover who has an account.
   */
  async request(dto: ForgotPasswordDto, baseUrl: string) {
    const user = await userRepo.findByEmail(dto.email);
    if (!user || !user.passwordHash) return; // unknown email or social-login account: stay silent
    const token = randomBytes(32).toString('base64url');
    await passwordResetRepo.replaceForUser(user.id, hashToken(token), new Date(Date.now() + RESET_TTL_MS));
    const link = `${baseUrl}/reset-password?token=${token}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your FlowPilot password',
      text: `Hi ${user.name},\n\nUse this link to choose a new password (valid for 30 minutes, single use):\n${link}\n\nIf you didn't ask for this, you can ignore this email.`,
    });
  },

  async reset(dto: ResetPasswordDto) {
    const invalid = new AppError('VALIDATION_ERROR', 400, 'This reset link is invalid or has expired.');
    const record = await passwordResetRepo.findByHash(hashToken(dto.token));
    if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) throw invalid;
    const passwordHash = await bcrypt.hash(dto.password, 12);
    await passwordResetRepo.consume(record.id, record.userId, passwordHash);
  },
};
