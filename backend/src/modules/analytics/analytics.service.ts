import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { subDays, startOfDay, endOfDay, format, eachDayOfInterval } from 'date-fns';
import { UserRole } from '../../types';

export class AnalyticsService {
  private normalizeDays(days: number) {
    return Number.isFinite(days) ? Math.min(365, Math.max(1, Math.floor(days))) : 30;
  }

  private async verifySalonAccess(salonId: string, userId: string, role: UserRole) {
    const salon = await prisma.salon.findUnique({ where: { id: salonId }, select: { id: true, name: true, ownerId: true } });
    if (!salon) throw new AppError('Salon not found.', 404);
    if (role !== UserRole.SUPER_ADMIN && salon.ownerId !== userId) throw new AppError('Access denied.', 403);
    return salon;
  }

  /**
   * Owner dashboard — full business metrics summary
   */
  async getOwnerDashboard(salonId: string, ownerId: string, role: UserRole, days = 30) {
    const salon = await this.verifySalonAccess(salonId, ownerId, role);
    days = this.normalizeDays(days);

    const now = new Date();
    const periodStart = subDays(now, days);
    const prevPeriodStart = subDays(now, days * 2);
    const prevPeriodEnd   = periodStart;

    // Current period counts
    const [
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      cancelledAppointments,
      totalCustomers,
      activeStaff,
    ] = await Promise.all([
      prisma.appointment.count({ where: { salonId, startTime: { gte: periodStart, lte: now } } }),
      prisma.appointment.count({ where: { salonId, status: 'COMPLETED', startTime: { gte: periodStart, lte: now } } }),
      prisma.appointment.count({ where: { salonId, status: { in: ['PENDING', 'CONFIRMED'] } } }),
      prisma.appointment.count({ where: { salonId, status: 'CANCELLED', startTime: { gte: periodStart, lte: now } } }),
      prisma.appointment.groupBy({ by: ['customerId'], where: { salonId, startTime: { gte: periodStart, lte: now } } }).then((r) => r.length),
      prisma.salonStaff.count({ where: { salonId, isActive: true } }),
    ]);

    // Revenue & commissions
    const revenueData = await prisma.commissionRecord.aggregate({
      where: { salonId, calculatedAt: { gte: periodStart, lte: now } },
      _sum: { serviceAmount: true, commissionAmount: true, salonRevenue: true },
    });

    // Previous period for growth calc
    const prevRevenue = await prisma.commissionRecord.aggregate({
      where: { salonId, calculatedAt: { gte: prevPeriodStart, lt: prevPeriodEnd } },
      _sum: { serviceAmount: true },
    });

    const totalRevenue = Number(revenueData._sum.serviceAmount) || 0;
    const prevTotalRevenue = Number(prevRevenue._sum.serviceAmount) || 0;
    const revenueGrowth = prevTotalRevenue > 0
      ? ((totalRevenue - prevTotalRevenue) / prevTotalRevenue) * 100
      : 0;

    // Previous period appointments for growth
    const prevAppointments = await prisma.appointment.count({
      where: { salonId, startTime: { gte: prevPeriodStart, lt: prevPeriodEnd } },
    });
    const appointmentGrowth = prevAppointments > 0
      ? ((totalAppointments - prevAppointments) / prevAppointments) * 100
      : 0;

    return {
      salonName: salon.name,
      period: `${days} days`,
      stats: {
        totalRevenue,
        totalAppointments,
        completedAppointments,
        pendingAppointments,
        cancelledAppointments,
        totalCustomers,
        activeStaff,
        totalCommissions: Number(revenueData._sum.commissionAmount) || 0,
        totalSalonRevenue: Number(revenueData._sum.salonRevenue) || 0,
        revenueGrowth: Math.round(revenueGrowth * 10) / 10,
        appointmentGrowth: Math.round(appointmentGrowth * 10) / 10,
      },
    };
  }

  /**
   * Daily revenue chart data for the last N days
   */
  async getRevenueChart(salonId: string, userId: string, role: UserRole, days = 30) {
    await this.verifySalonAccess(salonId, userId, role);
    days = this.normalizeDays(days);
    const endDate = new Date();
    const startDate = subDays(endDate, days - 1);

    // Get completed commissions per day
    const records = await prisma.commissionRecord.findMany({
      where: { salonId, calculatedAt: { gte: startOfDay(startDate), lte: endOfDay(endDate) } },
      select: { calculatedAt: true, serviceAmount: true, commissionAmount: true },
    });

    // Get appointment counts per day
    const appointments = await prisma.appointment.findMany({
      where: { salonId, startTime: { gte: startOfDay(startDate), lte: endOfDay(endDate) } },
      select: { startTime: true, status: true },
    });

    // Build a map of all days in range
    const days_range = eachDayOfInterval({ start: startDate, end: endDate });
    const chart = days_range.map((day) => {
      const dateKey = format(day, 'yyyy-MM-dd');
      const dayRecords = records.filter((r) => format(r.calculatedAt, 'yyyy-MM-dd') === dateKey);
      const dayAppts = appointments.filter((a) => format(a.startTime, 'yyyy-MM-dd') === dateKey);

      return {
        date: dateKey,
        revenue: dayRecords.reduce((s, r) => s + Number(r.serviceAmount), 0),
        commissions: dayRecords.reduce((s, r) => s + Number(r.commissionAmount), 0),
        appointments: dayAppts.length,
        completed: dayAppts.filter((a) => a.status === 'COMPLETED').length,
      };
    });

    return chart;
  }

  /**
   * Top services by revenue and booking count
   */
  async getTopServices(salonId: string, userId: string, role: UserRole, days = 30, limit = 5) {
    await this.verifySalonAccess(salonId, userId, role);
    days = this.normalizeDays(days);
    limit = Number.isFinite(limit) ? Math.min(20, Math.max(1, Math.floor(limit))) : 5;
    const appointments = await prisma.appointment.findMany({
      where: { salonId, status: 'COMPLETED', startTime: { gte: subDays(new Date(), days), lte: new Date() } },
      include: { service: { select: { id: true, name: true, category: true, price: true } }, appointmentServices: true },
    });
    const totals = new Map<string, { name: string; bookingCount: number; totalRevenue: number }>();
    for (const appointment of appointments) {
      const lines = appointment.appointmentServices.length
        ? appointment.appointmentServices.map((line) => ({ id: line.serviceId, name: line.name, amount: Number(line.price) }))
        : [{ id: appointment.serviceId, name: appointment.service.name, amount: Number(appointment.totalAmount) }];
      for (const line of lines) {
        const summary = totals.get(line.id) || { name: line.name, bookingCount: 0, totalRevenue: 0 };
        summary.bookingCount += 1;
        summary.totalRevenue += line.amount;
        totals.set(line.id, summary);
      }
    }
    const serviceIds = [...totals.keys()];
    const services = await prisma.service.findMany({
      where: { id: { in: serviceIds } },
      select: { id: true, name: true, category: true, price: true },
    });

    return [...totals.entries()]
      .map(([serviceId, summary]) => ({
        service: services.find((service) => service.id === serviceId) || { id: serviceId, name: summary.name, category: null, price: 0 },
        bookingCount: summary.bookingCount,
        totalRevenue: summary.totalRevenue,
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, limit);
  }

  /**
   * Staff performance report
   */
  async getStaffPerformance(salonId: string, userId: string, role: UserRole, days = 30) {
    await this.verifySalonAccess(salonId, userId, role);
    days = this.normalizeDays(days);
    const since = subDays(new Date(), days);

    const staffList = await prisma.salonStaff.findMany({
      where: { salonId, isActive: true },
      include: {
        user: { select: { firstName: true, lastName: true } },
        appointments: {
          where: { startTime: { gte: since, lte: new Date() } },
          select: { status: true, totalAmount: true },
        },
        commissionRecs: {
          where: { calculatedAt: { gte: since, lte: new Date() } },
          select: { commissionAmount: true, salonRevenue: true },
        },
      },
    });

    return staffList.map((s) => ({
      staffId: s.id,
      name: `${s.user.firstName} ${s.user.lastName}`,
      staffRole: s.staffRole,
      commissionRate: Number(s.commissionRate),
      totalAppointments: s.appointments.length,
      completedAppointments: s.appointments.filter((a) => a.status === 'COMPLETED').length,
      totalRevenue: s.appointments.filter((a) => a.status === 'COMPLETED').reduce((sum, a) => sum + Number(a.totalAmount), 0),
      totalCommission: s.commissionRecs.reduce((sum, r) => sum + Number(r.commissionAmount), 0),
      totalSalonRevenue: s.commissionRecs.reduce((sum, r) => sum + Number(r.salonRevenue), 0),
    }));
  }
}

export const analyticsService = new AnalyticsService();
