import { prisma } from '../../config/database';
import { AppError } from '../../middleware/errorHandler';
import { CreateServiceInput, UpdateServiceInput } from './services.schema';

export class ServicesService {
  private async verifySalonOwnership(salonId: string, ownerId: string): Promise<void> {
    const salon = await prisma.salon.findUnique({ where: { id: salonId } });
    if (!salon) throw new AppError('Salon not found.', 404);
    if (salon.ownerId !== ownerId) throw new AppError('Access denied.', 403);
  }

  async createService(salonId: string, ownerId: string, data: CreateServiceInput) {
    await this.verifySalonOwnership(salonId, ownerId);
    return prisma.service.create({
      data: { salonId, ...data },
    });
  }

  async getSalonServices(salonId: string, includeInactive = false) {
    return prisma.service.findMany({
      where: { salonId, ...(!includeInactive && { isActive: true }) },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async getServiceById(salonId: string, serviceId: string) {
    const service = await prisma.service.findFirst({ where: { id: serviceId, salonId } });
    if (!service) throw new AppError('Service not found.', 404);
    return service;
  }

  async updateService(salonId: string, serviceId: string, ownerId: string, data: UpdateServiceInput) {
    await this.verifySalonOwnership(salonId, ownerId);
    const service = await prisma.service.findFirst({ where: { id: serviceId, salonId } });
    if (!service) throw new AppError('Service not found.', 404);
    return prisma.service.update({ where: { id: serviceId }, data });
  }

  async deleteService(salonId: string, serviceId: string, ownerId: string) {
    await this.verifySalonOwnership(salonId, ownerId);
    // Soft delete — set isActive to false
    return prisma.service.update({ where: { id: serviceId }, data: { isActive: false } });
  }

  async getServicesByCategory(salonId: string) {
    const services = await prisma.service.findMany({
      where: { salonId, isActive: true },
      orderBy: { name: 'asc' },
    });
    // Group by category
    return services.reduce<Record<string, typeof services>>((acc, s) => {
      const cat = s.category || 'General';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(s);
      return acc;
    }, {});
  }
}

export const servicesService = new ServicesService();
