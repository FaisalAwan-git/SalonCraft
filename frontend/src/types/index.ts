// ===========================
// Core Entity Types
// ===========================

export type UserRole = 'SUPER_ADMIN' | 'OWNER' | 'SALON_OWNER' | 'STAFF' | 'CUSTOMER';

export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_SHOW';

export type CommissionType = 'PERCENTAGE' | 'FIXED';
export type CommissionStatus = 'PENDING' | 'APPROVED' | 'PAID';
export type PaymentMethod = 'CASH' | 'CARD' | 'ONLINE';
export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'REFUNDED';
export type StaffRole = 'MANAGER' | 'STYLIST' | 'BARBER' | 'ASSISTANT' | 'RECEPTIONIST';
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  avatarUrl?: string;
  profileImage?: string;  // alias for avatarUrl
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  // Owner-specific fields
  salonId?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role?: 'CUSTOMER' | 'SALON_OWNER';
}

export interface BusinessHours {
  [day: string]: {
    isOpen: boolean;
    openTime: string;
    closeTime: string;
  };
}

export interface Salon {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  country: string;
  logoUrl?: string;
  coverUrl?: string;
  coverImage?: string;    // alias for coverUrl
  businessHours?: BusinessHours;
  openingTime?: string;   // e.g. "09:00"
  closingTime?: string;   // e.g. "21:00"
  isActive: boolean;
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
  averageRating?: number;
  totalReviews?: number;
  reviewCount?: number;   // alias for totalReviews
  serviceCount?: number;
  staffCount?: number;
}

export interface Service {
  id: string;
  salonId: string;
  name: string;
  description?: string;
  price: number;
  duration?: number;        // compatibility alias
  durationMinutes?: number; // alias
  category?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SalonStaff {
  id: string;
  salonId: string;
  userId: string;
  staffRole?: StaffRole;
  role?: string;         // free-text role title (e.g. "Senior Stylist")
  commissionRate: number;
  bio?: string;
  isActive: boolean;
  hiredAt?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  salon?: Salon;
  commissionRules?: CommissionRule[];
  staffServices?: Array<{ serviceId: string; service?: Service }>;
}

export interface StaffSchedule {
  id: string;
  staffId: string;
  salonId: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}

export interface Appointment {
  id: string;
  salonId: string;
  customerId: string;
  staffId: string;
  serviceId: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  totalAmount: number;
  paymentStatus: 'PENDING' | 'PAID' | 'REFUNDED';
  notes?: string;
  cancelledAt?: string;
  cancelReason?: string;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  staff?: SalonStaff;
  service?: Service;
  appointmentServices?: Array<{ serviceId: string; name: string; price: number; durationMinutes: number; sortOrder: number; service?: Service }>;
  salon?: Salon;
  payment?: Payment;
  commissionRecord?: CommissionRecord;
  review?: Review;
}

export interface CreateAppointmentRequest {
  salonId: string;
  staffId: string;
  serviceId?: string;
  serviceIds?: string[];
  startTime: string;
  notes?: string;
}

export interface CommissionRule {
  id: string;
  salonId: string;
  staffId?: string;
  serviceId?: string;
  type: CommissionType;
  value: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionRecord {
  id: string;
  appointmentId: string;
  staffId: string;
  salonId: string;
  serviceAmount: number;
  commissionRate: number;
  commissionAmount: number;
  salonRevenue: number;
  status: CommissionStatus;
  calculatedAt: string;
  approvedAt?: string;
  paidAt?: string;
  notes?: string;
  staff?: SalonStaff;
  appointment?: Appointment;
}

export interface Payment {
  id: string;
  appointmentId: string;
  salonId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  referenceId?: string;
  notes?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationType =
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_CANCELLED'
  | 'BOOKING_RESCHEDULED'
  | 'APPOINTMENT_REMINDER'
  | 'SCHEDULE_UPDATED'
  | 'COMMISSION_PAID'
  | 'GENERAL';

export interface Notification {
  id: string;
  userId: string;
  salonId?: string;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface Review {
  id: string;
  appointmentId: string;
  customerId: string;
  salonId: string;
  staffId?: string;
  rating: number;
  comment?: string;
  isPublic?: boolean;
  isPublished?: boolean;
  ownerReply?: string;
  ownerRepliedAt?: string;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  staff?: SalonStaff;
  appointment?: Appointment;
}

export interface CommissionRule {
  id: string;
  salonId: string;
  staffId?: string;
  serviceId?: string;
  type: 'PERCENTAGE' | 'FIXED';
  value: number;
  isActive: boolean;
  createdAt: string;
  staff?: SalonStaff;
  service?: Service;
}

export interface CommissionRecord {
  id: string;
  appointmentId: string;
  staffId: string;
  salonId: string;
  serviceAmount: number;
  commissionRate: number;
  commissionAmount: number;
  salonRevenue: number;
  status: 'PENDING' | 'APPROVED' | 'PAID';
  calculatedAt: string;
  approvedAt?: string;
  paidAt?: string;
  staff?: SalonStaff;
  appointment?: Appointment;
}

export interface DashboardStats {
  totalRevenue: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  cancelledAppointments: number;
  totalCustomers: number;
  activeStaff: number;
  totalCommissions: number;
  revenueGrowth: number;
  appointmentGrowth: number;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  appointments: number;
  commissions: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  message?: string;
  data: T[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ApiError {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}
