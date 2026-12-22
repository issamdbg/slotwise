import { Controller, Get, Post, Body, Param, UseGuards, ForbiddenException } from '@nestjs/common';
import { StaffService } from './staff.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserRole, UserProfileDto, Weekday, ExceptionKind } from '@slotwise/contracts';

@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getStaff(@CurrentUser() user: UserProfileDto) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.staffService.findByBusiness(user.businessId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async getStaffDetails(@Param('id') id: string) {
    return this.staffService.getStaffDetails(id);
  }

  @Post(':id/rules')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS_OWNER, UserRole.SCHEDULER)
  async setRule(
    @Param('id') staffId: string,
    @Body() body: { weekday: Weekday; localStart: string; localEnd: string },
    @CurrentUser() user: UserProfileDto,
  ) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.staffService.setAvailabilityRule(user.businessId, staffId, body);
  }

  @Post(':id/exceptions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS_OWNER, UserRole.SCHEDULER)
  async addException(
    @Param('id') staffId: string,
    @Body() body: { localDate: string; kind: ExceptionKind; localStart?: string; localEnd?: string },
    @CurrentUser() user: UserProfileDto,
  ) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.staffService.addException(user.businessId, staffId, body);
  }

  @Post(':id/services/:serviceId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS_OWNER)
  async assignService(
    @Param('id') staffId: string,
    @Param('serviceId') serviceId: string,
    @CurrentUser() user: UserProfileDto,
  ) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.staffService.assignService(user.businessId, staffId, serviceId);
  }
}

