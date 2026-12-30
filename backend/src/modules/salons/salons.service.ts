import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { JwtPayload } from '../../types';
import { CreateSalonInput, UpdateSalonInput } from './salons.schema';

const DEFAULT_BUSINESS_HOURS = Object.fromEntries(
  ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((day) => [day, {
    isOpen: true,
    openTime: '10:00',
    closeTime: '22:00',
  }]),
);

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

async function ensureUniqueSlug(base: string): Promise<string> {
  let slug = base;
  let counter = 1;
  while (await prisma.salon.findUnique({ where: { slug } })) {
    slug = `${base}-${counter++}`;
  }
  return slug;
}

export class SalonsService {
  /** Create a new salon for the authenticated owner */
  async createSalon(ownerId: string, data: CreateSalonInput) {
    const slug = await ensureUniqueSlug(generateSlug(data.name));
    return prisma.salon.create({
      data: { ...data, businessHours: data.businessHours ?? DEFAULT_BUSINESS_HOURS, ownerId, slug },
      include: { owner: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
  }

  /** Get all public/active salons with optional search/filter */
  async getPublicSalons(query: { search?: string; city?: string; sortBy?: string; page?: number; limit?: number }) {
    const { search, city, sortBy = 'newest', page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;
    const where = {
      isActive: true,
      ...(search && { name: { contains: search, mode: 'insensitive' as const } }),
      ...(city && { city: { contains: city, mode: 'insensitive' as const } }),
    };
    const [salons, total] = await Promise.all([
      prisma.salon.findMany({
        where,
        skip,
        take: limit,
        orderBy: sortBy === 'rating' ? [{ averageRating: 'desc' }, { createdAt: 'desc' }]
          : sortBy === 'name' ? { name: 'asc' } : { createdAt: 'desc' },
        include: {
          _count: { select: { services: true, staff: true, reviews: true } },
        },
      }),
      prisma.salon.count({ where }),
    ]);
    return {
      items: salons,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit), hasNext: page * limit < total, hasPrev: page > 1 },
    };
  }

  /** Get a single salon by slug (public) */
  async getSalonBySlug(slug: string) {
    const salon = await prisma.salon.findFirst({
      where: { OR: [{ slug }, { id: slug }], isActive: true },
      include: {
        services: { where: { isActive: true }, orderBy: { category: 'asc' } },
        staff: {
          where: { isActive: true },
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
        reviews: {
          where: { isPublic: true },
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { customer: { select: { firstName: true, lastName: true, avatarUrl: true } } },
        },
      },
    });
    if (!salon) throw new AppError('Salon not found.', 404);
    return salon;
  }

  /** Get owner's own salon(s) */
  async getOwnerSalons(ownerId: string) {
    return prisma.salon.findMany({
      where: { ownerId },
      include: {
        _count: { select: { services: true, staff: true, appointments: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Get a specific salon by ID (owner/admin) */
  async getSalonById(salonId: string, user: JwtPayload) {
    const salon = await prisma.salon.findUnique({
      where: { id: salonId },
      include: {
        services: { where: { isActive: true } },
        staff: {
          where: { isActive: true },
          include: { user: { select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true } } },
        },
        _count: { select: { appointments: true, reviews: true } },
      },
    });
    if (!salon) throw new AppError('Salon not found.', 404);
    if (user.role !== 'SUPER_ADMIN' && salon.ownerId !== user.userId) {
      throw new AppError('Access denied.', 403);
    }
    return salon;
  }

  /** Update salon details */
  async updateSalon(salonId: string, ownerId: string, data: UpdateSalonInput) {
    const salon = await prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) throw new AppError('Salon not found.', 404);
    if (salon.ownerId !== ownerId) throw new AppError('Access denied.', 403);
    return prisma.salon.update({ where: { id: salonId }, data });
  }

  /** Toggle salon active status */
  async toggleSalonStatus(salonId: string, isActive: boolean) {
    return prisma.salon.update({ where: { id: salonId }, data: { isActive } });
  }
}

export const salonsService = new SalonsService();
