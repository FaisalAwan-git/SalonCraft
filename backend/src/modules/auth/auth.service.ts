import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { generateTokenPair, verifyRefreshToken } from '../../utils/jwt';
import { AppError } from '../../middleware/errorHandler';
import { UserRole, JwtPayload } from '../../types';
import { RegisterInput, LoginInput } from './auth.schema';

export class AuthService {
  async register(data: RegisterInput) {
    const normalizedEmail = data.email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingUser) {
      throw new AppError('An account with this email address already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, env.BCRYPT_SALT_ROUNDS);

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        role: data.role as UserRole,
        isActive: true,
        isVerified: false,
      },
      select: {
        id: true, email: true, role: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, isVerified: true,
        createdAt: true, updatedAt: true,
      },
    });

    const jwtPayload: JwtPayload = { userId: user.id, email: user.email, role: user.role as UserRole };
    const tokens = generateTokenPair(jwtPayload);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'USER_REGISTERED', entity: 'User', entityId: user.id, metadata: { email: user.email, role: user.role } },
    });

    return { user, tokens };
  }

  async login(data: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: data.email.trim().toLowerCase() },
      select: {
        id: true, email: true, passwordHash: true, role: true, firstName: true,
        lastName: true, phone: true, avatarUrl: true, isActive: true, isVerified: true,
        createdAt: true, updatedAt: true,
      },
    });

    // Constant-time comparison to prevent timing attacks
    const passwordToCheck = user?.passwordHash || '$2b$12$invalidhashforcomparison.invalidhashforcomparison.invalid';
    const isPasswordValid = await bcrypt.compare(data.password, passwordToCheck);

    if (!user || !isPasswordValid) {
      throw new AppError('Invalid email or password.', 401);
    }
    if (!user.isActive) {
      throw new AppError('Your account has been suspended. Please contact support.', 403);
    }

    const [salonStaff, ownedSalon] = await Promise.all([prisma.salonStaff.findFirst({
      where: { userId: user.id, isActive: true },
      select: { salonId: true },
    }), prisma.salon.findFirst({ where: { ownerId: user.id }, select: { id: true }, orderBy: { createdAt: 'asc' } })]);

    const jwtPayload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      salonId: salonStaff?.salonId || ownedSalon?.id,
    };

    const tokens = generateTokenPair(jwtPayload);
    await this.storeRefreshToken(user.id, tokens.refreshToken);

    const { passwordHash: _pw, ...safeUser } = user;
    void _pw;

    await prisma.auditLog.create({
      data: { userId: user.id, action: 'USER_LOGIN', entity: 'User', entityId: user.id, metadata: { email: user.email } },
    });

    return { user: { ...safeUser, salonId: salonStaff?.salonId || ownedSalon?.id }, tokens };
  }

  async refreshToken(refreshToken: string) {
    let payload: JwtPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError('Invalid or expired refresh token.', 401);
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: { select: { id: true, email: true, role: true, isActive: true } } },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      throw new AppError('Refresh token has been revoked or expired.', 401);
    }
    if (!storedToken.user.isActive) {
      throw new AppError('Account is inactive.', 403);
    }

    // Token rotation — delete old, issue new
    await prisma.refreshToken.delete({ where: { token: refreshToken } });

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true, email: true, role: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, isVerified: true,
        createdAt: true, updatedAt: true,
      },
    });
    if (!user) throw new AppError('User not found.', 404);

    const [salonStaff, ownedSalon] = await Promise.all([prisma.salonStaff.findFirst({
      where: { userId: user.id, isActive: true },
      select: { salonId: true },
    }), prisma.salon.findFirst({ where: { ownerId: user.id }, select: { id: true }, orderBy: { createdAt: 'asc' } })]);

    const newPayload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
      salonId: salonStaff?.salonId || ownedSalon?.id,
    };

    const tokens = generateTokenPair(newPayload);
    await this.storeRefreshToken(user.id, tokens.refreshToken);
    return { user: { ...user, salonId: salonStaff?.salonId || ownedSalon?.id }, tokens };
  }

  async logout(refreshToken: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { token: refreshToken } });
  }

  async logoutAll(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, role: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, isVerified: true,
        createdAt: true, updatedAt: true,
      },
    });
    if (!user) throw new AppError('User profile not found.', 404);
    const [salonStaff, ownedSalon] = await Promise.all([prisma.salonStaff.findFirst({
      where: { userId, isActive: true }, select: { salonId: true },
    }), prisma.salon.findFirst({ where: { ownerId: userId }, select: { id: true }, orderBy: { createdAt: 'asc' } })]);
    return { ...user, salonId: salonStaff?.salonId || ownedSalon?.id };
  }

  async requestPasswordReset(email: string): Promise<void> {
    if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_USER || !env.SMTP_PASS || !env.EMAIL_FROM) {
      throw new AppError('Password reset email is not configured on this server.', 503);
    }
    const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user) return;

    // Signing with the current password hash makes each reset token one-time: changing
    // the password changes the signing key and invalidates every outstanding token.
    const token = jwt.sign({ userId: user.id, purpose: 'password-reset' }, user.passwordHash, { expiresIn: '30m' });
    const resetUrl = `${env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    });
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to: user.email,
      subject: 'Reset your SalonCraft password',
      text: `Use this link within 30 minutes to reset your password: ${resetUrl}`,
      html: `<p>Use the link below within 30 minutes to reset your SalonCraft password.</p><p><a href="${resetUrl}">Reset password</a></p>`,
    });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    let userId: string;
    try {
      const decoded = jwt.decode(token) as { userId?: string; purpose?: string } | null;
      if (!decoded?.userId || decoded.purpose !== 'password-reset') throw new Error('Invalid reset token');
      const user = await prisma.user.findUnique({ where: { id: decoded.userId }, select: { id: true, passwordHash: true } });
      if (!user) throw new Error('Account not found');
      const payload = jwt.verify(token, user.passwordHash) as { userId: string; purpose: string };
      if (payload.userId !== user.id || payload.purpose !== 'password-reset') throw new Error('Invalid reset token');
      userId = payload.userId;
    } catch {
      throw new AppError('This password reset link is invalid or has expired.', 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, env.BCRYPT_SALT_ROUNDS);
    await prisma.user.update({ where: { id: userId! }, data: { passwordHash } });
    await this.logoutAll(userId!);
  }

  private async storeRefreshToken(userId: string, token: string): Promise<void> {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await prisma.refreshToken.create({ data: { userId, token, expiresAt } });
    // Cleanup expired tokens for this user
    await prisma.refreshToken.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  }
}

export const authService = new AuthService();
