import { Request, Response } from 'express';
import { NotificationsService } from './notifications.service';
import { logger } from '../../utils/logger';

const notificationsService = new NotificationsService();

export class NotificationsController {
  async getNotifications(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const { unreadOnly, page = '1', limit = '20' } = req.query as Record<string, string>;
      const result = await notificationsService.getUserNotifications(userId, {
        unreadOnly: unreadOnly === 'true',
        page: Number(page),
        limit: Number(limit),
      });
      res.json({ success: true, data: result.notifications, unreadCount: result.unreadCount, pagination: result.pagination });
    } catch (err) {
      logger.error('getNotifications error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
    }
  }

  async getUnreadCount(req: Request, res: Response): Promise<void> {
    try {
      const result = await notificationsService.getUnreadCount(req.user!.userId);
      res.json({ success: true, data: result });
    } catch (err) {
      logger.error('getUnreadCount error', err);
      res.status(500).json({ success: false, message: 'Failed to get unread count' });
    }
  }

  async markAsRead(req: Request, res: Response): Promise<void> {
    try {
      const notification = await notificationsService.markAsRead(req.user!.userId, req.params.notificationId);
      res.json({ success: true, data: notification });
    } catch (err: any) {
      logger.error('markAsRead error', err);
      res.status(404).json({ success: false, message: err.message || 'Notification not found' });
    }
  }

  async markAllAsRead(req: Request, res: Response): Promise<void> {
    try {
      const result = await notificationsService.markAllAsRead(req.user!.userId);
      res.json({ success: true, message: `${result.updated} notifications marked as read`, data: result });
    } catch (err) {
      logger.error('markAllAsRead error', err);
      res.status(500).json({ success: false, message: 'Failed to mark notifications as read' });
    }
  }

  async deleteNotification(req: Request, res: Response): Promise<void> {
    try {
      await notificationsService.deleteNotification(req.user!.userId, req.params.notificationId);
      res.json({ success: true, message: 'Notification deleted' });
    } catch (err: any) {
      logger.error('deleteNotification error', err);
      res.status(404).json({ success: false, message: err.message || 'Notification not found' });
    }
  }

  async clearRead(req: Request, res: Response): Promise<void> {
    try {
      const result = await notificationsService.clearRead(req.user!.userId);
      res.json({ success: true, message: `${result.deleted} read notifications cleared`, data: result });
    } catch (err) {
      logger.error('clearRead error', err);
      res.status(500).json({ success: false, message: 'Failed to clear notifications' });
    }
  }
}
