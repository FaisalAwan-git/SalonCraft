import type { NotificationType } from '@prisma/client';
import { prisma } from '../../config/database';

export class NotificationsService {
  /**
   * Create a notification for a user. Called internally by other services.
   */
  async createNotification(data: {
    userId: string;
    salonId?: string;
    type: NotificationType;
    title: string;
    message: string;
    metadata?: Record<string, any>;
  }) {
    return prisma.notification.create({
      data: {
        userId: data.userId,
        salonId: data.salonId,
        type: data.type,
        title: data.title,
        message: data.message,
        metadata: data.metadata ?? {},
        isRead: false,
      },
    });
  }

  /**
   * Get paginated notifications for the authenticated user
   */
  async getUserNotifications(userId: string, params: {
    unreadOnly?: boolean;
    page: number;
    limit: number;
  }) {
    const { unreadOnly, page, limit } = params;
    const where: any = { userId };
    if (unreadOnly) where.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      notifications,
      unreadCount,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Mark a specific notification as read
   */
  async markAsRead(userId: string, notificationId: string) {
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!notification) throw new Error('Notification not found');

    return prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true, readAt: new Date() },
    });
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string) {
    const result = await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
    return { updated: result.count };
  }

  /**
   * Delete a specific notification
   */
  async deleteNotification(userId: string, notificationId: string) {
    const notification = await prisma.notification.findFirst({
      where: { id: notificationId, userId },
    });
    if (!notification) throw new Error('Notification not found');
    return prisma.notification.delete({ where: { id: notificationId } });
  }

  /**
   * Delete all read notifications for a user
   */
  async clearRead(userId: string) {
    const result = await prisma.notification.deleteMany({
      where: { userId, isRead: true },
    });
    return { deleted: result.count };
  }

  /**
   * Get unread count only (for badge)
   */
  async getUnreadCount(userId: string) {
    const count = await prisma.notification.count({ where: { userId, isRead: false } });
    return { unreadCount: count };
  }

  // ─── Notification Helpers ─────────────────────────────────────────────────

  async notifyBookingConfirmed(appointment: {
    id: string;
    customerId: string;
    salonId?: string;
    customerName: string;
    serviceName: string;
    staffName: string;
    startTime: Date;
    salonName: string;
  }) {
    const timeStr = appointment.startTime.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    await this.createNotification({
      userId: appointment.customerId,
      salonId: appointment.salonId,
      type: 'BOOKING_CONFIRMED',
      title: 'Booking Confirmed ✓',
      message: `Your appointment for ${appointment.serviceName} with ${appointment.staffName} at ${appointment.salonName} is confirmed for ${timeStr}.`,
      metadata: { appointmentId: appointment.id },
    });
  }

  async notifyBookingCancelled(appointment: {
    id: string;
    customerId: string;
    serviceName: string;
    startTime: Date;
    reason?: string;
  }) {
    const timeStr = appointment.startTime.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    await this.createNotification({
      userId: appointment.customerId,
      type: 'BOOKING_CANCELLED',
      title: 'Appointment Cancelled',
      message: `Your appointment for ${appointment.serviceName} on ${timeStr} has been cancelled.${
        appointment.reason ? ` Reason: ${appointment.reason}` : ''
      }`,
      metadata: { appointmentId: appointment.id },
    });
  }

  async notifyBookingRescheduled(appointment: {
    id: string;
    customerId: string;
    serviceName: string;
    newStartTime: Date;
  }) {
    const timeStr = appointment.newStartTime.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    await this.createNotification({
      userId: appointment.customerId,
      type: 'BOOKING_RESCHEDULED',
      title: 'Appointment Rescheduled',
      message: `Your ${appointment.serviceName} appointment has been rescheduled to ${timeStr}.`,
      metadata: { appointmentId: appointment.id },
    });
  }

  async notifyStaffNewAppointment(staffUserId: string, appointment: {
    id: string;
    salonId?: string;
    serviceName: string;
    customerName: string;
    startTime: Date;
  }) {
    const timeStr = appointment.startTime.toLocaleString('en-PK', {
      timeZone: 'Asia/Karachi',
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    await this.createNotification({
      userId: staffUserId,
      salonId: appointment.salonId,
      type: 'NEW_APPOINTMENT',
      title: 'New Appointment',
      message: `You have a new appointment: ${appointment.serviceName} with ${appointment.customerName} at ${timeStr}.`,
      metadata: { appointmentId: appointment.id },
    });
  }
}

export const notificationsService = new NotificationsService();
