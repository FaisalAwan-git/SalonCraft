import { z } from 'zod';

export const getCommissionsSchema = z.object({
  query: z.object({
    staffId: z.string().uuid().optional(),
    status: z.enum(['PENDING', 'APPROVED', 'PAID']).optional(),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});

export const approveCommissionSchema = z.object({
  params: z.object({
    salonId: z.string().uuid(),
    commissionId: z.string().uuid(),
  }),
});

export const markPaidSchema = z.object({
  params: z.object({
    salonId: z.string().uuid(),
    commissionId: z.string().uuid(),
  }),
  body: z.object({
    paidAt: z.string().datetime().optional(),
    notes: z.string().max(500).optional(),
  }),
});

export const bulkApproveSchema = z.object({
  body: z.object({
    commissionIds: z.array(z.string().uuid()).min(1).max(100),
  }),
});

export const commissionSummarySchema = z.object({
  query: z.object({
    staffId: z.string().uuid().optional(),
    period: z.enum(['daily', 'weekly', 'monthly', 'custom']).default('monthly'),
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
  }),
});
