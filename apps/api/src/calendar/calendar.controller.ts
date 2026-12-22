import { Controller, Get, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserProfileDto } from '@slotwise/contracts';

@Controller('calendar')
export class CalendarController {
  constructor(private readonly calendarService: CalendarService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getCalendar(
    @CurrentUser() user: UserProfileDto,
    @Query('staffId') staffId?: string,
    @Query('startsAt') startsAt?: string,
    @Query('endsAt') endsAt?: string,
  ) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.calendarService.getCalendar(user.businessId, {
      staffId,
      startsAt,
      endsAt,
    });
  }

  @Get('metrics')
  @UseGuards(JwtAuthGuard)
  async getMetrics(@CurrentUser() user: UserProfileDto) {
    if (!user.businessId) {
      throw new ForbiddenException('User must belong to a business');
    }
    return this.calendarService.getMetrics(user.businessId);
  }
}

