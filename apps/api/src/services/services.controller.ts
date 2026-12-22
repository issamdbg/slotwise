import { Controller, Get, Post, Body, UseGuards, ForbiddenException } from '@nestjs/common';
import { ServicesService } from './services.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserRole, UserProfileDto } from '@slotwise/contracts';

@Controller('services')
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getServices(@CurrentUser() user: UserProfileDto) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.servicesService.findAll(user.businessId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS_OWNER)
  async createService(
    @Body()
    body: {
      name: string;
      description?: string;
      durationMinutes: number;
      bufferBeforeMinutes?: number;
      bufferAfterMinutes?: number;
      priceMinor?: number;
    },
    @CurrentUser() user: UserProfileDto,
  ) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.servicesService.createService(user.businessId, body);
  }
}

