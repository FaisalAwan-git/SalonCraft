import Decimal from 'decimal.js';
import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { calculateCommission, calculateSalonRevenue, roundMoney } from '../../utils/decimal';

/**
 * Commission Calculation Engine
 *
 * Implements the core business logic for computing staff commissions.
 *
 * Priority order for commission rules:
 *   1. Staff-specific + service-specific rule (most precise)
 *   2. Staff-specific rule (staff default)
 *   3. StaffService.commissionOverride
 *   4. Salon-level default rule
 *   5. SalonStaff.commissionRate (fallback)
 */
export class CommissionService {
  /**
   * Calculate and persist the commission record for a completed appointment.
   * This is idempotent — calling it twice for the same appointment is safe.
   */
  async calculateForAppointment(appointmentId: string, salonId: string): Promise<void> {
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, salonId },
      include: {
        service: true,
        appointmentServices: true,
        staff: { include: { commissionRules: { where: { isActive: true } } } },
      },
    });
    if (!appointment) throw new AppError('Appointment not found.', 404);
    if (appointment.status !== 'COMPLETED') {
      throw new AppError('Commission can only be calculated for COMPLETED appointments.', 400);
    }

    // Idempotency check
    const existing = await prisma.commissionRecord.findUnique({ where: { appointmentId } });
    if (existing) return;

    const serviceAmount = new Decimal(appointment.totalAmount.toString());
    const serviceLines = appointment.appointmentServices.length
      ? appointment.appointmentServices.map((line) => ({ serviceId: line.serviceId, amount: new Decimal(line.price.toString()) }))
      : [{ serviceId: appointment.service.id, amount: serviceAmount }];
    const unroundedCommission = (await Promise.all(serviceLines.map(async (line) => {
      const rate = await this.resolveCommissionRate(appointment.staff.id, line.serviceId, salonId, appointment.staff.commissionRate);
      return calculateCommission(line.amount, rate);
    }))).reduce((sum, amount) => sum.plus(amount), new Decimal(0));
    const commissionAmount = roundMoney(unroundedCommission);
    const commissionRate = serviceAmount.isZero() ? new Decimal(0) : commissionAmount.mul(100).div(serviceAmount);
    const salonRevenue = roundMoney(calculateSalonRevenue(serviceAmount, commissionAmount));

    await prisma.commissionRecord.create({
      data: {
        appointmentId,
        staffId: appointment.staff.id,
        salonId,
        serviceAmount,
        commissionRate,
        commissionAmount,
        salonRevenue,
        status: 'PENDING',
        calculatedAt: new Date(),
      },
    });
  }

  private async resolveCommissionRate(
    staffId: string,
    serviceId: string,
    salonId: string,
    fallbackRate: Decimal,
  ): Promise<Decimal> {
    const staffServiceRule = await prisma.commissionRule.findFirst({
      where: { salonId, staffId, serviceId, isActive: true },
    });
    if (staffServiceRule) return new Decimal(staffServiceRule.value.toString());

    const staffRule = await prisma.commissionRule.findFirst({
      where: { salonId, staffId, serviceId: null, isActive: true },
    });
    if (staffRule) return new Decimal(staffRule.value.toString());

    const staffService = await prisma.staffService.findFirst({ where: { staffId, serviceId } });
    if (staffService?.commissionOverride) {
      return new Decimal(staffService.commissionOverride.toString());
    }

    const salonRule = await prisma.commissionRule.findFirst({
      where: { salonId, staffId: null, serviceId: null, isActive: true },
    });
    if (salonRule) return new Decimal(salonRule.value.toString());

    return new Decimal(fallbackRate.toString());
  }

  async getStaffCommissions(staffId: string, salonId: string, params: {
    startDate?: string; endDate?: string; status?: string; page?: number; limit?: number;
  }) {
    const { startDate, endDate, status, page = 1, limit = 20 } = params;
    const where = {
      staffId,
      salonId,
      ...(status && { status: status as 'PENDING' | 'APPROVED' | 'PAID' }),
      ...(startDate || endDate ? {
        calculatedAt: {
          ...(startDate && { gte: new Date(startDate) }),
          ...(endDate && { lte: new Date(endDate) }),
        },
      } : {}),
    };
    const [records, total] = await Promise.all([
      prisma.commissionRecord.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { calculatedAt: 'desc' },
        include: {
          appointment: { include: { service: true, customer: { select: { firstName: true, lastName: true } } } },
        },
      }),
      prisma.commissionRecord.count({ where }),
    ]);
    return {
      items: records,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  async getSalonCommissionSummary(salonId: string, period: 'daily' | 'weekly' | 'monthly') {
    const now = new Date();
    const startDate = new Date();
    if (period === 'daily') startDate.setDate(now.getDate() - 1);
    else if (period === 'weekly') startDate.setDate(now.getDate() - 7);
    else startDate.setMonth(now.getMonth() - 1);

    const records = await prisma.commissionRecord.findMany({
      where: { salonId, calculatedAt: { gte: startDate } },
      include: { staff: { include: { user: { select: { firstName: true, lastName: true } } } } },
    });

    const staffSummary = records.reduce<Record<string, {
      staffName: string; totalCommission: number; totalSalonRevenue: number; appointmentCount: number;
    }>>((acc, r) => {
      const key = r.staffId;
      if (!acc[key]) {
        acc[key] = { staffName: `${r.staff.user.firstName} ${r.staff.user.lastName}`, totalCommission: 0, totalSalonRevenue: 0, appointmentCount: 0 };
      }
      acc[key].totalCommission += Number(r.commissionAmount);
      acc[key].totalSalonRevenue += Number(r.salonRevenue);
      acc[key].appointmentCount += 1;
      return acc;
    }, {});

    return {
      period,
      totalRevenue: records.reduce((s, r) => s + Number(r.serviceAmount), 0),
      totalCommission: records.reduce((s, r) => s + Number(r.commissionAmount), 0),
      totalSalonRevenue: records.reduce((s, r) => s + Number(r.salonRevenue), 0),
      staffSummary: Object.values(staffSummary),
      recordCount: records.length,
    };
  }

  async approveCommission(commissionId: string, salonId: string) {
    const record = await prisma.commissionRecord.findFirst({ where: { id: commissionId, salonId } });
    if (!record) throw new AppError('Commission record not found.', 404);
    if (record.status !== 'PENDING') throw new AppError('Only PENDING records can be approved.', 400);
    return prisma.commissionRecord.update({ where: { id: commissionId }, data: { status: 'APPROVED', approvedAt: new Date() } });
  }

  async markCommissionPaid(commissionId: string, salonId: string) {
    const record = await prisma.commissionRecord.findFirst({ where: { id: commissionId, salonId } });
    if (!record) throw new AppError('Commission record not found.', 404);
    if (record.status !== 'APPROVED') throw new AppError('Commission must be APPROVED before marking paid.', 400);
    return prisma.commissionRecord.update({ where: { id: commissionId }, data: { status: 'PAID', paidAt: new Date() } });
  }
}

/**
 * CommissionsService — extended service used by the HTTP controller.
 * Provides list/summary/approve/pay/bulk/rules operations.
 */
export class CommissionsService {
  private engine = new CommissionService();

  async calculateForAppointment(appointmentId: string, salonId: string) {
    return this.engine.calculateForAppointment(appointmentId, salonId);
  }

  async listCommissions(params: {
    salonId: string;
    staffId?: string;
    status?: 'PENDING' | 'APPROVED' | 'PAID';
    from?: Date;
    to?: Date;
    page: number;
    limit: number;
  }) {
    const { salonId, staffId, status, from, to, page, limit } = params;
    const where: any = { salonId };
    if (staffId) where.staffId = staffId;
    if (status) where.status = status;
    if (from || to) {
      where.calculatedAt = {};
      if (from) where.calculatedAt.gte = from;
      if (to) where.calculatedAt.lte = to;
    }

    const [commissions, total] = await Promise.all([
      prisma.commissionRecord.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { calculatedAt: 'desc' },
        include: {
          staff: { include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } } },
          appointment: {
            include: {
              service: { select: { id: true, name: true, price: true } },
              customer: { select: { id: true, firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.commissionRecord.count({ where }),
    ]);

    return {
      commissions,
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

  async getSummary(params: {
    salonId: string;
    staffId?: string;
    period: 'daily' | 'weekly' | 'monthly' | 'custom';
    from?: Date;
    to?: Date;
  }) {
    const { salonId, staffId, period, from, to } = params;

    let startDate: Date | undefined;
    let endDate: Date | undefined = new Date();

    if (period === 'custom') {
      startDate = from;
      endDate = to;
    } else {
      startDate = new Date();
      if (period === 'daily') startDate.setHours(0, 0, 0, 0);
      else if (period === 'weekly') startDate.setDate(startDate.getDate() - 7);
      else startDate.setMonth(startDate.getMonth() - 1);
    }

    const where: any = { salonId };
    if (staffId) where.staffId = staffId;
    if (startDate || endDate) {
      where.calculatedAt = {};
      if (startDate) where.calculatedAt.gte = startDate;
      if (endDate) where.calculatedAt.lte = endDate;
    }

    const records = await prisma.commissionRecord.findMany({
      where,
      include: {
        staff: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
      },
    });

    // Aggregate by staff
    const byStaff: Record<string, any> = {};
    for (const r of records) {
      if (!byStaff[r.staffId]) {
        byStaff[r.staffId] = {
          staffId: r.staffId,
          staffName: `${r.staff.user.firstName} ${r.staff.user.lastName}`,
          pendingAmount: 0,
          approvedAmount: 0,
          paidAmount: 0,
          totalAmount: 0,
          count: 0,
        };
      }
      const amount = Number(r.commissionAmount);
      byStaff[r.staffId][`${r.status.toLowerCase()}Amount`] += amount;
      byStaff[r.staffId].totalAmount += amount;
      byStaff[r.staffId].count += 1;
    }

    return {
      period,
      from: startDate,
      to: endDate,
      totalRevenue: records.reduce((s, r) => s + Number(r.serviceAmount), 0),
      totalCommissions: records.reduce((s, r) => s + Number(r.commissionAmount), 0),
      totalSalonRevenue: records.reduce((s, r) => s + Number(r.salonRevenue), 0),
      pendingCount: records.filter(r => r.status === 'PENDING').length,
      approvedCount: records.filter(r => r.status === 'APPROVED').length,
      paidCount: records.filter(r => r.status === 'PAID').length,
      byStaff: Object.values(byStaff),
    };
  }

  async approveCommission(params: { salonId: string; commissionId: string }) {
    return this.engine.approveCommission(params.commissionId, params.salonId);
  }

  async markPaid(params: { salonId: string; commissionId: string; paidAt: Date; notes?: string }) {
    const record = await prisma.commissionRecord.findFirst({
      where: { id: params.commissionId, salonId: params.salonId },
    });
    if (!record) throw new Error('Commission record not found');
    if (record.status !== 'APPROVED') throw new Error('Commission must be APPROVED before marking paid');

    return prisma.commissionRecord.update({
      where: { id: params.commissionId },
      data: { status: 'PAID', paidAt: params.paidAt },
    });
  }

  async bulkApprove(params: { salonId: string; commissionIds: string[] }) {
    const { salonId, commissionIds } = params;
    let approved = 0;
    let skipped = 0;

    for (const id of commissionIds) {
      const record = await prisma.commissionRecord.findFirst({ where: { id, salonId } });
      if (!record || record.status !== 'PENDING') { skipped++; continue; }
      await prisma.commissionRecord.update({ where: { id }, data: { status: 'APPROVED', approvedAt: new Date() } });
      approved++;
    }

    return { approved, skipped, total: commissionIds.length };
  }

  async getRules(salonId: string) {
    return prisma.commissionRule.findMany({
      where: { salonId },
      include: {
        staff: { include: { user: { select: { firstName: true, lastName: true } } } },
        service: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async upsertRule(salonId: string, data: {
    id?: string;
    staffId?: string;
    serviceId?: string;
    type: 'PERCENTAGE' | 'FIXED';
    value: number;
    isActive?: boolean;
  }) {
    if (data.id) {
      return prisma.commissionRule.update({
        where: { id: data.id },
        data: {
          type: data.type,
          value: new Decimal(data.value),
          isActive: data.isActive ?? true,
        },
      });
    }
    return prisma.commissionRule.create({
      data: {
        salonId,
        staffId: data.staffId ?? null,
        serviceId: data.serviceId ?? null,
        type: data.type,
        value: new Decimal(data.value),
        isActive: data.isActive ?? true,
      },
    });
  }

  async deleteRule(salonId: string, ruleId: string) {
    const rule = await prisma.commissionRule.findFirst({ where: { id: ruleId, salonId } });
    if (!rule) throw new Error('Commission rule not found');
    return prisma.commissionRule.delete({ where: { id: ruleId } });
  }
}

export const commissionService = new CommissionService();
