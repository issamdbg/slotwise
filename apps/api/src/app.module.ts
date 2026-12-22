import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ServicesModule } from './services/services.module';
import { StaffModule } from './staff/staff.module';
import { PublicBookingModule } from './booking/public-booking.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { CalendarModule } from './calendar/calendar.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ServicesModule,
    StaffModule,
    PublicBookingModule,
    AppointmentsModule,
    CalendarModule,
    HealthModule,
  ],
})
export class AppModule {}
