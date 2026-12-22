import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppointmentState } from '@slotwise/contracts';

@Injectable()
export class CalendarService {
  constructor(private readonly prisma: PrismaService) {}

  async getCalendar(
    businessId: string,
    params: { staffId?: string; startsAt?: string; endsAt?: string },
  ) {
    const where: any = { businessId };

    if (params.staffId) {
      where.staffId = params.staffId;
    }

    if (params.startsAt || params.endsAt) {
      where.startsAt = {};
      if (params.startsAt) {
        where.startsAt.gte = new Date(params.startsAt);
      }
      if (params.endsAt) {
        where.startsAt.lte = new Date(params.endsAt);
      }
    }

    const appointments = await this.prisma.appointment.findMany({
      where,
      include: {
        service: true,
        staff: { include: { user: true } },
        customer: true,
      },
      orderBy: { startsAt: 'asc' },
    });

    return appointments.map((a) => ({
      id: a.id,
      businessId: a.businessId,
      serviceId: a.serviceId,
      serviceName: a.service.name,
      staffId: a.staffId,
      staffName: a.staff.user.name,
      customerName: a.customer.name,
      customerEmail: a.customer.emailNormalized,
      customerPhone: a.customer.phone,
      startsAt: a.startsAt.toISOString(),
      endsAt: a.endsAt.toISOString(),
      occupiedStart: a.occupiedStart.toISOString(),
      occupiedEnd: a.occupiedEnd.toISOString(),
      state: a.state,
      timeZoneSnapshot: a.timeZoneSnapshot,
      version: a.version,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  async getMetrics(businessId: string) {
    const total = await this.prisma.appointment.count({ where: { businessId } });
    const confirmed = await this.prisma.appointment.count({
      where: { businessId, state: AppointmentState.CONFIRMED },
    });
    const rescheduled = await this.prisma.appointment.count({
      where: { businessId, state: AppointmentState.RESCHEDULED },
    });
    const canceled = await this.prisma.appointment.count({
      where: { businessId, state: AppointmentState.CANCELED },
    });
    const completed = await this.prisma.appointment.count({
      where: { businessId, state: AppointmentState.COMPLETED },
    });

    const activeServices = await this.prisma.service.count({
      where: { businessId, active: true },
    });
    const activeStaff = await this.prisma.staffProfile.count({
      where: { businessId, active: true },
    });

    return {
      total,
      confirmed,
      rescheduled,
      canceled,
      completed,
      activeServices,
      activeStaff,
    };
  }
}

