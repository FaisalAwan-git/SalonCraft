import { Response, NextFunction } from 'express';
import { servicesService } from './services.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class ServicesController {
  async createService(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const service = await servicesService.createService(req.params.salonId, req.user!.userId, req.body);
      sendSuccess(res, service, 'Service created successfully', 201);
    } catch (e) { next(e); }
  }

  async getSalonServices(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const includeInactive = req.query.all === 'true';
      const services = await servicesService.getSalonServices(req.params.salonId, includeInactive);
      sendSuccess(res, services, 'Services retrieved successfully');
    } catch (e) { next(e); }
  }

  async getServiceById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const service = await servicesService.getServiceById(req.params.salonId, req.params.serviceId);
      sendSuccess(res, service, 'Service retrieved successfully');
    } catch (e) { next(e); }
  }

  async updateService(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const service = await servicesService.updateService(req.params.salonId, req.params.serviceId, req.user!.userId, req.body);
      sendSuccess(res, service, 'Service updated successfully');
    } catch (e) { next(e); }
  }

  async deleteService(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      await servicesService.deleteService(req.params.salonId, req.params.serviceId, req.user!.userId);
      sendSuccess(res, null, 'Service deactivated successfully');
    } catch (e) { next(e); }
  }

  async getServicesByCategory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const grouped = await servicesService.getServicesByCategory(req.params.salonId);
      sendSuccess(res, grouped, 'Services by category retrieved');
    } catch (e) { next(e); }
  }
}

export const servicesController = new ServicesController();
