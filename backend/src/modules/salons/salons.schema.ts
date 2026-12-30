import { z } from 'zod';

export const createSalonSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Salon name must be at least 2 characters').max(100).trim(),
    description: z.string().max(1000).optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    businessHours: z.record(z.object({
      isOpen: z.boolean(),
      openTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:mm format'),
      closeTime: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:mm format'),
    })).optional(),
  }),
});

export const updateSalonSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100).trim().optional(),
    description: z.string().max(1000).optional(),
    phone: z.string().optional(),
    email: z.string().email().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    businessHours: z.record(z.object({
      isOpen: z.boolean(),
      openTime: z.string().regex(/^\d{2}:\d{2}$/),
      closeTime: z.string().regex(/^\d{2}:\d{2}$/),
    })).optional(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({ salonId: z.string().uuid('Invalid salon ID') }),
});

export type CreateSalonInput = z.infer<typeof createSalonSchema>['body'];
export type UpdateSalonInput = z.infer<typeof updateSalonSchema>['body'];
