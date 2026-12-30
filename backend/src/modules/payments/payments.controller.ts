import { Request, Response } from 'express';
import { PaymentsService } from './payments.service';
import { logger } from '../../utils/logger';

const paymentsService = new PaymentsService();

export class PaymentsController {
  async recordPayment(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const payment = await paymentsService.recordPayment(salonId, req.body);
      res.status(201).json({ success: true, message: 'Payment recorded', data: payment });
    } catch (err: any) {
      logger.error('recordPayment error', err);
      const status = err.message?.includes('not found') ? 404 : err.message?.includes('already') ? 409 : 400;
      res.status(status).json({ success: false, message: err.message || 'Failed to record payment' });
    }
  }

  async listPayments(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { appointmentId, method, status, from, to, page = '1', limit = '20' } = req.query as Record<string, string>;
      const result = await paymentsService.listPayments(salonId, {
        appointmentId,
        method,
        status,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
        page: Number(page),
        limit: Number(limit),
      });
      res.json({ success: true, data: result.payments, pagination: result.pagination });
    } catch (err) {
      logger.error('listPayments error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch payments' });
    }
  }

  async getPaymentById(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, paymentId } = req.params;
      const payment = await paymentsService.getPaymentById(salonId, paymentId);
      res.json({ success: true, data: payment });
    } catch (err: any) {
      logger.error('getPaymentById error', err);
      res.status(404).json({ success: false, message: err.message || 'Payment not found' });
    }
  }

  async refundPayment(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, paymentId } = req.params;
      const payment = await paymentsService.refundPayment(salonId, paymentId, req.body);
      res.json({ success: true, message: 'Payment refunded', data: payment });
    } catch (err: any) {
      logger.error('refundPayment error', err);
      const status = err.message?.includes('not found') ? 404 : 400;
      res.status(status).json({ success: false, message: err.message || 'Failed to refund payment' });
    }
  }

  async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { period = 'monthly' } = req.query as { period: string };
      const summary = await paymentsService.getPaymentSummary(salonId, period as any);
      res.json({ success: true, data: summary });
    } catch (err) {
      logger.error('getPaymentSummary error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch payment summary' });
    }
  }
}
