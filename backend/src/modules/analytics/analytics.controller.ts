import { Response, NextFunction } from 'express';
import { analyticsService } from './analytics.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class AnalyticsController {
  async getOwnerDashboard(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await analyticsService.getOwnerDashboard(req.params.salonId, req.user!.userId, req.user!.role, days);
      sendSuccess(res, data, 'Dashboard data retrieved');
    } catch (e) { next(e); }
  }

  async getRevenueChart(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await analyticsService.getRevenueChart(req.params.salonId, req.user!.userId, req.user!.role, days);
      sendSuccess(res, data, 'Revenue chart data retrieved');
    } catch (e) { next(e); }
  }

  async getTopServices(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 5;
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await analyticsService.getTopServices(req.params.salonId, req.user!.userId, req.user!.role, days, limit);
      sendSuccess(res, data, 'Top services retrieved');
    } catch (e) { next(e); }
  }

  async getStaffPerformance(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const days = req.query.days ? Number(req.query.days) : 30;
      const data = await analyticsService.getStaffPerformance(req.params.salonId, req.user!.userId, req.user!.role, days);
      sendSuccess(res, data, 'Staff performance retrieved');
    } catch (e) { next(e); }
  }
}

export const analyticsController = new AnalyticsController();
