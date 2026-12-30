import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { env } from '../../config/env';
import { AddStaffInput, UpdateStaffInput, SetScheduleInput } from './staff.schema';

export class StaffService {
  private async verifySalonOwnership(salonId: string, ownerId: string) {
    const salon = await prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) throw new AppError('Salon not found.', 404);
    if (salon.ownerId !== ownerId) throw new AppError('Access denied.', 403);
    return salon;
  }

  /**
   * Add a new staff member to the salon.
   * Creates a User account (role=STAFF) + SalonStaff profile.
   * If user with this email already exists, links them to the salon.
   */
  async addStaffMember(salonId: string, ownerId: string, data: AddStaffInput) {
    await this.verifySalonOwnership(salonId, ownerId);

    // Check if user with this email already exists
    let user = await prisma.user.findUnique({ where: { email: data.email } });

    if (!user) {
      // Create new user with temporary password
      const tempPassword = `Salon@${Math.random().toString(36).slice(2, 10)}`;
      const passwordHash = await bcrypt.hash(tempPassword, env.BCRYPT_SALT_ROUNDS);
      user = await prisma.user.create({
        data: {
          email: data.email,
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          role: 'STAFF',
          isActive: true,
          isVerified: false,
        },
      });
    }

    // Check not already staff at this salon
    const existing = await prisma.salonStaff.findUnique({
      where: { salonId_userId: { salonId, userId: user.id } },
    });
    if (existing) {
      if (existing.isActive) throw new AppError('This person is already a staff member at this salon.', 409);
      // Re-activate if previously deactivated
      return prisma.salonStaff.update({
        where: { id: existing.id },
        data: { isActive: true, staffRole: data.staffRole, commissionRate: data.commissionRate, bio: data.bio },
        include: { user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } } },
      });
    }

    return prisma.salonStaff.create({
      data: {
        salonId,
        userId: user.id,
        staffRole: data.staffRole,
        commissionRate: data.commissionRate,
        bio: data.bio,
        isActive: true,
      },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } } },
    });
  }

  /** Get all staff for a salon */
  async getSalonStaff(salonId: string, includeInactive = false) {
    return prisma.salonStaff.findMany({
      where: { salonId, ...(!includeInactive && { isActive: true }) },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true } },
        schedules: true,
        staffServices: { include: { service: true } },
        _count: { select: { appointments: true, commissionRecs: true } },
      },
      orderBy: { hiredAt: 'asc' },
    });
  }

  /** Get a single staff member profile */
  async getStaffById(salonId: string, staffId: string) {
    const staff = await prisma.salonStaff.findFirst({
      where: { id: staffId, salonId },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true } },
        schedules: true,
        staffServices: { include: { service: true } },
        commissionRecs: {
          take: 10,
          orderBy: { calculatedAt: 'desc' },
          where: { status: 'PAID' },
        },
      },
    });
    if (!staff) throw new AppError('Staff member not found.', 404);
    return staff;
  }

  /** Update staff profile / commission rate */
  async updateStaff(salonId: string, staffId: string, ownerId: string, data: UpdateStaffInput) {
    await this.verifySalonOwnership(salonId, ownerId);
    const staff = await prisma.salonStaff.findFirst({ where: { id: staffId, salonId } });
    if (!staff) throw new AppError('Staff member not found.', 404);
    return prisma.salonStaff.update({
      where: { id: staffId },
      data,
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  /** Remove staff (soft delete) */
  async removeStaff(salonId: string, staffId: string, ownerId: string) {
    await this.verifySalonOwnership(salonId, ownerId);
    return prisma.salonStaff.update({
      where: { id: staffId },
      data: { isActive: false },
    });
  }

  /** Set/replace staff weekly schedule (upsert) */
  async setSchedule(salonId: string, staffId: string, ownerId: string, data: SetScheduleInput) {
    await this.verifySalonOwnership(salonId, ownerId);
    const staff = await prisma.salonStaff.findFirst({ where: { id: staffId, salonId } });
    if (!staff) throw new AppError('Staff member not found.', 404);

    // Upsert each day's schedule
    const upserts = data.schedules.map((s) =>
      prisma.staffSchedule.upsert({
        where: { staffId_dayOfWeek: { staffId, dayOfWeek: s.dayOfWeek } },
        update: { startTime: s.startTime, endTime: s.endTime, isAvailable: s.isAvailable },
        create: { staffId, salonId, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, isAvailable: s.isAvailable },
      })
    );
    return Promise.all(upserts);
  }

  /** Assign services a staff member can perform */
  async assignServices(salonId: string, staffId: string, ownerId: string, serviceIds: string[]) {
    await this.verifySalonOwnership(salonId, ownerId);
    const staff = await prisma.salonStaff.findFirst({ where: { id: staffId, salonId } });
    if (!staff) throw new AppError('Staff member not found.', 404);

    // Remove old assignments and create new ones
    await prisma.staffService.deleteMany({ where: { staffId } });
    const creates = serviceIds.map((serviceId) =>
      prisma.staffService.create({ data: { staffId, serviceId } })
    );
    return Promise.all(creates);
  }

  /** Get staff member's own schedule + upcoming appointments */
  async getMyDashboard(userId: string) {
    const staffProfile = await prisma.salonStaff.findFirst({
      where: { userId, isActive: true },
      include: {
        salon: { select: { id: true, name: true, logoUrl: true } },
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, avatarUrl: true } },
        schedules: true,
        staffServices: { include: { service: { select: { id: true, name: true, durationMinutes: true } } } },
      },
    });
    if (!staffProfile) throw new AppError('Staff profile not found.', 404);

    const now = new Date();
    const weekEnd = new Date(now);
    weekEnd.setDate(weekEnd.getDate() + 7);

    const upcomingWhere = {
      staffId: staffProfile.id,
      status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
      startTime: { gte: now, lte: weekEnd },
    } satisfies Prisma.AppointmentWhereInput;
    const [upcomingAppointments, commissionGroups, commissionRecords, upcomingCount, completedCount] = await Promise.all([
      prisma.appointment.findMany({
        where: upcomingWhere,
        orderBy: { startTime: 'asc' },
        take: 10,
        include: {
          service: true,
          appointmentServices: { orderBy: { sortOrder: 'asc' } },
          customer: { select: { firstName: true, lastName: true, phone: true } },
        },
      }),
      prisma.commissionRecord.groupBy({
        by: ['status'],
        where: { staffId: staffProfile.id },
        _sum: { commissionAmount: true },
        _count: { _all: true },
      }),
      prisma.commissionRecord.findMany({
        where: { staffId: staffProfile.id },
        orderBy: { calculatedAt: 'desc' },
        take: 8,
        include: {
          appointment: {
            include: {
              service: true,
              appointmentServices: { orderBy: { sortOrder: 'asc' } },
              customer: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.appointment.count({ where: upcomingWhere }),
      prisma.appointment.count({ where: { staffId: staffProfile.id, status: 'COMPLETED' } }),
    ]);

    const commissionSummary = {
      pending: { total: 0, count: 0 },
      approved: { total: 0, count: 0 },
      paid: { total: 0, count: 0 },
    };
    for (const group of commissionGroups) {
      const key = group.status.toLowerCase() as keyof typeof commissionSummary;
      commissionSummary[key] = {
        total: Number(group._sum.commissionAmount) || 0,
        count: group._count._all,
      };
    }

    return {
      profile: staffProfile,
      upcomingAppointments,
      upcomingAppointmentCount: upcomingCount,
      completedAppointmentCount: completedCount,
      commissionSummary,
      commissionRecords,
    };
  }
}

export const staffService = new StaffService();
