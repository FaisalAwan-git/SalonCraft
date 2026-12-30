import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { commissionService } from '../commissions/commissions.service';
import { notificationsService } from '../notifications/notifications.service';
import { CreateAppointmentInput, UpdateAppointmentStatusInput } from './appointments.schema';
import { addMinutes, isAfter, isBefore, parseISO } from 'date-fns';
import Decimal from 'decimal.js';

const SALON_TIME_ZONE = 'Asia/Karachi';
const DEFAULT_OPEN_TIME = '10:00';
const DEFAULT_CLOSE_TIME = '22:00';

type BusinessHours = { isOpen: boolean; openTime: string; closeTime: string };

function getLocalParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SALON_TIME_ZONE,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function dateTimeInSalonZone(date: string, time: string) {
  return new Date(`${date}T${time}:00+05:00`);
}

function getBusinessHours(businessHours: unknown, weekday: string): BusinessHours {
  const hours = (businessHours as Record<string, BusinessHours> | null)?.[weekday];
  return hours || { isOpen: true, openTime: DEFAULT_OPEN_TIME, closeTime: DEFAULT_CLOSE_TIME };
}

export class AppointmentsService {
  /**
   * Book a new appointment.
   * Validates: staff availability, service assignment, no double-booking.
   */
  async createAppointment(customerId: string, data: CreateAppointmentInput) {
    const { salonId, staffId, startTime, notes } = data;
    const requestedServiceIds = [...new Set(data.serviceIds?.length ? data.serviceIds : data.serviceId ? [data.serviceId] : [])];
    if (requestedServiceIds.length === 0) throw new AppError('Select at least one service.', 400);

    // 1. Verify salon is active
    const salon = await prisma.salon.findUnique({ where: { id: salonId, isActive: true } });
    if (!salon) throw new AppError('Salon not found or inactive.', 404);

    // 2. Verify service exists and is active
    const services = await prisma.service.findMany({ where: { id: { in: requestedServiceIds }, salonId, isActive: true } });
    if (services.length !== requestedServiceIds.length) throw new AppError('One or more services are unavailable.', 404);
    const orderedServices = requestedServiceIds.map((id) => services.find((service) => service.id === id)!);
    const primaryService = orderedServices[0];
    const totalDuration = orderedServices.reduce((sum, service) => sum + service.durationMinutes, 0);
    const totalPrice = orderedServices.reduce((sum, service) => sum.plus(service.price), new Decimal(0));

    // 3. Verify staff belongs to salon and is active
    const staff = await prisma.salonStaff.findFirst({ where: { id: staffId, salonId, isActive: true } });
    if (!staff) throw new AppError('Staff member not found or unavailable.', 404);

    // 4. Calculate appointment times
    const start = parseISO(startTime);
    const end = addMinutes(start, totalDuration);

    // 5. Validate appointment is in the future
    if (!isAfter(start, new Date())) {
      throw new AppError('Appointment must be scheduled in the future.', 400);
    }

    // 6. Check staff schedule — is the staff working on this day/time?
    const localStart = getLocalParts(start);
    const dayOfWeek = String(localStart.weekday).toUpperCase();
    const businessHours = getBusinessHours(salon.businessHours, dayOfWeek);
    if (!businessHours.isOpen) throw new AppError('The salon is closed on this day.', 409);
    const staffSchedules = await prisma.staffSchedule.findMany({ where: { salonId, staffId } });
    const staffSchedule = staffSchedules.find((schedule) => schedule.dayOfWeek === dayOfWeek);
    if (staffSchedules.length > 0 && (!staffSchedule || !staffSchedule.isAvailable)) {
      throw new AppError(`Staff member is not available on ${dayOfWeek}.`, 409);
    }

    const salonOpen = timeToMinutes(businessHours.openTime);
    const salonClose = timeToMinutes(businessHours.closeTime);
    const staffOpen = staffSchedule ? timeToMinutes(staffSchedule.startTime) : salonOpen;
    const staffClose = staffSchedule ? timeToMinutes(staffSchedule.endTime) : salonClose;
    const opensAt = Math.max(salonOpen, staffOpen);
    const closesAt = Math.min(salonClose, staffClose);
    const startMinutes = Number(localStart.hour) * 60 + Number(localStart.minute);
    const endMinutes = startMinutes + totalDuration;

    if (startMinutes < opensAt || (startMinutes - opensAt) % totalDuration !== 0 || endMinutes > closesAt) {
      throw new AppError(`Choose a start time between ${minutesToTime(opensAt)} and ${minutesToTime(closesAt - totalDuration)}.`, 409);
    }

    if (orderedServices.length > 1) {
      const assignments = await prisma.staffService.findMany({ where: { staffId, serviceId: { in: requestedServiceIds } }, select: { serviceId: true } });
      if (new Set(assignments.map((assignment) => assignment.serviceId)).size !== requestedServiceIds.length) {
        throw new AppError('Choose a stylist assigned to every selected service.', 409);
      }
    }

    // 7. Double-booking check — no overlapping PENDING/CONFIRMED/IN_PROGRESS appointments
    const conflict = await prisma.appointment.findFirst({
      where: {
        staffId,
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
        AND: [
          { startTime: { lt: end } },
          { endTime: { gt: start } },
        ],
      },
    });
    if (conflict) {
      throw new AppError('This time slot is already booked. Please choose a different time.', 409);
    }

    // 8. Create the appointment
    const appointment = await prisma.appointment.create({
      data: {
        salonId,
        customerId,
        staffId,
        serviceId: primaryService.id,
        startTime: start,
        endTime: end,
        status: 'PENDING',
        totalAmount: totalPrice,
        notes,
        appointmentServices: {
          create: orderedServices.map((service, sortOrder) => ({
            serviceId: service.id,
            name: service.name,
            price: service.price,
            durationMinutes: service.durationMinutes,
            sortOrder,
          })),
        },
      },
      include: {
        service: true,
        appointmentServices: { include: { service: true }, orderBy: { sortOrder: 'asc' } },
        staff: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
        salon: { select: { name: true, address: true, phone: true } },
        customer: { select: { firstName: true, lastName: true } },
      },
    });

    // A new appointment is a request until the salon confirms it.
    try {
      await Promise.all([
        notificationsService.createNotification({
          userId: customerId,
          salonId,
          title: 'Booking request received',
          message: `Your request for ${orderedServices.map((service) => service.name).join(', ')} at ${salon.name} was sent. We will notify you when the salon confirms it.`,
          type: 'GENERAL',
          metadata: { appointmentId: appointment.id },
        }),
        notificationsService.notifyStaffNewAppointment(appointment.staff.user.id, {
          id: appointment.id,
          salonId,
          serviceName: orderedServices.map((service) => service.name).join(', '),
          customerName: `${appointment.customer.firstName} ${appointment.customer.lastName}`,
          startTime: start,
        }),
      ]);
    } catch (error) {
      console.error('Appointment notification delivery failed:', error);
    }

    return appointment;
  }

  /** Get available time slots for a staff member on a given date */
  async getAvailableSlots(params: { salonId: string; staffId: string; serviceId?: string; serviceIds?: string; date: string }) {
    const { salonId, staffId, serviceId, serviceIds, date } = params;
    const requestedServiceIds = [...new Set(serviceIds?.split(',').filter(Boolean) || (serviceId ? [serviceId] : []))];
    if (requestedServiceIds.length === 0) throw new AppError('Select at least one service.', 400);

    const salon = await prisma.salon.findUnique({ where: { id: salonId, isActive: true }, select: { businessHours: true } });
    if (!salon) throw new AppError('Salon not found or inactive.', 404);
    const services = await prisma.service.findMany({ where: { id: { in: requestedServiceIds }, salonId, isActive: true } });
    if (services.length !== requestedServiceIds.length) throw new AppError('One or more services are unavailable.', 404);
    const totalDuration = services.reduce((sum, service) => sum + service.durationMinutes, 0);

    const staff = await prisma.salonStaff.findFirst({ where: { id: staffId, salonId, isActive: true }, select: { id: true } });
    if (!staff) throw new AppError('Staff member not found or unavailable.', 404);

    const localMidday = dateTimeInSalonZone(date, '12:00');
    const dayOfWeek = String(getLocalParts(localMidday).weekday).toUpperCase();
    const businessHours = getBusinessHours(salon.businessHours, dayOfWeek);
    if (!businessHours.isOpen) return { slots: [], serviceDuration: totalDuration, message: 'The salon is closed on this day.' };

    const staffSchedules = await prisma.staffSchedule.findMany({ where: { salonId, staffId } });
    const staffSchedule = staffSchedules.find((schedule) => schedule.dayOfWeek === dayOfWeek);
    if (staffSchedules.length > 0 && (!staffSchedule || !staffSchedule.isAvailable)) {
      return { slots: [], serviceDuration: totalDuration, message: 'Staff not available on this day.' };
    }

    const dayStart = dateTimeInSalonZone(date, '00:00');
    const nextDay = new Date(dayStart);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    const existingBookings = await prisma.appointment.findMany({
      where: {
        staffId,
        status: { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] },
        startTime: { gte: dayStart, lt: nextDay },
      },
      select: { startTime: true, endTime: true },
    });

    // Intersect staff hours with salon hours. New staff without a schedule use salon hours.
    const salonOpen = timeToMinutes(businessHours.openTime);
    const salonClose = timeToMinutes(businessHours.closeTime);
    const staffOpen = staffSchedule ? timeToMinutes(staffSchedule.startTime) : salonOpen;
    const staffClose = staffSchedule ? timeToMinutes(staffSchedule.endTime) : salonClose;
    const workStart = Math.max(salonOpen, staffOpen);
    const workEnd = Math.min(salonClose, staffClose);

    if (totalDuration > workEnd - workStart) {
      return { slots: [], serviceDuration: totalDuration, message: 'The selected services take longer than this stylist\'s available hours.' };
    }

    const slots: { startTime: string; endTime: string; label: string; available: boolean; reason?: string }[] = [];
    const now = new Date();

    for (let startMinutes = workStart; startMinutes + totalDuration <= workEnd; startMinutes += totalDuration) {
      const localTime = minutesToTime(startMinutes);
      const slotStart = dateTimeInSalonZone(date, localTime);
      const slotEnd = addMinutes(slotStart, totalDuration);
      const isOccupied = existingBookings.some(
        (b) => isBefore(slotStart, new Date(b.endTime)) && isAfter(slotEnd, new Date(b.startTime))
      );
      const isPast = !isAfter(slotStart, now);
      const label = new Intl.DateTimeFormat('en-PK', {
        timeZone: SALON_TIME_ZONE,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(slotStart);

      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        label,
        available: !isOccupied && !isPast,
        ...((isOccupied || isPast) && { reason: isPast ? 'Past' : 'Booked' }),
      });
    }

    return { slots, serviceDuration: totalDuration, salonHours: businessHours };
  }

  /** Get appointments for a customer */
  async getCustomerAppointments(customerId: string, params: { status?: string; page?: number; limit?: number }) {
    const { status, page = 1, limit = 10 } = params;
    const where: Record<string, unknown> = { customerId };
    if (status === 'UPCOMING') where.status = { in: ['PENDING', 'CONFIRMED', 'IN_PROGRESS'] };
    else if (status === 'HISTORY') where.status = { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] };
    else if (status) where.status = status;
    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startTime: status === 'UPCOMING' ? 'asc' : 'desc' },
        include: {
          service: true,
          appointmentServices: { include: { service: true }, orderBy: { sortOrder: 'asc' } },
          staff: { include: { user: { select: { firstName: true, lastName: true, avatarUrl: true } } } },
          salon: { select: { name: true, address: true, logoUrl: true } },
          payment: true,
          review: true,
        },
      }),
      prisma.appointment.count({ where }),
    ]);
    return { items: appointments, pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 } };
  }

  /** Get appointments for a salon (owner view) */
  async getSalonAppointments(salonId: string, params: {
    status?: string; staffId?: string; date?: string; page?: number; limit?: number;
  }) {
    const { status, staffId, date, page = 1, limit = 20 } = params;
    const where: Record<string, unknown> = { salonId };
    if (status) where.status = status;
    if (staffId) where.staffId = staffId;
    if (date) {
      const d = new Date(date);
      const nextDay = new Date(date);
      nextDay.setDate(nextDay.getDate() + 1);
      where.startTime = { gte: d, lt: nextDay };
    }

    const [appointments, total] = await Promise.all([
      prisma.appointment.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { startTime: 'desc' },
        include: {
          service: true,
          appointmentServices: { orderBy: { sortOrder: 'asc' } },
          customer: { select: { firstName: true, lastName: true, phone: true, email: true } },
          staff: { include: { user: { select: { firstName: true, lastName: true } } } },
          payment: true,
        },
      }),
      prisma.appointment.count({ where }),
    ]);
    return { items: appointments, pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 } };
  }

  /** Update appointment status */
  async updateAppointmentStatus(
    appointmentId: string,
    salonId: string,
    data: UpdateAppointmentStatusInput,
  ) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, salonId },
      include: {
        service: { select: { name: true } },
        appointmentServices: { select: { name: true }, orderBy: { sortOrder: 'asc' } },
        staff: { include: { user: { select: { firstName: true, lastName: true } } } },
        salon: { select: { name: true } },
      },
    });
    if (!appointment) throw new AppError('Appointment not found.', 404);

    const updated = await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        status: data.status,
        ...(data.status === 'CANCELLED' && {
          cancelledAt: new Date(),
          cancelReason: data.cancelReason,
        }),
      },
    });

    if (data.status === 'CONFIRMED' && appointment.status !== 'CONFIRMED') {
      try {
        await notificationsService.notifyBookingConfirmed({
          id: appointment.id,
          customerId: appointment.customerId,
          salonId,
          customerName: '',
          serviceName: appointment.appointmentServices.map((item) => item.name).join(', ') || appointment.service.name,
          staffName: `${appointment.staff.user.firstName} ${appointment.staff.user.lastName}`,
          startTime: appointment.startTime,
          salonName: appointment.salon.name,
        });
      } catch (error) {
        console.error('Booking confirmation notification delivery failed:', error);
      }
    }

    // Auto-trigger commission calculation when appointment is COMPLETED
    if (data.status === 'COMPLETED') {
      try {
        await commissionService.calculateForAppointment(appointmentId, salonId);
      } catch (err) {
        // Log but don't fail the status update
        console.error('Commission calculation failed:', err);
      }
    }

    // Send notification to customer
    if (data.status === 'CANCELLED') {
      await prisma.notification.create({
        data: {
          userId: appointment.customerId,
          salonId,
          title: 'Appointment Cancelled',
          message: `Your appointment has been cancelled. Reason: ${data.cancelReason || 'Not specified'}`,
          type: 'BOOKING_CANCELLED',
        },
      });
    }

    return updated;
  }

  /** Cancel appointment by customer */
  async cancelByCustomer(appointmentId: string, customerId: string, reason?: string) {
    const appointment = await prisma.appointment.findFirst({
      where: { id: appointmentId, customerId },
    });
    if (!appointment) throw new AppError('Appointment not found.', 404);
    if (!['PENDING', 'CONFIRMED'].includes(appointment.status)) {
      throw new AppError('Only PENDING or CONFIRMED appointments can be cancelled.', 400);
    }
    return prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: 'CANCELLED', cancelledAt: new Date(), cancelReason: reason || 'Cancelled by customer' },
    });
  }
}

export const appointmentsService = new AppointmentsService();
