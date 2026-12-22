import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ServiceDto } from '@slotwise/contracts';

@Injectable()
export class ServicesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(businessId: string): Promise<ServiceDto[]> {
    const services = await this.prisma.service.findMany({
      where: { businessId, active: true },
      orderBy: { name: 'asc' },
    });

    return services.map((s) => ({
      id: s.id,
      businessId: s.businessId,
      name: s.name,
      description: s.description || undefined,
      durationMinutes: s.durationMinutes,
      bufferBeforeMinutes: s.bufferBeforeMinutes,
      bufferAfterMinutes: s.bufferAfterMinutes,
      priceMinor: s.priceMinor || undefined,
      active: s.active,
    }));
  }

  async createService(
    businessId: string,
    data: {
      name: string;
      description?: string;
      durationMinutes: number;
      bufferBeforeMinutes?: number;
      bufferAfterMinutes?: number;
      priceMinor?: number;
    },
  ): Promise<ServiceDto> {
    if (data.durationMinutes <= 0) {
      throw new BadRequestException('durationMinutes must be greater than 0');
    }

    const service = await this.prisma.service.create({
      data: {
        businessId,
        name: data.name,
        description: data.description || null,
        durationMinutes: data.durationMinutes,
        bufferBeforeMinutes: data.bufferBeforeMinutes ?? 0,
        bufferAfterMinutes: data.bufferAfterMinutes ?? 15,
        priceMinor: data.priceMinor || null,
        active: true,
      },
    });

    return {
      id: service.id,
      businessId: service.businessId,
      name: service.name,
      description: service.description || undefined,
      durationMinutes: service.durationMinutes,
      bufferBeforeMinutes: service.bufferBeforeMinutes,
      bufferAfterMinutes: service.bufferAfterMinutes,
      priceMinor: service.priceMinor || undefined,
      active: service.active,
    };
  }
}

