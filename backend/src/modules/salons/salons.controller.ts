import { Response, NextFunction } from 'express';
import { salonsService } from './salons.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class SalonsController {
  async createSalon(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const salon = await salonsService.createSalon(req.user!.userId, req.body);
      sendSuccess(res, salon, 'Salon created successfully', 201);
    } catch (e) { next(e); }
  }

  async getPublicSalons(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { search, city, sortBy, page, limit } = req.query as Record<string, string>;
      const result = await salonsService.getPublicSalons({
        search, city, sortBy,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 10,
      });
      sendSuccess(res, result, 'Salons retrieved successfully');
    } catch (e) { next(e); }
  }

  async getSalonBySlug(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const salon = await salonsService.getSalonBySlug(req.params.slug);
      sendSuccess(res, salon, 'Salon retrieved successfully');
    } catch (e) { next(e); }
  }

  async getOwnerSalons(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const salons = await salonsService.getOwnerSalons(req.user!.userId);
      sendSuccess(res, salons, 'Your salons retrieved successfully');
    } catch (e) { next(e); }
  }

  async getSalonById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const salon = await salonsService.getSalonById(req.params.salonId, req.user!);
      sendSuccess(res, salon, 'Salon retrieved successfully');
    } catch (e) { next(e); }
  }

  async updateSalon(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const salon = await salonsService.updateSalon(req.params.salonId, req.user!.userId, req.body);
      sendSuccess(res, salon, 'Salon updated successfully');
    } catch (e) { next(e); }
  }
}

export const salonsController = new SalonsController();
