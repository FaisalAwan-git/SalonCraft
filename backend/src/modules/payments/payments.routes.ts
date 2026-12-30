import { Router } from 'express';
import { PaymentsController } from './payments.controller';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { recordPaymentSchema, getPaymentsSchema, refundPaymentSchema } from './payments.schema';

const router = Router({ mergeParams: true });
const ctrl = new PaymentsController();

router.use(authenticate);

// List all payments for a salon
router.get(
  '/',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(getPaymentsSchema),
  ctrl.listPayments.bind(ctrl),
);

// Payment summary (dashboard widget)
router.get(
  '/summary',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.getSummary.bind(ctrl),
);

// Get specific payment
router.get(
  '/:paymentId',
  requireRole('OWNER', 'SUPER_ADMIN'),
  ctrl.getPaymentById.bind(ctrl),
);

// Record a new payment
router.post(
  '/',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(recordPaymentSchema),
  ctrl.recordPayment.bind(ctrl),
);

// Refund a payment
router.post(
  '/:paymentId/refund',
  requireRole('OWNER', 'SUPER_ADMIN'),
  validate(refundPaymentSchema),
  ctrl.refundPayment.bind(ctrl),
);

export default router;
