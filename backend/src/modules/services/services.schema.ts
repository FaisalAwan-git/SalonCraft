import { z } from 'zod';

export const createServiceSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Service name required').max(100).trim(),
    description: z.string().max(500).optional(),
    price: z.number().positive('Price must be greater than 0'),
    durationMinutes: z.number().int().min(5, 'Duration must be at least 5 minutes').max(480),
    category: z.string().max(50).optional(),
  }),
  params: z.object({ salonId: z.string().uuid() }),
});

export const updateServiceSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).trim().optional(),
    description: z.string().max(500).optional(),
    price: z.number().positive().optional(),
    durationMinutes: z.number().int().min(5).max(480).optional(),
    category: z.string().max(50).optional(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({ salonId: z.string().uuid(), serviceId: z.string().uuid() }),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>['body'];
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>['body'];
