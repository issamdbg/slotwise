import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StaffProfileDto, Weekday, ExceptionKind } from '@slotwise/contracts';

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  async findByBusiness(businessId: string): Promise<StaffProfileDto[]> {
    const profiles = await this.prisma.staffProfile.findMany({
      where: { businessId, active: true },
      include: {
        user: true,
        services: {
          include: {
            service: true,
          },
        },
      },
      orderBy: { user: { name: 'asc' } },
    });

    return profiles.map((p) => ({
      id: p.id,
      userId: p.userId,
      name: p.user.name,
      email: p.user.email,
      timeZone: p.timeZone,
      active: p.active,
      services: p.services.map((s) => ({
        id: s.service.id,
        businessId: s.service.businessId,
        name: s.service.name,
        description: s.service.description || undefined,
        durationMinutes: s.service.durationMinutes,
        bufferBeforeMinutes: s.service.bufferBeforeMinutes,
        bufferAfterMinutes: s.service.bufferAfterMinutes,
        priceMinor: s.service.priceMinor || undefined,
        active: s.service.active,
      })),
    }));
  }

  async getStaffDetails(staffId: string) {
    const staff = await this.prisma.staffProfile.findUnique({
      where: { id: staffId },
      include: {
        user: true,
        rules: true,
        exceptions: true,
        services: {
          include: { service: true },
        },
      },
    });

    if (!staff) {
      throw new NotFoundException(`Staff profile not found: ${staffId}`);
    }

    return staff;
  }

  async setAvailabilityRule(
    businessId: string,
    staffId: string,
    rule: {
      weekday: Weekday;
      localStart: string;
      localEnd: string;
    },
  ) {
    // Delete existing rule for this weekday
    await this.prisma.availabilityRule.deleteMany({
      where: { staffId, weekday: rule.weekday },
    });

    return this.prisma.availabilityRule.create({
      data: {
        businessId,
        staffId,
        weekday: rule.weekday,
        localStart: rule.localStart,
        localEnd: rule.localEnd,
      },
    });
  }

  async addException(
    businessId: string,
    staffId: string,
    exception: {
      localDate: string;
      kind: ExceptionKind;
      localStart?: string;
      localEnd?: string;
    },
  ) {
    return this.prisma.availabilityException.create({
      data: {
        businessId,
        staffId,
        localDate: exception.localDate,
        kind: exception.kind,
        localStart: exception.localStart || null,
        localEnd: exception.localEnd || null,
      },
    });
  }

  async assignService(businessId: string, staffId: string, serviceId: string) {
    return this.prisma.staffService.upsert({
      where: {
        staffId_serviceId: { staffId, serviceId },
      },
      create: {
        businessId,
        staffId,
        serviceId,
      },
      update: {},
    });
  }
}

