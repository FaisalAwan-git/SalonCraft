import { z } from 'zod';

export const createAppointmentSchema = z.object({
  body: z.object({
    salonId: z.string().uuid('Invalid salon ID'),
    staffId: z.string().uuid('Invalid staff ID'),
    serviceId: z.string().uuid('Invalid service ID').optional(),
    serviceIds: z.array(z.string().uuid('Invalid service ID')).min(1).max(10).optional(),
    startTime: z.string().datetime('Invalid datetime format — use ISO 8601'),
    notes: z.string().max(500).optional(),
  }).refine((body) => !!body.serviceId || !!body.serviceIds?.length, 'Select at least one service'),
});

export const updateAppointmentStatusSchema = z.object({
  body: z.object({
    status: z.enum(['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW']),
    cancelReason: z.string().max(255).optional(),
  }),
  params: z.object({ appointmentId: z.string().uuid() }),
});

export const getAvailableSlotsSchema = z.object({
  query: z.object({
    salonId: z.string().uuid('Invalid salon ID'),
    staffId: z.string().uuid('Invalid staff ID'),
    serviceId: z.string().uuid('Invalid service ID').optional(),
    serviceIds: z.string().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  }).refine((query) => !!query.serviceId || !!query.serviceIds, 'Select at least one service'),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>['body'];
export type UpdateAppointmentStatusInput = z.infer<typeof updateAppointmentStatusSchema>['body'];
