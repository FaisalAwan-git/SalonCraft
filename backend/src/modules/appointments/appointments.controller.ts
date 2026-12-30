import { Response, NextFunction } from 'express';
import { appointmentsService } from './appointments.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class AppointmentsController {
  async createAppointment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const appointment = await appointmentsService.createAppointment(req.user!.userId, req.body);
      sendSuccess(res, appointment, 'Appointment booked successfully', 201);
    } catch (e) { next(e); }
  }

  async getAvailableSlots(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { salonId, staffId, serviceId, serviceIds, date } = req.query as Record<string, string>;
      const slots = await appointmentsService.getAvailableSlots({ salonId, staffId, serviceId, serviceIds, date });
      sendSuccess(res, slots, 'Available slots retrieved');
    } catch (e) { next(e); }
  }

  async getMyAppointments(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, page, limit } = req.query as Record<string, string>;
      const result = await appointmentsService.getCustomerAppointments(req.user!.userId, {
        status, page: page ? Number(page) : 1, limit: limit ? Number(limit) : 10,
      });
      sendSuccess(res, result, 'Your appointments retrieved');
    } catch (e) { next(e); }
  }

  async getSalonAppointments(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { status, staffId, date, page, limit } = req.query as Record<string, string>;
      const result = await appointmentsService.getSalonAppointments(req.params.salonId, {
        status, staffId, date,
        page: page ? Number(page) : 1,
        limit: limit ? Number(limit) : 20,
      });
      sendSuccess(res, result, 'Appointments retrieved');
    } catch (e) { next(e); }
  }

  async updateStatus(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const appointment = await appointmentsService.updateAppointmentStatus(
        req.params.appointmentId, req.params.salonId, req.body,
      );
      sendSuccess(res, appointment, 'Appointment status updated');
    } catch (e) { next(e); }
  }

  async cancelMyAppointment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const appointment = await appointmentsService.cancelByCustomer(
        req.params.appointmentId, req.user!.userId, req.body.reason,
      );
      sendSuccess(res, appointment, 'Appointment cancelled successfully');
    } catch (e) { next(e); }
  }
}

export const appointmentsController = new AppointmentsController();
