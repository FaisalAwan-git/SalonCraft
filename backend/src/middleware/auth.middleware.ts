import { Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { AppError } from './errorHandler';
import { AuthRequest, UserRole } from '../types';

/**
 * Verifies the JWT access token from the Authorization header.
 * Attaches the decoded user payload to req.user.
 */
export function authenticate(req: AuthRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required. Please provide a valid token.', 401));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    req.user = decoded;
    next();
  } catch (error: unknown) {
    if (error instanceof Error) {
      if (error.name === 'TokenExpiredError') {
        return next(new AppError('Token has expired. Please log in again.', 401));
      }
      if (error.name === 'JsonWebTokenError') {
        return next(new AppError('Invalid token. Please log in again.', 401));
      }
    }
    return next(new AppError('Authentication failed.', 401));
  }
}

/**
 * Role-Based Access Control (RBAC) middleware factory.
 * Usage: authorize(UserRole.SALON_OWNER, UserRole.SUPER_ADMIN)
 */
export function authorize(...allowedRoles: Array<UserRole | `${UserRole}`>) {
  return (req: AuthRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required roles: ${allowedRoles.join(', ')}`,
          403
        )
      );
    }

    next();
  };
}

export function requireRole(...allowedRoles: Array<UserRole | `${UserRole}` | 'OWNER'>) {
  const normalizedRoles = allowedRoles.map((role) =>
    role === 'OWNER' ? UserRole.SALON_OWNER : role
  );
  return authorize(...normalizedRoles);
}

/**
 * Tenant isolation middleware.
 * Ensures salon owners and staff can only access their own salon's data.
 * Super admins bypass tenant restrictions.
 */
export function requireSalonAccess(req: AuthRequest, _res: Response, next: NextFunction): void {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401));
  }

  // Super admins can access any salon
  if (req.user.role === UserRole.SUPER_ADMIN) {
    return next();
  }

  const requestedSalonId = req.params.salonId || req.body.salonId;

  if (requestedSalonId && req.user.salonId !== requestedSalonId) {
    return next(new AppError('Access denied. You can only access your own salon data.', 403));
  }

  next();
}
