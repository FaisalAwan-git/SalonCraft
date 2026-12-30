import { Request } from 'express';

/**
 * User roles in the SalonCraft system.
 */
export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  SALON_OWNER = 'SALON_OWNER',
  STAFF = 'STAFF',
  CUSTOMER = 'CUSTOMER',
}

/**
 * Appointment status lifecycle.
 */
export enum AppointmentStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  NO_SHOW = 'NO_SHOW',
}

/**
 * Commission types.
 */
export enum CommissionType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
}

/**
 * Commission record status.
 */
export enum CommissionStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  PAID = 'PAID',
}

/**
 * Payment methods.
 */
export enum PaymentMethod {
  CASH = 'CASH',
  CARD = 'CARD',
  ONLINE = 'ONLINE',
}

/**
 * Payment status.
 */
export enum PaymentStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  REFUNDED = 'REFUNDED',
}

/**
 * JWT payload structure.
 */
export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  salonId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Extended Express Request with authenticated user.
 */
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Paginated response wrapper.
 */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

/**
 * Business hours structure.
 */
export interface BusinessHours {
  [day: string]: {
    isOpen: boolean;
    openTime: string;  // HH:mm format
    closeTime: string; // HH:mm format
  };
}
