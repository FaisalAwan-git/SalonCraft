import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class AuthController {
  /** POST /api/v1/auth/register */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.register(req.body);
      sendSuccess(res, result, 'Account created successfully', 201);
    } catch (error) { next(error); }
  }

  /** POST /api/v1/auth/login */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.login(req.body);
      sendSuccess(res, result, 'Login successful');
    } catch (error) { next(error); }
  }

  /** POST /api/v1/auth/refresh */
  async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      const result = await authService.refreshToken(refreshToken);
      sendSuccess(res, result, 'Token refreshed successfully');
    } catch (error) { next(error); }
  }

  /** POST /api/v1/auth/logout */
  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { refreshToken } = req.body;
      if (refreshToken) await authService.logout(refreshToken);
      sendSuccess(res, null, 'Logged out successfully');
    } catch (error) { next(error); }
  }

  /** GET /api/v1/auth/me */
  async getProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.getProfile(req.user!.userId);
      sendSuccess(res, user, 'Profile retrieved successfully');
    } catch (error) { next(error); }
  }

  async requestPasswordReset(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.requestPasswordReset(req.body.email);
      sendSuccess(res, null, 'If the account exists, password reset instructions have been sent.');
    } catch (error) { next(error); }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.resetPassword(req.body.token, req.body.newPassword);
      sendSuccess(res, null, 'Password reset successfully. Please sign in with your new password.');
    } catch (error) { next(error); }
  }
}

export const authController = new AuthController();
