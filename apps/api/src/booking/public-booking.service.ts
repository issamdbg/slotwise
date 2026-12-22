import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateOccupiedRange,
  generateCandidateSlots,
  hasIntervalCollision,
  AvailableSlot,
  BookingResponseDto,
  CreateBookingDto,
  Weekday,
  ExceptionKind,
  AppointmentState,
} from '@slotwise/contracts';

@Injectable()
export class PublicBookingService {
  constructor(private readonly prisma: PrismaService) {}

  async getBusinessBySlug(slug: string) {
    const business = await this.prisma.business.findUnique({
      where: { slug },
      include: {
        services: {
          where: { active: true },
        },
        staffProfiles: {
          where: { active: true },
          include: {
            user: {
              select: { name: true, email: true },
            },
            services: true,
          },
        },
      },
    });

    if (!business) {
      throw new NotFoundException(`Business not found for slug: ${slug}`);
    }

    return business;
  }

  private getWeekdayFromDate(dateStr: string): Weekday {
    const date = new Date(`${dateStr}T12:00:00Z`);
    const day = date.getUTCDay(); // 0 is Sunday, 1 is Monday
    const map: Record<number, Weekday> = {
      0: Weekday.SUNDAY,
      1: Weekday.MONDAY,
      2: Weekday.TUESDAY,
      3: Weekday.WEDNESDAY,
      4: Weekday.THURSDAY,
      5: Weekday.FRIDAY,
      6: Weekday.SATURDAY,
    };
    return map[day];
  }

  async getAvailableSlots(params: {
    businessSlug: string;
    serviceId: string;
    staffId?: string;
    date: string; // "YYYY-MM-DD"
  }): Promise<AvailableSlot[]> {
    const business = await this.prisma.business.findUnique({
      where: { slug: params.businessSlug },
    });
    if (!business) {
      throw new NotFoundException(`Business not found: ${params.businessSlug}`);
    }

    const service = await this.prisma.service.findFirst({
      where: { id: params.serviceId, businessId: business.id, active: true },
    });
    if (!service) {
      throw new NotFoundException(`Service not found or inactive`);
    }

    // Determine eligible staff
    const staffQuery: any = {
      businessId: business.id,
      active: true,
      services: {
        some: { serviceId: service.id },
      },
    };
    if (params.staffId) {
      staffQuery.id = params.staffId;
    }

    const eligibleStaff = await this.prisma.staffProfile.findMany({
      where: staffQuery,
      include: {
        user: true,
        rules: true,
        exceptions: {
          where: { localDate: params.date },
        },
      },
    });

    const targetWeekday = this.getWeekdayFromDate(params.date);
    const minLeadMs = Date.now() + business.minLeadMinutes * 60 * 1000;
    const allSlots: AvailableSlot[] = [];

    for (const staff of eligibleStaff) {
      let startTimeStr: string | null = null;
      let endTimeStr: string | null = null;

      // Check exceptions first
      const exception = staff.exceptions[0];
      if (exception) {
        if (exception.kind === ExceptionKind.CLOSED) {
          continue; // Staff off today
        } else if (exception.kind === ExceptionKind.OVERRIDE_HOURS && exception.localStart && exception.localEnd) {
          startTimeStr = exception.localStart;
          endTimeStr = exception.localEnd;
        }
      }

      // If no exception, check standard rules
      if (!startTimeStr || !endTimeStr) {
        const rule = staff.rules.find((r) => r.weekday === targetWeekday);
        if (!rule) {
          continue; // No rule configured for this day
        }
        startTimeStr = rule.localStart;
        endTimeStr = rule.localEnd;
      }

      const windowStart = new Date(`${params.date}T${startTimeStr}:00.000Z`);
      const windowEnd = new Date(`${params.date}T${endTimeStr}:00.000Z`);

      if (windowEnd <= windowStart) {
        continue;
      }

      // Fetch existing appointments for this staff member
      const existingAppointments = await this.prisma.appointment.findMany({
        where: {
          staffId: staff.id,
          state: { not: AppointmentState.CANCELED },
          occupiedEnd: { gte: windowStart },
          occupiedStart: { lte: windowEnd },
        },
      });

      const staffSlots = generateCandidateSlots({
        staffId: staff.id,
        staffName: staff.user.name,
        serviceId: service.id,
        durationMinutes: service.durationMinutes,
        bufferBeforeMinutes: service.bufferBeforeMinutes,
        bufferAfterMinutes: service.bufferAfterMinutes,
        windowStart,
        windowEnd,
        stepMinutes: 15,
        existingAppointments: existingAppointments.map((a) => ({
          id: a.id,
          staffId: a.staffId,
          startsAt: a.startsAt,
          endsAt: a.endsAt,
          occupiedStart: a.occupiedStart,
          occupiedEnd: a.occupiedEnd,
          state: a.state as AppointmentState,
        })),
      });

      // Filter lead time
      const validSlots = staffSlots.filter((s) => new Date(s.startsAt).getTime() >= minLeadMs);
      allSlots.push(...validSlots);
    }

    return allSlots.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  }

  async createBooking(
    businessSlug: string,
    dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    const business = await this.prisma.business.findUnique({
      where: { slug: businessSlug },
    });
    if (!business) {
      throw new NotFoundException(`Business not found: ${businessSlug}`);
    }

    // 1. Idempotency Check
    if (dto.idempotencyKey) {
      const existingReq = await this.prisma.bookingRequest.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (existingReq) {
        const appointment = await this.prisma.appointment.findUnique({
          where: { id: existingReq.appointmentId },
          include: { service: true, staff: { include: { user: true } }, tokens: true },
        });
        if (appointment) {
          const rawToken = appointment.tokens[0]?.tokenHash || 'token-already-issued';
          return {
            appointmentId: appointment.id,
            startsAt: appointment.startsAt.toISOString(),
            endsAt: appointment.endsAt.toISOString(),
            serviceName: appointment.service.name,
            staffName: appointment.staff.user.name,
            managementToken: rawToken,
            managementUrl: `/booking/${appointment.id}/manage?token=${rawToken}`,
            state: appointment.state as AppointmentState,
          };
        }
      }
    }

    const service = await this.prisma.service.findFirst({
      where: { id: dto.serviceId, businessId: business.id, active: true },
    });
    if (!service) {
      throw new NotFoundException(`Service not found or inactive`);
    }

    const staff = await this.prisma.staffProfile.findFirst({
      where: { id: dto.staffId, businessId: business.id, active: true },
      include: { user: true },
    });
    if (!staff) {
      throw new NotFoundException(`Staff profile not found or inactive`);
    }

    const requestedStart = new Date(dto.startsAt);
    if (isNaN(requestedStart.getTime())) {
      throw new BadRequestException('Invalid startsAt ISO date string');
    }

    const minLeadMs = Date.now() + business.minLeadMinutes * 60 * 1000;
    if (requestedStart.getTime() < minLeadMs) {
      throw new BadRequestException(
        `Appointment must be scheduled at least ${business.minLeadMinutes} minutes in advance`,
      );
    }

    const range = calculateOccupiedRange(
      requestedStart,
      service.durationMinutes,
      service.bufferBeforeMinutes,
      service.bufferAfterMinutes,
    );

    // Concurrency isolation: Execute in serializable transaction
    const rawManagementToken = crypto.randomUUID();
    const tokenHash = crypto.createHash('sha256').update(rawManagementToken).digest('hex');

    return this.prisma.$transaction(async (tx) => {
      // Check collision
      const conflicting = await tx.appointment.findFirst({
        where: {
          staffId: staff.id,
          state: { not: AppointmentState.CANCELED },
          occupiedStart: { lt: range.occupiedEnd },
          occupiedEnd: { gt: range.occupiedStart },
        },
      });

      if (conflicting) {
        throw new ConflictException(
          `Staff member is not available during requested time window (${range.occupiedStart.toISOString()} - ${range.occupiedEnd.toISOString()})`,
        );
      }

      // Upsert Customer
      const normalizedEmail = dto.customerEmail.toLowerCase().trim();
      const customer = await tx.customer.upsert({
        where: {
          businessId_emailNormalized: {
            businessId: business.id,
            emailNormalized: normalizedEmail,
          },
        },
        create: {
          businessId: business.id,
          emailNormalized: normalizedEmail,
          name: dto.customerName.trim(),
          phone: dto.customerPhone?.trim() || null,
        },
        update: {
          name: dto.customerName.trim(),
          phone: dto.customerPhone?.trim() || undefined,
        },
      });

      // Create Appointment
      const appointment = await tx.appointment.create({
        data: {
          businessId: business.id,
          staffId: staff.id,
          serviceId: service.id,
          customerId: customer.id,
          startsAt: range.startsAt,
          endsAt: range.endsAt,
          occupiedStart: range.occupiedStart,
          occupiedEnd: range.occupiedEnd,
          state: AppointmentState.CONFIRMED,
          timeZoneSnapshot: staff.timeZone,
          version: 1,
        },
      });

      // Create Management Token
      await tx.managementToken.create({
        data: {
          appointmentId: appointment.id,
          tokenHash,
          purpose: 'MANAGE',
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        },
      });

      // Create Audit Log Entry
      await tx.appointmentChange.create({
        data: {
          businessId: business.id,
          appointmentId: appointment.id,
          changeType: 'CREATED',
          afterJson: {
            startsAt: range.startsAt.toISOString(),
            endsAt: range.endsAt.toISOString(),
            occupiedStart: range.occupiedStart.toISOString(),
            occupiedEnd: range.occupiedEnd.toISOString(),
            customerEmail: normalizedEmail,
          },
        },
      });

      // Save Idempotency Key
      if (dto.idempotencyKey) {
        await tx.bookingRequest.create({
          data: {
            businessId: business.id,
            idempotencyKey: dto.idempotencyKey,
            customerScope: normalizedEmail,
            appointmentId: appointment.id,
          },
        });
      }

      // Emit Outbox Event for Reminders & Notifications
      await tx.outboxEvent.create({
        data: {
          aggregateType: 'APPOINTMENT',
          aggregateId: appointment.id,
          eventType: 'APPOINTMENT_CONFIRMED',
          payloadJson: {
            appointmentId: appointment.id,
            businessId: business.id,
            customerEmail: normalizedEmail,
            startsAt: range.startsAt.toISOString(),
            staffName: staff.user.name,
            serviceName: service.name,
          },
        },
      });

      return {
        appointmentId: appointment.id,
        startsAt: appointment.startsAt.toISOString(),
        endsAt: appointment.endsAt.toISOString(),
        serviceName: service.name,
        staffName: staff.user.name,
        managementToken: rawManagementToken,
        managementUrl: `/booking/${appointment.id}/manage?token=${rawManagementToken}`,
        state: appointment.state as AppointmentState,
      };
    });
  }
}

