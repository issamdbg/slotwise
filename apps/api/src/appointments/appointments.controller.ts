import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Headers,
  UseGuards,
  Optional,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import {
  RescheduleAppointmentDto,
  CancelAppointmentDto,
} from '@slotwise/contracts';

@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Get(':id')
  async getAppointment(
    @Param('id') id: string,
    @Query('token') token?: string,
  ) {
    return this.appointmentsService.getAppointment(id, token);
  }

  @Post(':id/reschedule')
  async reschedule(
    @Param('id') id: string,
    @Body() body: RescheduleAppointmentDto,
    @Query('token') token?: string,
  ) {
    return this.appointmentsService.reschedule(id, body, token);
  }

  @Post(':id/cancel')
  async cancel(
    @Param('id') id: string,
    @Body() body: CancelAppointmentDto,
    @Query('token') token?: string,
  ) {
    return this.appointmentsService.cancel(id, body, token);
  }
}

