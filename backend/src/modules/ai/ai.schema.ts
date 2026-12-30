import { z } from 'zod';

export const aiChatSchema = z.object({
  body: z.object({
    message: z.string().min(1, 'Message cannot be empty').max(1000, 'Message too long'),
    salonId: z.string().uuid().optional(),
    conversationHistory: z.array(z.object({
      role: z.enum(['user', 'model']),
      parts: z.array(z.object({ text: z.string() })),
    })).optional().default([]),
  }),
});

export type AiChatInput = z.infer<typeof aiChatSchema>['body'];
