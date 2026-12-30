import { Router } from 'express';
import { aiController } from './ai.controller';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { aiChatSchema } from './ai.schema';
import rateLimit from 'express-rate-limit';

// Stricter rate limit for AI endpoint (expensive API calls)
const aiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20,
  message: { success: false, message: 'Too many AI requests. Please wait a moment.' },
});

const router = Router();

router.post('/chat', aiRateLimit, validate(aiChatSchema), aiController.chat.bind(aiController));
router.get('/recommendations/:salonId', authenticate, aiController.getRecommendations.bind(aiController));

export default router;
