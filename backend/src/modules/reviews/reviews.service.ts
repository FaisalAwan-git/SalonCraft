import { prisma } from '../../config/database';

export class ReviewsService {
  /**
   * Submit a review for a completed appointment.
   * One review per appointment, by the customer only.
   */
  async createReview(customerId: string, data: {
    appointmentId: string;
    salonId: string;
    rating: number;
    comment?: string;
  }) {
    // Verify appointment belongs to this customer and is COMPLETED
    const appointment = await prisma.appointment.findFirst({
      where: {
        id: data.appointmentId,
        customerId,
        salonId: data.salonId,
        status: 'COMPLETED',
      },
    });
    if (!appointment) {
      throw new Error('Appointment not found or not eligible for review');
    }

    // Check for existing review
    const existing = await prisma.review.findFirst({
      where: { appointmentId: data.appointmentId, customerId },
    });
    if (existing) throw new Error('You have already reviewed this appointment');

    const review = await prisma.review.create({
      data: {
        appointmentId: data.appointmentId,
        salonId: data.salonId,
        customerId,
        staffId: appointment.staffId,
        rating: data.rating,
        comment: data.comment,
        isPublic: true,
      },
      include: {
        customer: { select: { firstName: true, lastName: true } },
        staff: { include: { user: { select: { firstName: true, lastName: true } } } },
      },
    });

    // Update salon average rating
    await this.updateSalonRating(data.salonId);

    return review;
  }

  /**
   * Get reviews for a salon (public, paginated)
   */
  async getSalonReviews(salonId: string, params: {
    rating?: number;
    staffId?: string;
    page: number;
    limit: number;
  }) {
    const { rating, staffId, page, limit } = params;
    const where: any = { salonId, isPublic: true };
    if (rating) where.rating = rating;
    if (staffId) where.staffId = staffId;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { firstName: true, lastName: true } },
          staff: { include: { user: { select: { firstName: true, lastName: true } } } },
          appointment: { include: { service: { select: { name: true } } } },
        },
      }),
      prisma.review.count({ where }),
    ]);

    // Rating breakdown
    const breakdown = await prisma.review.groupBy({
      by: ['rating'],
      where: { salonId, isPublic: true },
      _count: { _all: true },
    });

    const ratingMap: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const b of breakdown) ratingMap[b.rating] = b._count._all;

    const avgResult = await prisma.review.aggregate({
      where: { salonId, isPublic: true },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      reviews,
      averageRating: avgResult._avg?.rating ?? 0,
      totalReviews: avgResult._count?.rating ?? 0,
      ratingBreakdown: ratingMap,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  /**
   * Get reviews written by a customer
   */
  async getCustomerReviews(customerId: string, params: { page: number; limit: number }) {
    const { page, limit } = params;
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { customerId },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          appointment: {
            include: { service: { select: { name: true } }, salon: { select: { name: true } } },
          },
        },
      }),
      prisma.review.count({ where: { customerId } }),
    ]);
    return { reviews, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  /**
   * Owner: hide/show a review
   */
  async togglePublished(salonId: string, reviewId: string) {
    const review = await prisma.review.findFirst({ where: { id: reviewId, salonId } });
    if (!review) throw new Error('Review not found');
    return prisma.review.update({
      where: { id: reviewId },
      data: { isPublic: !review.isPublic },
    });
  }

  /**
   * Owner: add a reply to a review
   */
  async replyToReview(salonId: string, reviewId: string, reply: string) {
    const review = await prisma.review.findFirst({ where: { id: reviewId, salonId } });
    if (!review) throw new Error('Review not found');
    return prisma.review.update({
      where: { id: reviewId },
      data: { ownerReply: reply, ownerRepliedAt: new Date() },
    });
  }

  /**
   * Recompute and store average rating on the salon record
   */
  private async updateSalonRating(salonId: string) {
    const result = await prisma.review.aggregate({
      where: { salonId, isPublic: true },
      _avg: { rating: true },
      _count: { rating: true },
    });
    await prisma.salon.update({
      where: { id: salonId },
      data: {
        averageRating: result._avg?.rating ?? 0,
        reviewCount: result._count?.rating ?? 0,
      },
    });
  }
}
