import { Router } from 'express';
import { CommissionsController } from './commissions.controller';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import {
  getCommissionsSchema,
  approveCommissionSchema,
  markPaidSchema,
  bulkApproveSchema,
} from './commissions.schema';

const router = Router({ mergeParams: true }); // mergeParams gives us :salonId
const ctrl = new CommissionsController();

// All commission routes require authentication
router.use(authenticate);

// --- Read routes (owner, staff, super_admin) ---
router.get(
  '/',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(getCommissionsSchema),
  ctrl.getCommissions.bind(ctrl),
);

router.get(
  '/summary',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.getSummary.bind(ctrl),
);

router.get(
  '/staff/:staffUserId',
  requireRole('OWNER', 'SUPER_ADMIN', 'STAFF'),
  ctrl.getMyCommissions.bind(ctrl),
);

// --- Rule management (owner only) ---
router.get(
  '/rules',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.getRules.bind(ctrl),
);

router.post(
  '/rules',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.upsertRule.bind(ctrl),
);

router.delete(
  '/rules/:ruleId',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.deleteRule.bind(ctrl),
);

// --- Approval / payment actions (owner only) ---
router.post(
  '/bulk-approve',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(bulkApproveSchema),
  ctrl.bulkApprove.bind(ctrl),
);

router.patch(
  '/:commissionId/approve',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(approveCommissionSchema),
  ctrl.approveCommission.bind(ctrl),
);

router.patch(
  '/:commissionId/pay',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(markPaidSchema),
  ctrl.markPaid.bind(ctrl),
);

export default router;
