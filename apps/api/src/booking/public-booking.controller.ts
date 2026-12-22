import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { PublicBookingService } from './public-booking.service';
import { CreateBookingDto } from '@slotwise/contracts';

@Controller()
export class PublicBookingController {
  constructor(private readonly bookingService: PublicBookingService) {}

  @Get('b/:slug')
  async getBusiness(@Param('slug') slug: string) {
    return this.bookingService.getBusinessBySlug(slug);
  }

  @Get('b/:slug/slots')
  async getSlots(
    @Param('slug') slug: string,
    @Query('serviceId') serviceId: string,
    @Query('staffId') staffId: string | undefined,
    @Query('date') date: string,
  ) {
    return this.bookingService.getAvailableSlots({
      businessSlug: slug,
      serviceId,
      staffId: staffId || undefined,
      date,
    });
  }

  @Post('b/:slug/book')
  async createBooking(
    @Param('slug') slug: string,
    @Body() body: CreateBookingDto,
  ) {
    return this.bookingService.createBooking(slug, body);
  }
}

