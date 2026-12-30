import apiClient from './api.client';
import type { ApiResponse, PaginatedResponse, Salon, Service, Appointment, SalonStaff, Notification } from '../types';

// =====================
// Salon API
// =====================
export const salonApi = {
  list: (params?: Record<string, any>) =>
    apiClient.get<ApiResponse<{ items: Salon[]; pagination: PaginatedResponse<Salon>['pagination'] }>>('/salons', { params }),

  getById: (salonId: string) =>
    apiClient.get<ApiResponse<Salon>>(`/salons/${salonId}`),

  getBySlug: (slug: string) =>
    apiClient.get<ApiResponse<Salon>>(`/salons/${slug}`),

  getMySalons: () =>
    apiClient.get<ApiResponse<Salon[]>>('/salons/owner/my-salons'),

  create: (data: Partial<Salon>) =>
    apiClient.post<ApiResponse<Salon>>('/salons', data),

  update: (salonId: string, data: Partial<Salon>) =>
    apiClient.patch<ApiResponse<Salon>>(`/salons/${salonId}`, data),

  getManage: (salonId: string) =>
    apiClient.get<ApiResponse<Salon>>(`/salons/${salonId}/manage`),
};

// =====================
// Services API
// =====================
export const servicesApi = {
  list: (salonId: string, params?: Record<string, any>) =>
    apiClient.get<ApiResponse<Service[]>>(`/salons/${salonId}/services`, { params }),

  getGrouped: (salonId: string) =>
    apiClient.get<ApiResponse<Record<string, Service[]>>>(`/salons/${salonId}/services/grouped`),

  create: (salonId: string, data: Partial<Service>) =>
    apiClient.post<ApiResponse<Service>>(`/salons/${salonId}/services`, data),

  update: (salonId: string, serviceId: string, data: Partial<Service>) =>
    apiClient.patch<ApiResponse<Service>>(`/salons/${salonId}/services/${serviceId}`, data),

  delete: (salonId: string, serviceId: string) =>
    apiClient.delete<ApiResponse<null>>(`/salons/${salonId}/services/${serviceId}`),
};

// =====================
// Staff API
// =====================
export const staffApi = {
  getMyDashboard: (salonId: string) =>
    apiClient.get<ApiResponse<unknown>>(`/salons/${salonId}/staff/me/dashboard`),

  list: (salonId: string, params?: Record<string, any>) =>
    apiClient.get<ApiResponse<SalonStaff[]>>(`/salons/${salonId}/staff`, { params }),

  getById: (salonId: string, staffId: string) =>
    apiClient.get<ApiResponse<SalonStaff>>(`/salons/${salonId}/staff/${staffId}`),

  add: (salonId: string, data: Record<string, unknown>) =>
    apiClient.post<ApiResponse<SalonStaff>>(`/salons/${salonId}/staff`, data),

  update: (salonId: string, staffId: string, data: Record<string, unknown>) =>
    apiClient.patch<ApiResponse<SalonStaff>>(`/salons/${salonId}/staff/${staffId}`, data),

  deactivate: (salonId: string, staffId: string) =>
    apiClient.delete<ApiResponse<null>>(`/salons/${salonId}/staff/${staffId}`),

  setSchedule: (salonId: string, staffId: string, schedules: unknown[]) =>
    apiClient.put<ApiResponse<unknown>>(`/salons/${salonId}/staff/${staffId}/schedule`, { schedules }),

  assignServices: (salonId: string, staffId: string, serviceIds: string[]) =>
    apiClient.put<ApiResponse<unknown>>(`/salons/${salonId}/staff/${staffId}/services`, { serviceIds }),
};

// =====================
// Appointments API
// =====================
export const appointmentsApi = {
  /** Get available booking slots */
  getSlots: (salonId: string, params: { staffId: string; serviceId?: string; serviceIds?: string; date: string }) =>
    apiClient.get<ApiResponse<{ slots: { startTime: string; endTime: string; available: boolean }[]; serviceDuration: number }>>('/appointments/slots', { params: { salonId, ...params } }),

  /** Book a new appointment */
  book: (data: {
    salonId: string;
    serviceId?: string;
    serviceIds?: string[];
    staffId: string;
    startTime: string;
    notes?: string;
  }) =>
    apiClient.post<ApiResponse<Appointment>>('/appointments', data),

  /** Customer: get own appointments */
  getMy: (params?: Record<string, string>) =>
    apiClient.get<PaginatedResponse<Appointment>>('/appointments/my', { params }),

  /** Owner/Staff: list all appointments for a salon */
  list: (salonId: string, params?: Record<string, any>) =>
    apiClient.get<ApiResponse<{ items: Appointment[]; pagination: PaginatedResponse<Appointment>['pagination'] }>>(`/appointments/salon/${salonId}`, { params }),

  /** Update appointment status */
  updateStatus: (salonId: string, appointmentId: string, status: string, cancelReason?: string) =>
    apiClient.patch<ApiResponse<Appointment>>(`/appointments/salon/${salonId}/${appointmentId}/status`, { status, cancelReason }),

  /** Cancel an appointment */
  cancel: (appointmentId: string, reason?: string) =>
    apiClient.patch<ApiResponse<Appointment>>(`/appointments/${appointmentId}/cancel`, { reason }),

  /** Reschedule */
  reschedule: (appointmentId: string, startTime: string) =>
    apiClient.patch<ApiResponse<Appointment>>(`/appointments/${appointmentId}/reschedule`, { startTime }),
};

// =====================
// Analytics API
// =====================
export const analyticsApi = {
  getDashboard: (salonId: string, days = 30) =>
    apiClient.get<ApiResponse<unknown>>(`/salons/${salonId}/analytics/dashboard`, { params: { days } }),

  getRevenueChart: (salonId: string, days?: number) =>
    apiClient.get<ApiResponse<unknown[]>>(`/salons/${salonId}/analytics/revenue-chart`, { params: { days } }),

  getTopServices: (salonId: string, limit?: number, days = 30) =>
    apiClient.get<ApiResponse<unknown[]>>(`/salons/${salonId}/analytics/top-services`, { params: { limit, days } }),

  getStaffPerformance: (salonId: string, days?: number) =>
    apiClient.get<ApiResponse<unknown[]>>(`/salons/${salonId}/analytics/staff-performance`, { params: { days } }),
};

// =====================
// Notifications API
// =====================
export const notificationsApi = {
  getAll: (params?: Record<string, string>) =>
    apiClient.get<ApiResponse<Notification[]>>('/notifications', { params }),

  getUnreadCount: () =>
    apiClient.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count'),

  markRead: (notificationId: string) =>
    apiClient.patch<ApiResponse<null>>(`/notifications/${notificationId}/read`),

  markAllRead: () =>
    apiClient.patch<ApiResponse<null>>('/notifications/read-all'),

  delete: (notificationId: string) =>
    apiClient.delete<ApiResponse<null>>(`/notifications/${notificationId}`),
};

// =====================
// AI API
// =====================
export const aiApi = {
  chat: (message: string, salonId?: string, history?: unknown[]) =>
    apiClient.post<ApiResponse<{ message: string; timestamp: string }>>('/ai/chat', {
      message,
      salonId,
      conversationHistory: history || [],
    }),

  getRecommendations: (salonId: string) =>
    apiClient.get<ApiResponse<unknown>>(`/ai/recommendations/${salonId}`),
};

// =====================
// Reviews API
// =====================
export const reviewsApi = {
  getSalonReviews: (salonId: string, params?: Record<string, any>) =>
    apiClient.get<ApiResponse<unknown>>(`/salons/${salonId}/reviews`, { params }),

  createReview: (salonId: string, data: { appointmentId: string; rating: number; comment?: string }) =>
    apiClient.post<ApiResponse<unknown>>(`/salons/${salonId}/reviews`, data),

  getMyReviews: (salonId: string) =>
    apiClient.get<ApiResponse<unknown[]>>(`/salons/${salonId}/reviews/my`),
};

// =====================
// Payments API
// =====================
export const paymentsApi = {
  list: (salonId: string, params?: Record<string, any>) =>
    apiClient.get<PaginatedResponse<unknown>>(`/salons/${salonId}/payments`, { params }),

  record: (salonId: string, data: {
    appointmentId: string;
    amount: number;
    method: string;
    transactionRef?: string;
    notes?: string;
  }) =>
    apiClient.post<ApiResponse<unknown>>(`/salons/${salonId}/payments`, data),

  getSummary: (salonId: string, period?: string) =>
    apiClient.get<ApiResponse<unknown>>(`/salons/${salonId}/payments/summary`, { params: { period } }),

  refund: (salonId: string, paymentId: string, reason?: string) =>
    apiClient.post<ApiResponse<unknown>>(`/salons/${salonId}/payments/${paymentId}/refund`, { reason }),
};
