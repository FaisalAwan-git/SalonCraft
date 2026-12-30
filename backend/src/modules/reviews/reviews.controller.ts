import { Request, Response } from 'express';
import { ReviewsService } from './reviews.service';
import { logger } from '../../utils/logger';

const reviewsService = new ReviewsService();

export class ReviewsController {
  async createReview(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.user!.userId;
      const { salonId } = req.params;
      const review = await reviewsService.createReview(customerId, { ...req.body, salonId });
      res.status(201).json({ success: true, message: 'Review submitted', data: review });
    } catch (err: any) {
      logger.error('createReview error', err);
      const status = err.message?.includes('already') ? 409 : err.message?.includes('not found') ? 404 : 400;
      res.status(status).json({ success: false, message: err.message || 'Failed to submit review' });
    }
  }

  async getSalonReviews(req: Request, res: Response): Promise<void> {
    try {
      const { salonId } = req.params;
      const { rating, staffId, page = '1', limit = '10' } = req.query as Record<string, string>;
      const result = await reviewsService.getSalonReviews(salonId, {
        rating: rating ? Number(rating) : undefined,
        staffId,
        page: Number(page),
        limit: Number(limit),
      });
      res.json({ success: true, data: result });
    } catch (err) {
      logger.error('getSalonReviews error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch reviews' });
    }
  }

  async getMyReviews(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.user!.userId;
      const { page = '1', limit = '10' } = req.query as Record<string, string>;
      const result = await reviewsService.getCustomerReviews(customerId, { page: Number(page), limit: Number(limit) });
      res.json({ success: true, data: result.reviews, pagination: result.pagination });
    } catch (err) {
      logger.error('getMyReviews error', err);
      res.status(500).json({ success: false, message: 'Failed to fetch reviews' });
    }
  }

  async togglePublished(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, reviewId } = req.params;
      const review = await reviewsService.togglePublished(salonId, reviewId);
      res.json({ success: true, data: review });
    } catch (err: any) {
      logger.error('togglePublished error', err);
      res.status(404).json({ success: false, message: err.message || 'Review not found' });
    }
  }

  async replyToReview(req: Request, res: Response): Promise<void> {
    try {
      const { salonId, reviewId } = req.params;
      const { reply } = req.body;
      if (!reply?.trim()) {
        res.status(400).json({ success: false, message: 'Reply text is required' });
        return;
      }
      const review = await reviewsService.replyToReview(salonId, reviewId, reply);
      res.json({ success: true, data: review });
    } catch (err: any) {
      logger.error('replyToReview error', err);
      res.status(404).json({ success: false, message: err.message || 'Review not found' });
    }
  }
}
