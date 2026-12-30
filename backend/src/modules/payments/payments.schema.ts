import { z } from 'zod';

export const recordPaymentSchema = z.object({
  body: z.object({
    appointmentId: z.string().uuid(),
    amount: z.number().positive('Amount must be positive'),
    method: z.enum(['CASH', 'CARD', 'ONLINE', 'BANK_TRANSFER']),
    transactionRef: z.string().max(255).optional(),
    notes: z.string().max(500).optional(),
    paidAt: z.string().datetime().optional(),
  }),
});

export const getPaymentsSchema = z.object({
  query: z.object({
    appointmentId: z.string().uuid().optional(),
    method: z.enum(['CASH', 'CARD', 'ONLINE', 'BANK_TRANSFER']).optional(),
    status: z.enum(['PENDING', 'COMPLETED', 'REFUNDED', 'FAILED']).optional(),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});

export const refundPaymentSchema = z.object({
  params: z.object({ salonId: z.string().uuid(), paymentId: z.string().uuid() }),
  body: z.object({
    reason: z.string().max(500).optional(),
    refundAmount: z.number().positive().optional(),
  }),
});
