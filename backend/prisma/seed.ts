import { PrismaClient, UserRole, StaffRole, DayOfWeek, AppointmentStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ===========================
  // 1. Create Super Admin
  // ===========================
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@saloncraft.com' },
    update: {},
    create: {
      email: 'admin@saloncraft.com',
      passwordHash: await bcrypt.hash('Admin@123!', 12),
      role: UserRole.SUPER_ADMIN,
      firstName: 'Super',
      lastName: 'Admin',
      phone: '+92-300-0000000',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Super Admin created:', superAdmin.email);

  // ===========================
  // 2. Create Salon Owner
  // ===========================
  const salonOwner = await prisma.user.upsert({
    where: { email: 'ayesha@saloncraft.com' },
    update: {},
    create: {
      email: 'ayesha@saloncraft.com',
      passwordHash: await bcrypt.hash('Owner@123!', 12),
      role: UserRole.SALON_OWNER,
      firstName: 'Ayesha',
      lastName: 'Khan',
      phone: '+92-321-1234567',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Salon Owner created:', salonOwner.email);

  // ===========================
  // 3. Create Sample Customers
  // ===========================
  const customer1 = await prisma.user.upsert({
    where: { email: 'bilal@example.com' },
    update: {},
    create: {
      email: 'bilal@example.com',
      passwordHash: await bcrypt.hash('Customer@123!', 12),
      role: UserRole.CUSTOMER,
      firstName: 'Bilal',
      lastName: 'Raza',
      phone: '+92-333-9876543',
      isActive: true,
      isVerified: true,
    },
  });

  const customer2 = await prisma.user.upsert({
    where: { email: 'sara@example.com' },
    update: {},
    create: {
      email: 'sara@example.com',
      passwordHash: await bcrypt.hash('Customer@123!', 12),
      role: UserRole.CUSTOMER,
      firstName: 'Sara',
      lastName: 'Ahmed',
      phone: '+92-345-5551234',
      isActive: true,
      isVerified: true,
    },
  });
  console.log('✅ Customers created');

  // ===========================
  // 4. Create Salon
  // ===========================
  const salon = await prisma.salon.upsert({
    where: { slug: 'ayeshas-beauty-lounge' },
    update: {
      businessHours: {
        MONDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        TUESDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        WEDNESDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        THURSDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        FRIDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        SATURDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        SUNDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
      },
    },
    create: {
      ownerId: salonOwner.id,
      name: "Ayesha's Beauty Lounge",
      slug: 'ayeshas-beauty-lounge',
      description: 'Premium beauty and grooming services in the heart of Lahore. We specialize in hair styling, bridal makeup, and skincare treatments.',
      phone: '+92-42-35123456',
      email: 'info@ayeshasbeauty.pk',
      address: '23-B, Main Boulevard, Gulberg III',
      city: 'Lahore',
      country: 'Pakistan',
      isActive: true,
      isVerified: true,
      businessHours: {
        MONDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        TUESDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        WEDNESDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        THURSDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        FRIDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        SATURDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
        SUNDAY: { isOpen: true, openTime: '10:00', closeTime: '22:00' },
      },
    },
  });
  console.log('✅ Salon created:', salon.name);

  // ===========================
  // 5. Create Staff Users & Profiles
  // ===========================
  const staffUser1 = await prisma.user.upsert({
    where: { email: 'zara.stylist@saloncraft.com' },
    update: {},
    create: {
      email: 'zara.stylist@saloncraft.com',
      passwordHash: await bcrypt.hash('Staff@123!', 12),
      role: UserRole.STAFF,
      firstName: 'Zara',
      lastName: 'Malik',
      phone: '+92-312-7654321',
      isActive: true,
      isVerified: true,
    },
  });

  const staffUser2 = await prisma.user.upsert({
    where: { email: 'nadia.barber@saloncraft.com' },
    update: {},
    create: {
      email: 'nadia.barber@saloncraft.com',
      passwordHash: await bcrypt.hash('Staff@123!', 12),
      role: UserRole.STAFF,
      firstName: 'Nadia',
      lastName: 'Hassan',
      phone: '+92-313-1122334',
      isActive: true,
      isVerified: true,
    },
  });

  const staffProfile1 = await prisma.salonStaff.upsert({
    where: { salonId_userId: { salonId: salon.id, userId: staffUser1.id } },
    update: {},
    create: {
      salonId: salon.id,
      userId: staffUser1.id,
      staffRole: StaffRole.STYLIST,
      commissionRate: 40,
      bio: 'Expert hair stylist with 8 years of experience in cuts, coloring, and treatments.',
      isActive: true,
    },
  });

  const staffProfile2 = await prisma.salonStaff.upsert({
    where: { salonId_userId: { salonId: salon.id, userId: staffUser2.id } },
    update: {},
    create: {
      salonId: salon.id,
      userId: staffUser2.id,
      staffRole: StaffRole.BARBER,
      commissionRate: 35,
      bio: 'Specializes in precision haircuts, beard grooming, and traditional barbering.',
      isActive: true,
    },
  });
  console.log('✅ Staff profiles created');

  // ===========================
  // 6. Create Services
  // ===========================
  const services = await Promise.all([
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Premium Haircut & Styling',
        description: 'Full hair wash, precision cut, and professional blow-dry styling',
        price: 2500,
        durationMinutes: 60,
        category: 'Hair',
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Hair Coloring – Full',
        description: 'Full head color application with premium ammonia-free dyes',
        price: 8000,
        durationMinutes: 180,
        category: 'Hair Color',
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Classic Beard Trim',
        description: 'Professional beard shaping, trimming, and conditioning',
        price: 800,
        durationMinutes: 30,
        category: 'Beard',
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Facial Treatment – Basic',
        description: 'Deep cleansing facial with steam, extraction, and moisturizing mask',
        price: 3500,
        durationMinutes: 75,
        category: 'Skincare',
        isActive: true,
      },
    }),
    prisma.service.create({
      data: {
        salonId: salon.id,
        name: 'Bridal Makeup – Standard',
        description: 'Full bridal makeup with airbrush foundation, eye makeup, and lipstick',
        price: 15000,
        durationMinutes: 180,
        category: 'Makeup',
        isActive: true,
      },
    }),
  ]);
  console.log(`✅ ${services.length} services created`);

  // ===========================
  // 7. Create Staff Schedules
  // ===========================
  const days = [DayOfWeek.MONDAY, DayOfWeek.TUESDAY, DayOfWeek.WEDNESDAY, DayOfWeek.THURSDAY, DayOfWeek.FRIDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY];

  for (const day of days) {
    await prisma.staffSchedule.upsert({
      where: { staffId_dayOfWeek: { staffId: staffProfile1.id, dayOfWeek: day } },
      update: { startTime: '10:00', endTime: '22:00', isAvailable: true },
      create: {
        staffId: staffProfile1.id,
        salonId: salon.id,
        dayOfWeek: day,
        startTime: '10:00',
        endTime: '22:00',
        isAvailable: true,
      },
    });
    await prisma.staffSchedule.upsert({
      where: { staffId_dayOfWeek: { staffId: staffProfile2.id, dayOfWeek: day } },
      update: { startTime: '10:00', endTime: '22:00', isAvailable: true },
      create: {
        staffId: staffProfile2.id,
        salonId: salon.id,
        dayOfWeek: day,
        startTime: '10:00',
        endTime: '22:00',
        isAvailable: true,
      },
    });
  }
  console.log('✅ Staff schedules created');

  // ===========================
  // 8. Assign Services to Staff
  // ===========================
  await prisma.staffService.createMany({
    data: [
      { staffId: staffProfile1.id, serviceId: services[0].id }, // Haircut
      { staffId: staffProfile1.id, serviceId: services[1].id }, // Hair Coloring
      { staffId: staffProfile1.id, serviceId: services[4].id }, // Bridal Makeup
      { staffId: staffProfile2.id, serviceId: services[0].id }, // Haircut
      { staffId: staffProfile2.id, serviceId: services[2].id }, // Beard Trim
    ],
    skipDuplicates: true,
  });
  console.log('✅ Staff services assigned');

  // ===========================
  // 9. Create Commission Rules
  // ===========================
  await prisma.commissionRule.createMany({
    data: [
      {
        salonId: salon.id,
        staffId: staffProfile1.id,
        type: 'PERCENTAGE',
        value: 40,
        isActive: true,
      },
      {
        salonId: salon.id,
        staffId: staffProfile2.id,
        type: 'PERCENTAGE',
        value: 35,
        isActive: true,
      },
    ],
    skipDuplicates: true,
  });
  console.log('✅ Commission rules created');

  // ===========================
  // 10. Create Sample Appointments
  // ===========================
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  const apptEnd = new Date(tomorrow);
  apptEnd.setMinutes(apptEnd.getMinutes() + services[0].durationMinutes);

  const appointment1 = await prisma.appointment.create({
    data: {
      salonId: salon.id,
      customerId: customer1.id,
      staffId: staffProfile1.id,
      serviceId: services[0].id,
      startTime: tomorrow,
      endTime: apptEnd,
      status: AppointmentStatus.CONFIRMED,
      totalAmount: services[0].price,
      notes: 'First visit – prefers minimal layers',
    },
  });

  // Create commission record for the appointment
  const commissionAmount = Number(services[0].price) * (40 / 100);
  await prisma.commissionRecord.create({
    data: {
      appointmentId: appointment1.id,
      staffId: staffProfile1.id,
      salonId: salon.id,
      serviceAmount: services[0].price,
      commissionRate: 40,
      commissionAmount: commissionAmount,
      salonRevenue: Number(services[0].price) - commissionAmount,
      status: 'PENDING',
    },
  });

  // Create a past completed appointment with review
  const pastDate = new Date(now);
  pastDate.setDate(pastDate.getDate() - 7);
  pastDate.setHours(14, 0, 0, 0);
  const pastEnd = new Date(pastDate);
  pastEnd.setMinutes(pastEnd.getMinutes() + services[2].durationMinutes);

  const appointment2 = await prisma.appointment.create({
    data: {
      salonId: salon.id,
      customerId: customer2.id,
      staffId: staffProfile2.id,
      serviceId: services[2].id,
      startTime: pastDate,
      endTime: pastEnd,
      status: AppointmentStatus.COMPLETED,
      totalAmount: services[2].price,
    },
  });

  await prisma.review.create({
    data: {
      appointmentId: appointment2.id,
      customerId: customer2.id,
      salonId: salon.id,
      rating: 5,
      comment: 'Excellent service! Nadia did a fantastic job with the beard trim. Highly recommended.',
      isPublic: true,
    },
  });

  console.log('✅ Sample appointments and reviews created');

  // ===========================
  // 11. Create Notifications
  // ===========================
  await prisma.notification.createMany({
    data: [
      {
        userId: customer1.id,
        salonId: salon.id,
        title: 'Appointment Confirmed!',
        message: `Your appointment for Premium Haircut & Styling at Ayesha's Beauty Lounge has been confirmed for tomorrow at 10:00 AM.`,
        type: 'BOOKING_CONFIRMED',
        isRead: false,
      },
      {
        userId: staffUser1.id,
        salonId: salon.id,
        title: 'New Booking',
        message: `New appointment: Bilal Raza has booked Premium Haircut & Styling for tomorrow at 10:00 AM.`,
        type: 'BOOKING_CONFIRMED',
        isRead: false,
      },
    ],
  });
  console.log('✅ Notifications created');

  console.log('\n🎉 Database seeded successfully!');
  console.log('\n📋 Test Credentials:');
  console.log('  Super Admin:  admin@saloncraft.com    / Admin@123!');
  console.log('  Salon Owner:  ayesha@saloncraft.com   / Owner@123!');
  console.log('  Staff 1:      zara.stylist@saloncraft.com / Staff@123!');
  console.log('  Staff 2:      nadia.barber@saloncraft.com / Staff@123!');
  console.log('  Customer 1:   bilal@example.com       / Customer@123!');
  console.log('  Customer 2:   sara@example.com        / Customer@123!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
