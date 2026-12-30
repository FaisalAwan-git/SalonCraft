import { Response, NextFunction } from 'express';
import { staffService } from './staff.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class StaffController {
  async addStaff(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const staff = await staffService.addStaffMember(req.params.salonId, req.user!.userId, req.body);
      sendSuccess(res, staff, 'Staff member added successfully', 201);
    } catch (e) { next(e); }
  }

  async getSalonStaff(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const includeInactive = req.query.all === 'true';
      const staff = await staffService.getSalonStaff(req.params.salonId, includeInactive);
      sendSuccess(res, staff, 'Staff retrieved successfully');
    } catch (e) { next(e); }
  }

  async getStaffById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const staff = await staffService.getStaffById(req.params.salonId, req.params.staffId);
      sendSuccess(res, staff, 'Staff member retrieved');
    } catch (e) { next(e); }
  }

  async updateStaff(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const staff = await staffService.updateStaff(req.params.salonId, req.params.staffId, req.user!.userId, req.body);
      sendSuccess(res, staff, 'Staff member updated');
    } catch (e) { next(e); }
  }

  async removeStaff(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await staffService.removeStaff(req.params.salonId, req.params.staffId, req.user!.userId);
      sendSuccess(res, null, 'Staff member removed');
    } catch (e) { next(e); }
  }

  async setSchedule(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const schedules = await staffService.setSchedule(req.params.salonId, req.params.staffId, req.user!.userId, req.body);
      sendSuccess(res, schedules, 'Schedule updated successfully');
    } catch (e) { next(e); }
  }

  async assignServices(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await staffService.assignServices(req.params.salonId, req.params.staffId, req.user!.userId, req.body.serviceIds);
      sendSuccess(res, result, 'Services assigned successfully');
    } catch (e) { next(e); }
  }

  async getMyDashboard(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const dashboard = await staffService.getMyDashboard(req.user!.userId);
      sendSuccess(res, dashboard, 'Dashboard retrieved');
    } catch (e) { next(e); }
  }
}

export const staffController = new StaffController();
