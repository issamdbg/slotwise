import {
  PrismaClient,
  UserRole,
  Weekday,
  AppointmentState,
  ExceptionKind,
  ReminderState,
} from '@prisma/client';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SlotWise scheduling database...');

  // 1. Delete in reverse dependency order
  await prisma.outboxEvent.deleteMany();
  await prisma.reminder.deleteMany();
  await prisma.managementToken.deleteMany();
  await prisma.bookingRequest.deleteMany();
  await prisma.appointmentChange.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.availabilityException.deleteMany();
  await prisma.availabilityRule.deleteMany();
  await prisma.staffService.deleteMany();
  await prisma.service.deleteMany();
  await prisma.staffProfile.deleteMany();
  await prisma.businessMember.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.business.deleteMany();

  // 2. Hash default password
  const passwordHash = await argon2.hash('Password123!', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
  });

  // 3. Create Business
  const business = await prisma.business.create({
    data: {
      slug: 'apex-advisory',
      name: 'Apex Strategic Advisory',
      defaultTimeZone: 'America/New_York',
      bookingHorizonDays: 30,
      minLeadMinutes: 120, // 2 hours
    },
  });

  // 4. Create Users
  const owner = await prisma.user.create({
    data: {
      email: 'owner@apexadvisory.com',
      name: 'Alexander Cross (Owner)',
      passwordHash,
      role: UserRole.BUSINESS_OWNER,
      businessId: business.id,
    },
  });

  const consultant = await prisma.user.create({
    data: {
      email: 'marcus.consultant@apexadvisory.com',
      name: 'Marcus Brody (Principal Consultant)',
      passwordHash,
      role: UserRole.STAFF_MEMBER,
      businessId: business.id,
    },
  });

  const tutor = await prisma.user.create({
    data: {
      email: 'sophie.tutor@apexadvisory.com',
      name: 'Sophie Laurent (London Lead)',
      passwordHash,
      role: UserRole.STAFF_MEMBER,
      businessId: business.id,
    },
  });

  const customerUser = await prisma.user.create({
    data: {
      email: 'david.client@gmail.com',
      name: 'David Sterling',
      passwordHash,
      role: UserRole.CUSTOMER,
    },
  });

  // 5. Create Staff Profiles
  const staff1 = await prisma.staffProfile.create({
    data: {
      businessId: business.id,
      userId: consultant.id,
      timeZone: 'America/New_York',
      active: true,
    },
  });

  const staff2 = await prisma.staffProfile.create({
    data: {
      businessId: business.id,
      userId: tutor.id,
      timeZone: 'Europe/London',
      active: true,
    },
  });

  // 6. Create Services with Durations & Buffers
  const srv1 = await prisma.service.create({
    data: {
      businessId: business.id,
      name: 'Executive Strategy Consultation',
      description: 'Comprehensive 45-minute roadmap consultation with 15-minute post-session notes buffer.',
      durationMinutes: 45,
      bufferBeforeMinutes: 0,
      bufferAfterMinutes: 15, // Total occupied: 60 mins
      priceMinor: 25000,
      active: true,
    },
  });

  const srv2 = await prisma.service.create({
    data: {
      businessId: business.id,
      name: 'Technical Architecture Deep Dive',
      description: '60-minute systems design session with 15-minute pre-buffer and 15-minute post-buffer.',
      durationMinutes: 60,
      bufferBeforeMinutes: 15,
      bufferAfterMinutes: 15, // Total occupied: 90 mins
      priceMinor: 35000,
      active: true,
    },
  });

  // Assign staff to services
  await prisma.staffService.createMany({
    data: [
      { businessId: business.id, staffId: staff1.id, serviceId: srv1.id },
      { businessId: business.id, staffId: staff1.id, serviceId: srv2.id },
      { businessId: business.id, staffId: staff2.id, serviceId: srv1.id },
    ],
  });

  // 7. Create Availability Rules (Mon - Fri 09:00 - 17:00)
  const weekdays = [
    Weekday.MONDAY,
    Weekday.TUESDAY,
    Weekday.WEDNESDAY,
    Weekday.THURSDAY,
    Weekday.FRIDAY,
  ];

  for (const wd of weekdays) {
    await prisma.availabilityRule.create({
      data: {
        businessId: business.id,
        staffId: staff1.id,
        weekday: wd,
        localStart: '09:00',
        localEnd: '17:00',
      },
    });

    await prisma.availabilityRule.create({
      data: {
        businessId: business.id,
        staffId: staff2.id,
        weekday: wd,
        localStart: '10:00',
        localEnd: '16:00',
      },
    });
  }

  // 8. Create Customer Record
  const customer = await prisma.customer.create({
    data: {
      businessId: business.id,
      userId: customerUser.id,
      name: 'David Sterling',
      emailNormalized: 'david.client@gmail.com',
      phone: '+1-555-019-2834',
    },
  });

  // 9. Create Sample Appointment for Tomorrow at 14:00 UTC
  const startsAt = new Date(Date.now() + 86400000);
  startsAt.setUTCHours(14, 0, 0, 0); // 14:00 UTC
  const endsAt = new Date(startsAt.getTime() + 45 * 60 * 1000); // 14:45 UTC
  const occupiedStart = startsAt;
  const occupiedEnd = new Date(endsAt.getTime() + 15 * 60 * 1000); // 15:00 UTC

  const appointment = await prisma.appointment.create({
    data: {
      businessId: business.id,
      staffId: staff1.id,
      serviceId: srv1.id,
      customerId: customer.id,
      startsAt,
      endsAt,
      occupiedStart,
      occupiedEnd,
      state: AppointmentState.CONFIRMED,
      timeZoneSnapshot: 'America/New_York',
      version: 1,
    },
  });

  // Create Management Token
  const rawToken = 'demo_mgmt_token_apex_david_123';
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await prisma.managementToken.create({
    data: {
      appointmentId: appointment.id,
      tokenHash,
      purpose: 'MANAGE',
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

