import { Router } from 'express';
import { analyticsController } from './analytics.controller';
import { authenticate, authorize } from '../../middleware/auth.middleware';

const router = Router({ mergeParams: true });

router.get('/dashboard',         authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), analyticsController.getOwnerDashboard.bind(analyticsController));
router.get('/revenue-chart',     authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), analyticsController.getRevenueChart.bind(analyticsController));
router.get('/top-services',      authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), analyticsController.getTopServices.bind(analyticsController));
router.get('/staff-performance', authenticate, authorize('SALON_OWNER', 'SUPER_ADMIN'), analyticsController.getStaffPerformance.bind(analyticsController));

export default router;
