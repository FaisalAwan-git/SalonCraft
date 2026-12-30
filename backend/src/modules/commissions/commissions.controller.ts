import { Request, Response } from 'express';
import { CommissionsService } from './commissions.service';
import { logger } from '../../utils/logger';

const commissionsService = new CommissionsService();

export class CommissionsController {
  /**
   * GET /salons/:salonId/commissions
   * List commission records for a salon with optional filters
   */
  async getCommissions(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { staffId, status, from, to, page = 1, limit = 20 } = req.query as Record<string, string>;

      const result = await commissionsService.listCommissions({
        salonId,
        staffId,
        status: status as any,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
        page: Number(page),
        limit: Number(limit),
      });

      res.json({
        success: true,
        data: result.commissions,
        pagination: result.pagination,
      });
    } catch (err) {
      logger.error('getCommissions error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch commissions' });
    }
  }

  /**
   * GET /salons/:salonId/commissions/summary
   * Aggregated summary (totals by staff, period breakdowns)
   */
  async getSummary(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { staffId, period = 'monthly', from, to } = req.query as Record<string, string>;

      const summary = await commissionsService.getSummary({
        salonId,
        staffId,
        period: period as any,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
      });

      res.json({ success: true, data: summary });
    } catch (err) {
      logger.error('getCommissionSummary error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch commission summary' });
    }
  }

  /**
   * GET /salons/:salonId/commissions/staff/:staffUserId
   * Get commissions for a specific staff member (accessible by that staff member)
   */
  async getMyCommissions(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, staffUserId } = req.params;
      const { status, from, to, page = '1', limit = '20' } = req.query as Record<string, string>;

      // Staff can only view their own; owners can view any
      const requestingUserId = req.user!.userId;
      const requestingRole = req.user!.role;

      if (requestingRole === 'STAFF' && requestingUserId !== staffUserId) {
        res.status(403).json({ success: false, message: 'Access denied' });
        return;
      }

      const result = await commissionsService.listCommissions({
        salonId,
        staffId: staffUserId,
        status: status as any,
        from: from ? new Date(from) : undefined,
        to: to ? new Date(to) : undefined,
        page: Number(page),
        limit: Number(limit),
      });

      res.json({
        success: true,
        data: result.commissions,
        pagination: result.pagination,
      });
    } catch (err) {
      logger.error('getMyCommissions error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch commissions' });
    }
  }

  /**
   * PATCH /salons/:salonId/commissions/:commissionId/approve
   * Approve a pending commission record
   */
  async approveCommission(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, commissionId } = req.params;

      const record = await commissionsService.approveCommission({ salonId, commissionId });

      res.json({
        success: true,
        message: 'Commission approved',
        data: record,
      });
    } catch (err: any) {
      logger.error('approveCommission error', err);
      const status = err.message?.includes('not found') ? 404 : err.message?.includes('already') ? 409 : 500;
      res.status(status).json({ success: false, message: err.message || 'Failed to approve commission' });
    }
  }

  /**
   * PATCH /salons/:salonId/commissions/:commissionId/pay
   * Mark an approved commission as paid
   */
  async markPaid(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, commissionId } = req.params;
      const { paidAt, notes } = req.body;

      const record = await commissionsService.markPaid({
        salonId,
        commissionId,
        paidAt: paidAt ? new Date(paidAt) : new Date(),
        notes,
      });

      res.json({
        success: true,
        message: 'Commission marked as paid',
        data: record,
      });
    } catch (err: any) {
      logger.error('markPaid error', err);
      const status = err.message?.includes('not found') ? 404 : err.message?.includes('must be') ? 400 : 500;
      res.status(status).json({ success: false, message: err.message || 'Failed to mark paid' });
    }
  }

  /**
   * POST /salons/:salonId/commissions/bulk-approve
   * Approve multiple commissions at once
   */
  async bulkApprove(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { commissionIds } = req.body;

      const result = await commissionsService.bulkApprove({ salonId, commissionIds });

      res.json({
        success: true,
        message: `${result.approved} commissions approved`,
        data: result,
      });
    } catch (err) {
      logger.error('bulkApprove error', err);
      res.status(500).json({ success: false, message: 'Failed to bulk approve commissions' });
    }
  }

  /**
   * GET /salons/:salonId/commissions/rules
   * Get commission rules for a salon
   */
  async getRules(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const rules = await commissionsService.getRules(salonId);
      res.json({ success: true, data: rules });
    } catch (err) {
      logger.error('getRules error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch commission rules' });
    }
  }

  /**
   * POST /salons/:salonId/commissions/rules
   * Create or update a commission rule
   */
  async upsertRule(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const rule = await commissionsService.upsertRule(salonId, req.body);
      res.status(201).json({ success: true, data: rule });
    } catch (err: any) {
      logger.error('upsertRule error', err);
      res.status(400).json({ success: false, message: err.message || 'Failed to save rule' });
    }
  }

  /**
   * DELETE /salons/:salonId/commissions/rules/:ruleId
   * Delete a commission rule
   */
  async deleteRule(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, ruleId } = req.params;
      await commissionsService.deleteRule(salonId, ruleId);
      res.json({ success: true, message: 'Rule deleted' });
    } catch (err: any) {
      logger.error('deleteRule error', err);
      res.status(404).json({ success: false, message: err.message || 'Rule not found' });
    }
  }
}
