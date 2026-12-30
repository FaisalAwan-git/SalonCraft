import { Router } from 'express';
import { ReviewsController } from './reviews.controller';
import { authenticate, requireRole } from '../../middleware/auth.middleware';

const router = Router({ mergeParams: true });
const ctrl = new ReviewsController();

// Public — get salon reviews (no auth needed)
router.get('/', ctrl.getSalonReviews.bind(ctrl));

// Protected routes
router.use(authenticate);

// Customer: post a review
router.post('/', requireRole('CUSTOMER'), ctrl.createReview.bind(ctrl));

// Customer: get their own reviews
router.get('/my', requireRole('CUSTOMER'), ctrl.getMyReviews.bind(ctrl));

// Owner: toggle visibility
router.patch('/:reviewId/toggle', requireRole('OWNER', 'SUPER_ADMIN'), ctrl.togglePublished.bind(ctrl));

// Owner: reply to a review
router.post('/:reviewId/reply', requireRole('OWNER', 'SUPER_ADMIN'), ctrl.replyToReview.bind(ctrl));

export default router;
