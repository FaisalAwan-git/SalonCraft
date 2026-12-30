import Decimal from 'decimal.js';
import { prisma } from '../../config/database';

export class PaymentsService {
  /**
   * Record a payment for an appointment.
   * Updates appointment paymentStatus accordingly.
   */
  async recordPayment(salonId: string, data: {
    appointmentId: string;
    amount: number;
    method: 'CASH' | 'CARD' | 'ONLINE' | 'BANK_TRANSFER';
    transactionRef?: string;
    notes?: string;
    paidAt?: Date;
  }) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: data.appointmentId, salonId },
    });
    if (!appointment) throw new Error('Appointment not found');
    if (appointment.paymentStatus === 'PAID') throw new Error('Appointment is already fully paid');

    const payment = await prisma.payment.create({
      data: {
        appointmentId: data.appointmentId,
        salonId,
        amount: new Decimal(data.amount),
        method: data.method,
        status: 'COMPLETED',
        referenceId: data.transactionRef,
        notes: data.notes,
        paidAt: data.paidAt ?? new Date(),
      },
      include: {
        appointment: {
          include: {
            service: { select: { name: true } },
            customer: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    // Update appointment payment status
    await prisma.appointment.update({
      where: { id: data.appointmentId },
      data: { paymentStatus: 'PAID' },
    });

    return payment;
  }

  /**
   * List payments for a salon with filters
   */
  async listPayments(salonId: string, params: {
    appointmentId?: string;
    method?: string;
    status?: string;
    from?: Date;
    to?: Date;
    page: number;
    limit: number;
  }) {
    const { appointmentId, method, status, from, to, page, limit } = params;
    const where: any = { salonId };
    if (appointmentId) where.appointmentId = appointmentId;
    if (method) where.method = method;
    if (status) where.status = status;
    if (from || to) {
      where.paidAt = {};
      if (from) where.paidAt.gte = from;
      if (to) where.paidAt.lte = to;
    }

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { paidAt: 'desc' },
        include: {
          appointment: {
            include: {
              service: { select: { name: true, price: true } },
              customer: { select: { firstName: true, lastName: true, email: true } },
              staff: { include: { user: { select: { firstName: true, lastName: true } } } },
            },
          },
        },
      }),
      prisma.payment.count({ where }),
    ]);

    return {
      payments,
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
   * Get a single payment by ID
   */
  async getPaymentById(salonId: string, paymentId: string) {
    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, salonId },
      include: {
        appointment: {
          include: {
            service: true,
            customer: { select: { firstName: true, lastName: true, email: true, phone: true } },
            staff: { include: { user: { select: { firstName: true, lastName: true } } } },
          },
        },
      },
    });
    if (!payment) throw new Error('Payment not found');
    return payment;
  }

  /**
   * Process a refund for a payment
   */
  async refundPayment(salonId: string, paymentId: string, params: {
    reason?: string;
    refundAmount?: number;
  }) {
    const payment = await prisma.payment.findFirst({ where: { id: paymentId, salonId } });
    if (!payment) throw new Error('Payment not found');
    if (payment.status === 'REFUNDED') throw new Error('Payment already refunded');
    if (payment.status !== 'COMPLETED') throw new Error('Only completed payments can be refunded');

    const refundAmt = params.refundAmount
      ? new Decimal(params.refundAmount)
      : payment.amount;

    const updated = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: 'REFUNDED',
        notes: params.reason ? `Refund: ${params.reason}` : payment.notes,
      },
    });

    // Revert appointment payment status to PENDING
    await prisma.appointment.update({
      where: { id: payment.appointmentId },
      data: { paymentStatus: 'PENDING' },
    });

    return updated;
  }

  /**
   * Payment summary for dashboard
   */
  async getPaymentSummary(salonId: string, period: 'daily' | 'weekly' | 'monthly') {
    const now = new Date();
    const from = new Date();
    if (period === 'daily') from.setHours(0, 0, 0, 0);
    else if (period === 'weekly') from.setDate(now.getDate() - 7);
    else from.setMonth(now.getMonth() - 1);

    const payments = await prisma.payment.findMany({
      where: { salonId, paidAt: { gte: from }, status: 'COMPLETED' },
    });

    const byMethod: Record<string, number> = {};
    for (const p of payments) {
      byMethod[p.method] = (byMethod[p.method] || 0) + Number(p.amount);
    }

    return {
      period,
      totalRevenue: payments.reduce((s, p) => s + Number(p.amount), 0),
      transactionCount: payments.length,
      byMethod,
      avgTransactionValue: payments.length > 0
        ? payments.reduce((s, p) => s + Number(p.amount), 0) / payments.length
        : 0,
    };
  }
}
