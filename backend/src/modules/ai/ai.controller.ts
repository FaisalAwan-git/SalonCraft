import { Response, NextFunction } from 'express';
import { aiService } from './ai.service';
import { sendSuccess } from '../../middleware/errorHandler';
import { AuthRequest } from '../../types';

export class AiController {
  async chat(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const result = await aiService.chat(req.body);
      sendSuccess(res, result, 'AI response generated');
    } catch (e) { next(e); }
  }

  async getRecommendations(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { salonId } = req.params;
      const result = await aiService.getServiceRecommendations(req.user!.userId, salonId);
      sendSuccess(res, result, 'Recommendations generated');
    } catch (e) { next(e); }
  }
}

export const aiController = new AiController();
