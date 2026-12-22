import {
  UserRole,
  AppointmentState,
  Weekday,
  ExceptionKind,
  ReminderState,
} from './enums.js';

export interface UserProfileDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  businessId?: string;
  createdAt: string;
}

export interface AuthResponseDto {
  token: string;
  user: UserProfileDto;
}

export interface ServiceDto {
  id: string;
  businessId: string;
  name: string;
  description?: string;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  priceMinor?: number;
  active: boolean;
}

export interface StaffProfileDto {
  id: string;
  userId: string;
  name: string;
  email: string;
  timeZone: string;
  active: boolean;
  services: ServiceDto[];
}

export interface BusinessDto {
  id: string;
  slug: string;
  name: string;
  defaultTimeZone: string;
  bookingHorizonDays: number;
  minLeadMinutes: number;
  services: ServiceDto[];
  staff: StaffProfileDto[];
}

export interface CreateBookingDto {
  serviceId: string;
  staffId: string;
  startsAt: string; // ISO 8601 string
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  notes?: string;
  idempotencyKey?: string;
}

export interface BookingResponseDto {
  appointmentId: string;
  startsAt: string;
  endsAt: string;
  serviceName: string;
  staffName: string;
  managementToken: string;
  managementUrl: string;
  state: AppointmentState;
}

export interface AppointmentDto {
  id: string;
  businessId: string;
  serviceId: string;
  serviceName: string;
  staffId: string;
  staffName: string;
  customerName: string;
  customerEmail: string;
  startsAt: string;
  endsAt: string;
  occupiedStart: string;
  occupiedEnd: string;
  state: AppointmentState;
  timeZoneSnapshot: string;
  version: number;
  createdAt: string;
}

export interface RescheduleAppointmentDto {
  newStartsAt: string;
  expectedVersion: number;
  reason?: string;
}

export interface CancelAppointmentDto {
  expectedVersion?: number;
  reason?: string;
}

