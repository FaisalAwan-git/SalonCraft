import { z } from 'zod';

export const addStaffSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email required'),
    firstName: z.string().min(2).max(50).trim(),
    lastName: z.string().min(2).max(50).trim(),
    phone: z.string().optional(),
    staffRole: z.enum(['MANAGER', 'STYLIST', 'BARBER', 'ASSISTANT', 'RECEPTIONIST']).default('STYLIST'),
    commissionRate: z.number().min(0).max(100).default(0),
    bio: z.string().max(500).optional(),
  }),
  params: z.object({ salonId: z.string().uuid() }),
});

export const updateStaffSchema = z.object({
  body: z.object({
    staffRole: z.enum(['MANAGER', 'STYLIST', 'BARBER', 'ASSISTANT', 'RECEPTIONIST']).optional(),
    commissionRate: z.number().min(0).max(100).optional(),
    bio: z.string().max(500).optional(),
    isActive: z.boolean().optional(),
  }),
  params: z.object({ salonId: z.string().uuid(), staffId: z.string().uuid() }),
});

export const setScheduleSchema = z.object({
  body: z.object({
    schedules: z.array(z.object({
      dayOfWeek: z.enum(['MONDAY','TUESDAY','WEDNESDAY','THURSDAY','FRIDAY','SATURDAY','SUNDAY']),
      startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:mm format'),
      endTime:   z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:mm format'),
      isAvailable: z.boolean().default(true),
    })),
  }),
  params: z.object({ salonId: z.string().uuid(), staffId: z.string().uuid() }),
});

export type AddStaffInput    = z.infer<typeof addStaffSchema>['body'];
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>['body'];
export type SetScheduleInput = z.infer<typeof setScheduleSchema>['body'];
