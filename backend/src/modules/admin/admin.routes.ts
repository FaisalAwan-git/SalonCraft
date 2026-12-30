import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/auth.middleware';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';
import bcrypt from 'bcryptjs';
import { z } from 'zod';

const router = Router();
router.use(authenticate, requireRole('SUPER_ADMIN'));

const userRoleSchema = z.enum(['SUPER_ADMIN', 'SALON_OWNER', 'STAFF', 'CUSTOMER']);
const userFieldsSchema = z.object({
  email: z.string().email().trim().toLowerCase().optional(),
  firstName: z.string().min(1).max(50).trim().optional(),
  lastName: z.string().min(1).max(50).trim().optional(),
  phone: z.string().max(40).nullable().optional(),
  role: userRoleSchema.optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(100).optional(),
}).strict();
const createUserSchema = userFieldsSchema.extend({
  email: z.string().email().trim().toLowerCase(),
  firstName: z.string().min(1).max(50).trim(),
  lastName: z.string().min(1).max(50).trim(),
  role: userRoleSchema,
  password: z.string().min(8).max(100),
});
const salonFieldsSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  description: z.string().max(1000).nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
  email: z.string().email().nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  isActive: z.boolean().optional(),
}).strict();
const createSalonSchema = salonFieldsSchema.extend({
  name: z.string().min(2).max(100).trim(),
  ownerId: z.string().uuid(),
});

const adminUserSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  phone: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

async function ensureActiveSuperAdminRemains(userId: string, nextRole: string, nextIsActive: boolean) {
  const target = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
  if (!target) return 'User not found';
  if (target.role === 'SUPER_ADMIN' && target.isActive && (nextRole !== 'SUPER_ADMIN' || !nextIsActive)) {
    const activeAdmins = await prisma.user.count({ where: { role: 'SUPER_ADMIN', isActive: true } });
    if (activeAdmins <= 1) return 'The last active super admin cannot be demoted or deactivated.';
  }
  return null;
}

function generateSalonSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').replace(/-+/g, '-') || 'salon';
}

/** GET /admin/stats — platform-wide statistics */
router.get('/stats', async (_req, res) => {
  try {
    const [
      totalSalons,
      activeSalons,
      totalUsers,
      totalCustomers,
      totalAppointments,
      completedAppointments,
      revenueAgg,
    ] = await Promise.all([
      prisma.salon.count(),
      prisma.salon.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.appointment.count(),
      prisma.appointment.count({ where: { status: 'COMPLETED' } }),
      prisma.payment.aggregate({ where: { status: 'COMPLETED' }, _sum: { amount: true } }),
    ]);
    res.json({
      success: true,
      data: {
        totalSalons,
        activeSalons,
        totalUsers,
        totalCustomers,
        totalAppointments,
        completedAppointments,
        totalRevenue: Number(revenueAgg._sum.amount || 0),
      },
    });
  } catch (err) {
    logger.error('admin/stats error', err);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

/** GET /admin/salons — list all salons with owner info */
router.get('/salons', async (req, res) => {
  try {
    const { page = '1', limit = '20', search } = req.query as Record<string, string>;
    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { owner: { email: { contains: search, mode: 'insensitive' } } },
      ];
    }
    const salons = await prisma.salon.findMany({
      where,
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { appointments: true, staff: true, services: true } },
      },
    });
    res.json({ success: true, data: salons });
  } catch (err) {
    logger.error('admin/salons error', err);
    res.status(500).json({ success: false, message: 'Failed to fetch salons' });
  }
});

/** CREATE /admin/salons */
router.post('/salons', async (req, res) => {
  try {
    const parsed = createSalonSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ success: false, message: 'Invalid salon details', errors: parsed.error.flatten() });
    const owner = await prisma.user.findUnique({ where: { id: parsed.data.ownerId }, select: { id: true, role: true } });
    if (!owner || owner.role !== 'SALON_OWNER') return res.status(400).json({ success: false, message: 'Select an existing salon owner.' });

    const baseSlug = generateSalonSlug(parsed.data.name);
    let slug = baseSlug;
    let suffix = 1;
    while (await prisma.salon.findUnique({ where: { slug } })) slug = `${baseSlug}-${suffix++}`;

    const businessHours = Object.fromEntries(
      ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((day) => [day, {
        isOpen: true,
        openTime: '10:00',
        closeTime: '22:00',
      }]),
    );
    const salon = await prisma.salon.create({
      data: { ...parsed.data, ownerId: owner.id, slug, businessHours },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { appointments: true, staff: true, services: true } },
      },
    });
    res.status(201).json({ success: true, data: salon });
  } catch (err) {
    logger.error('admin/salons POST error', err);
    res.status(500).json({ success: false, message: 'Failed to create salon' });
  }
});

/** READ /admin/salons/:salonId */
router.get('/salons/:salonId', async (req, res) => {
  try {
    const salon = await prisma.salon.findUnique({
      where: { id: req.params.salonId },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { appointments: true, staff: true, services: true } },
      },
    });
    if (!salon) return res.status(404).json({ success: false, message: 'Salon not found' });
    res.json({ success: true, data: salon });
  } catch (err) {
    logger.error('admin/salons GET by id error', err);
    res.status(500).json({ success: false, message: 'Failed to fetch salon' });
  }
});

/** UPDATE /admin/salons/:salonId */
router.patch('/salons/:salonId', async (req, res) => {
  try {
    const parsed = salonFieldsSchema.safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) {
      return res.status(422).json({ success: false, message: 'Provide valid salon fields to update', errors: parsed.success ? undefined : parsed.error.flatten() });
    }
    const salon = await prisma.salon.update({
      where: { id: req.params.salonId },
      data: parsed.data,
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: { select: { appointments: true, staff: true, services: true } },
      },
    });
    res.json({ success: true, data: salon });
  } catch (err) {
    logger.error('admin/salons PATCH error', err);
    const code = (err as { code?: string }).code;
    res.status(code === 'P2025' ? 404 : 500).json({ success: false, message: code === 'P2025' ? 'Salon not found' : 'Failed to update salon' });
  }
});

/** DELETE /admin/salons/:salonId. Salons with business activity must be suspended instead. */
router.delete('/salons/:salonId', async (req, res) => {
  try {
    const { salonId } = req.params;
    const salon = await prisma.salon.findUnique({ where: { id: salonId }, select: { id: true } });
    if (!salon) return res.status(404).json({ success: false, message: 'Salon not found' });
    const [appointments, payments, reviews, commissions] = await Promise.all([
      prisma.appointment.count({ where: { salonId } }),
      prisma.payment.count({ where: { salonId } }),
      prisma.review.count({ where: { salonId } }),
      prisma.commissionRecord.count({ where: { salonId } }),
    ]);
    if (appointments + payments + reviews + commissions > 0) {
      return res.status(409).json({ success: false, message: 'This salon has business history and cannot be deleted. Suspend it to hide it from customers.' });
    }
    await prisma.$transaction(async (tx) => {
      await tx.auditLog.updateMany({ where: { salonId }, data: { salonId: null } });
      await tx.notification.updateMany({ where: { salonId }, data: { salonId: null } });
      await tx.salon.delete({ where: { id: salonId } });
    });
    res.json({ success: true, message: 'Salon deleted' });
  } catch (err) {
    logger.error('admin/salons DELETE error', err);
    const code = (err as { code?: string }).code;
    res.status(code === 'P2025' ? 404 : code === 'P2003' ? 409 : 500).json({
      success: false,
      message: code === 'P2025' ? 'Salon not found' : code === 'P2003' ? 'Salon has related records and cannot be deleted. Suspend it instead.' : 'Failed to delete salon',
    });
  }
});

/** GET /admin/users — list all users */
router.get('/users', async (req, res) => {
  try {
    const { page = '1', limit = '20', role, search, isActive } = req.query as Record<string, string>;
    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
    const where: any = {};
    if (role && ['SUPER_ADMIN', 'SALON_OWNER', 'STAFF', 'CUSTOMER'].includes(role)) where.role = role;
    if (isActive === 'true' || isActive === 'false') where.isActive = isActive === 'true';
    if (search?.trim()) {
      const term = search.trim().slice(0, 100);
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { firstName: { contains: term, mode: 'insensitive' } },
        { lastName: { contains: term, mode: 'insensitive' } },
      ];
    }
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (pageNumber - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, email: true, firstName: true, lastName: true, phone: true,
          role: true, isActive: true, createdAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);
    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        hasNext: pageNumber * pageSize < total,
        hasPrev: pageNumber > 1,
      },
    });
  } catch (err) {
    logger.error('admin/users error', err);
    res.status(500).json({ success: false, message: 'Failed to fetch users' });
  }
});

/** CREATE /admin/users */
router.post('/users', async (req, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);
    if (!parsed.success) return res.status(422).json({ success: false, message: 'Invalid user details', errors: parsed.error.flatten() });
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email: parsed.data.email,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        phone: parsed.data.phone,
        role: parsed.data.role,
        passwordHash,
        isActive: true,
        isVerified: false,
      },
      select: adminUserSelect,
    });
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    logger.error('admin/users POST error', err);
    const code = (err as { code?: string }).code;
    res.status(code === 'P2002' ? 409 : 500).json({ success: false, message: code === 'P2002' ? 'An account with this email already exists.' : 'Failed to create user' });
  }
});

/** READ /admin/users/:userId */
router.get('/users/:userId', async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.userId }, select: adminUserSelect });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) {
    logger.error('admin/users GET by id error', err);
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

/** UPDATE /admin/users/:userId */
router.patch('/users/:userId', async (req, res) => {
  try {
    const parsed = userFieldsSchema.safeParse(req.body);
    if (!parsed.success || Object.keys(parsed.data || {}).length === 0) {
      return res.status(422).json({ success: false, message: 'Provide valid user fields to update', errors: parsed.success ? undefined : parsed.error.flatten() });
    }
    const current = await prisma.user.findUnique({
      where: { id: req.params.userId },
      select: { id: true, role: true, isActive: true, _count: { select: { ownedSalons: true, staffProfiles: true, appointments: true } } },
    });
    if (!current) return res.status(404).json({ success: false, message: 'User not found' });
    const nextRole = parsed.data.role ?? current.role;
    const nextIsActive = parsed.data.isActive ?? current.isActive;
    if (nextRole !== current.role && (current._count.ownedSalons + current._count.staffProfiles + current._count.appointments > 0)) {
      return res.status(409).json({ success: false, message: 'This user has linked salon or appointment records. Their role cannot be changed.' });
    }
    if (current.id === req.user!.userId && (nextRole !== current.role || !nextIsActive)) {
      return res.status(409).json({ success: false, message: 'You cannot demote or deactivate your own super admin account.' });
    }
    const adminError = await ensureActiveSuperAdminRemains(current.id, nextRole, nextIsActive);
    if (adminError) return res.status(409).json({ success: false, message: adminError });

    const { password, ...fields } = parsed.data;
    const user = await prisma.user.update({
      where: { id: current.id },
      data: { ...fields, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}) },
      select: adminUserSelect,
    });
    if (nextRole !== current.role || (current.isActive && !nextIsActive)) {
      await prisma.refreshToken.deleteMany({ where: { userId: current.id } });
    }
    res.json({ success: true, data: user });
  } catch (err) {
    logger.error('admin/users PATCH error', err);
    const code = (err as { code?: string }).code;
    res.status(code === 'P2002' ? 409 : code === 'P2025' ? 404 : 500).json({
      success: false,
      message: code === 'P2002' ? 'An account with this email already exists.' : code === 'P2025' ? 'User not found' : 'Failed to update user',
    });
  }
});

/** DELETE /admin/users/:userId. Users with business history must be retained. */
router.delete('/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    if (userId === req.user!.userId) return res.status(409).json({ success: false, message: 'You cannot delete your own super admin account.' });
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { _count: { select: { ownedSalons: true, staffProfiles: true, appointments: true, reviews: true } } },
    });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const adminError = await ensureActiveSuperAdminRemains(user.id, 'CUSTOMER', false);
    if (adminError) return res.status(409).json({ success: false, message: adminError });
    const linkedRecords = user._count.ownedSalons + user._count.staffProfiles + user._count.appointments + user._count.reviews;
    if (linkedRecords > 0) return res.status(409).json({ success: false, message: 'This user has linked salon or appointment history and cannot be deleted. Deactivate the account instead.' });

    await prisma.$transaction(async (tx) => {
      await tx.notification.deleteMany({ where: { userId } });
      await tx.refreshToken.deleteMany({ where: { userId } });
      await tx.auditLog.updateMany({ where: { userId }, data: { userId: null } });
      await tx.user.delete({ where: { id: userId } });
    });
    res.json({ success: true, message: 'User deleted' });
  } catch (err) {
    logger.error('admin/users DELETE error', err);
    const code = (err as { code?: string }).code;
    res.status(code === 'P2025' ? 404 : code === 'P2003' ? 409 : 500).json({
      success: false,
      message: code === 'P2025' ? 'User not found' : code === 'P2003' ? 'User has related records and cannot be deleted. Deactivate the account instead.' : 'Failed to delete user',
    });
  }
});

export default router;
