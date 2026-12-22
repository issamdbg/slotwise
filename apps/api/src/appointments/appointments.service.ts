import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateOccupiedRange,
  AppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
  AppointmentState,
  assertExpectedVersion,
} from '@slotwise/contracts';

@Injectable()
export class AppointmentsService {
  constructor(private readonly prisma: PrismaService) {}

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  async verifyManagementToken(appointmentId: string, rawToken: string): Promise<boolean> {
    const hashed = this.hashToken(rawToken);
    const tokenRecord = await this.prisma.managementToken.findFirst({
      where: {
        appointmentId,
        tokenHash: hashed,
        expiresAt: { gt: new Date() },
      },
    });
    return !!tokenRecord;
  }

  async getAppointment(appointmentId: string, rawToken?: string): Promise<AppointmentDto> {
    if (rawToken) {
      const valid = await this.verifyManagementToken(appointmentId, rawToken);
      if (!valid) {
        throw new ForbiddenException('Invalid or expired appointment management token');
      }
    }

    const appointment = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        staff: { include: { user: true } },
        customer: true,
      },
    });

    if (!appointment) {
      throw new NotFoundException(`Appointment not found: ${appointmentId}`);
    }

    return {
      id: appointment.id,
      businessId: appointment.businessId,
      serviceId: appointment.serviceId,
      serviceName: appointment.service.name,
      staffId: appointment.staffId,
      staffName: appointment.staff.user.name,
      customerName: appointment.customer.name,
      customerEmail: appointment.customer.emailNormalized,
      startsAt: appointment.startsAt.toISOString(),
      endsAt: appointment.endsAt.toISOString(),
      occupiedStart: appointment.occupiedStart.toISOString(),
      occupiedEnd: appointment.occupiedEnd.toISOString(),
      state: appointment.state as AppointmentState,
      timeZoneSnapshot: appointment.timeZoneSnapshot,
      version: appointment.version,
      createdAt: appointment.createdAt.toISOString(),
    };
  }

  async reschedule(
    appointmentId: string,
    dto: RescheduleAppointmentDto,
    rawToken?: string,
    actorId?: string,
  ): Promise<AppointmentDto> {
    if (rawToken) {
      const valid = await this.verifyManagementToken(appointmentId, rawToken);
      if (!valid) {
        throw new ForbiddenException('Invalid or expired appointment management token');
      }
    }

    const current = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        staff: { include: { user: true } },
        customer: true,
      },
    });

    if (!current) {
      throw new NotFoundException(`Appointment not found: ${appointmentId}`);
    }

    if (current.state === AppointmentState.CANCELED) {
      throw new BadRequestException('Cannot reschedule a canceled appointment');
    }

    // 1. OCC Check
    assertExpectedVersion(current.version, dto.expectedVersion);

    const newStart = new Date(dto.newStartsAt);
    if (isNaN(newStart.getTime())) {
      throw new BadRequestException('Invalid newStartsAt timestamp');
    }

    const range = calculateOccupiedRange(
      newStart,
      current.service.durationMinutes,
      current.service.bufferBeforeMinutes,
      current.service.bufferAfterMinutes,
    );

    // 2. Collision Check against other bookings
    const collision = await this.prisma.appointment.findFirst({
      where: {
        staffId: current.staffId,
        id: { not: current.id },
        state: { not: AppointmentState.CANCELED },
        occupiedStart: { lt: range.occupiedEnd },
        occupiedEnd: { gt: range.occupiedStart },
      },
    });

    if (collision) {
      throw new ConflictException(
        `Reschedule conflict: Target window overlaps with an existing appointment (${range.occupiedStart.toISOString()} - ${range.occupiedEnd.toISOString()})`,
      );
    }

    // 3. Atomic transaction with OCC guard
    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.appointment.updateMany({
        where: {
          id: current.id,
          version: dto.expectedVersion,
        },
        data: {
          startsAt: range.startsAt,
          endsAt: range.endsAt,
          occupiedStart: range.occupiedStart,
          occupiedEnd: range.occupiedEnd,
          state: AppointmentState.RESCHEDULED,
          version: dto.expectedVersion + 1,
        },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'Concurrency conflict: The appointment was modified by another request. Please refresh and try again.',
        );
      }

      await tx.appointmentChange.create({
        data: {
          businessId: current.businessId,
          appointmentId: current.id,
          actorId: actorId || null,
          changeType: 'RESCHEDULED',
          beforeJson: {
            startsAt: current.startsAt.toISOString(),
            endsAt: current.endsAt.toISOString(),
            occupiedStart: current.occupiedStart.toISOString(),
            occupiedEnd: current.occupiedEnd.toISOString(),
            version: current.version,
          },
          afterJson: {
            startsAt: range.startsAt.toISOString(),
            endsAt: range.endsAt.toISOString(),
            occupiedStart: range.occupiedStart.toISOString(),
            occupiedEnd: range.occupiedEnd.toISOString(),
            version: dto.expectedVersion + 1,
            reason: dto.reason || null,
          },
        },
      });

      await tx.outboxEvent.create({
        data: {
          aggregateType: 'APPOINTMENT',
          aggregateId: current.id,
          eventType: 'APPOINTMENT_RESCHEDULED',
          payloadJson: {
            appointmentId: current.id,
            businessId: current.businessId,
            newStartsAt: range.startsAt.toISOString(),
            version: dto.expectedVersion + 1,
          },
        },
      });

      return tx.appointment.findUniqueOrThrow({
        where: { id: current.id },
        include: {
          service: true,
          staff: { include: { user: true } },
          customer: true,
        },
      });
    });

    return {
      id: updated.id,
      businessId: updated.businessId,
      serviceId: updated.serviceId,
      serviceName: updated.service.name,
      staffId: updated.staffId,
      staffName: updated.staff.user.name,
      customerName: updated.customer.name,
      customerEmail: updated.customer.emailNormalized,
      startsAt: updated.startsAt.toISOString(),
      endsAt: updated.endsAt.toISOString(),
      occupiedStart: updated.occupiedStart.toISOString(),
      occupiedEnd: updated.occupiedEnd.toISOString(),
      state: updated.state as AppointmentState,
      timeZoneSnapshot: updated.timeZoneSnapshot,
      version: updated.version,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async cancel(
    appointmentId: string,
    dto: CancelAppointmentDto,
    rawToken?: string,
    actorId?: string,
  ): Promise<{ success: boolean; appointmentId: string; state: AppointmentState }> {
    if (rawToken) {
      const valid = await this.verifyManagementToken(appointmentId, rawToken);
      if (!valid) {
        throw new ForbiddenException('Invalid or expired appointment management token');
      }
    }

    const current = await this.prisma.appointment.findUnique({
      where: { id: appointmentId },
    });

    if (!current) {
      throw new NotFoundException(`Appointment not found: ${appointmentId}`);
    }

    if (current.state === AppointmentState.CANCELED) {
      return {
        success: true,
        appointmentId: current.id,
        state: AppointmentState.CANCELED,
      };
    }

    await this.prisma.$transaction(async (tx) => {
      const whereClause: any = { id: current.id };
      if (dto.expectedVersion !== undefined) {
        whereClause.version = dto.expectedVersion;
      }

      const result = await tx.appointment.updateMany({
        where: whereClause,
        data: {
          state: AppointmentState.CANCELED,
          version: current.version + 1,
        },
      });

      if (result.count === 0) {
        throw new ConflictException('Concurrency conflict while canceling appointment.');
      }

      await tx.appointmentChange.create({
        data: {
          businessId: current.businessId,
          appointmentId: current.id,
          actorId: actorId || null,
          changeType: 'CANCELED',
          afterJson: {
            reason: dto.reason || null,
            canceledAt: new Date().toISOString(),
          },
        },
      });

      await tx.outboxEvent.create({
        data: {
          aggregateType: 'APPOINTMENT',
          aggregateId: current.id,
          eventType: 'APPOINTMENT_CANCELED',
          payloadJson: {
            appointmentId: current.id,
            businessId: current.businessId,
          },
        },
      });
    });

    return {
      success: true,
      appointmentId: current.id,
      state: AppointmentState.CANCELED,
    };
  }
}

