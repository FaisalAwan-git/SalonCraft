import { Router } from 'express';
import { NotificationsController } from './notifications.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();
const ctrl = new NotificationsController();

router.use(authenticate);

// GET /notifications — paginated list for current user
router.get('/', ctrl.getNotifications.bind(ctrl));

// GET /notifications/unread-count — badge count
router.get('/unread-count', ctrl.getUnreadCount.bind(ctrl));

// PATCH /notifications/read-all — mark all as read
router.patch('/read-all', ctrl.markAllAsRead.bind(ctrl));

// DELETE /notifications/clear-read — delete all read notifications
router.delete('/clear-read', ctrl.clearRead.bind(ctrl));

// PATCH /notifications/:notificationId/read — mark specific as read
router.patch('/:notificationId/read', ctrl.markAsRead.bind(ctrl));

// DELETE /notifications/:notificationId — delete specific notification
router.delete('/:notificationId', ctrl.deleteNotification.bind(ctrl));

export default router;
