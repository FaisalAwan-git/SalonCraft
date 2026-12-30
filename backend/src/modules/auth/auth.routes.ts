import { Router } from 'express';
import { authController } from './auth.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { registerSchema, loginSchema, refreshTokenSchema, forgotPasswordSchema, resetPasswordSchema } from './auth.schema';
import { Response } from 'express';
import { AuthRequest } from '../../types';
import { prisma } from '../../config/database';
import { hashPassword, comparePassword } from '../../utils/bcrypt';

const router = Router();

// Public routes
router.post('/register', validate(registerSchema), authController.register.bind(authController));
router.post('/login',    validate(loginSchema),    authController.login.bind(authController));
router.post('/refresh',  validate(refreshTokenSchema), authController.refreshToken.bind(authController));
router.post('/forgot-password', validate(forgotPasswordSchema), authController.requestPasswordReset.bind(authController));
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword.bind(authController));
router.post('/logout',   authController.logout.bind(authController));

// Protected routes
router.get('/me',       authenticate, authController.getProfile.bind(authController));

/** PATCH /auth/profile — update name/phone */
router.patch('/profile', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        ...(firstName && { firstName }),
        ...(lastName  && { lastName  }),
        ...(phone     && { phone     }),
      },
      select: {
        id: true, email: true, role: true, firstName: true, lastName: true,
        phone: true, avatarUrl: true, isActive: true, isVerified: true,
        createdAt: true, updatedAt: true,
      },
    });
    res.json({ success: true, message: 'Profile updated', data: user });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

/** PATCH /auth/change-password — change password */
router.patch('/change-password', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      res.status(400).json({ success: false, message: 'currentPassword and newPassword are required' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ success: false, message: 'Password must be at least 8 characters' });
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }

    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) { res.status(401).json({ success: false, message: 'Current password is incorrect' }); return; }

    const hash = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: hash } });
    res.json({ success: true, message: 'Password changed successfully' });
  } catch {
    res.status(500).json({ success: false, message: 'Failed to change password' });
  }
});

export default router;

