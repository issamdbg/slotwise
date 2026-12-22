import {
  BusinessDto,
  ServiceDto,
  StaffProfileDto,
  AvailableSlot,
  CreateBookingDto,
  BookingResponseDto,
  AppointmentDto,
  RescheduleAppointmentDto,
  CancelAppointmentDto,
  AuthResponseDto,
} from '@slotwise/contracts';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4003';

async function fetchJson<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `Request failed with status ${res.status}`);
  }

  return res.json();
}

export const api = {
  // Public booking
  async getBusiness(slug: string): Promise<BusinessDto> {
    return fetchJson<BusinessDto>(`/b/${slug}`);
  },

  async getAvailableSlots(
    slug: string,
    serviceId: string,
    date: string,
    staffId?: string,
  ): Promise<AvailableSlot[]> {
    const params = new URLSearchParams({ serviceId, date });
    if (staffId) params.append('staffId', staffId);
    return fetchJson<AvailableSlot[]>(`/b/${slug}/slots?${params.toString()}`);
  },

  async createBooking(slug: string, dto: CreateBookingDto): Promise<BookingResponseDto> {
    return fetchJson<BookingResponseDto>(`/b/${slug}/book`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  // Appointment management
  async getAppointment(id: string, token?: string): Promise<AppointmentDto> {
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return fetchJson<AppointmentDto>(`/appointments/${id}${query}`);
  },

  async rescheduleAppointment(
    id: string,
    dto: RescheduleAppointmentDto,
    token?: string,
  ): Promise<AppointmentDto> {
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return fetchJson<AppointmentDto>(`/appointments/${id}/reschedule${query}`, {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  },

  async cancelAppointment(
    id: string,
    dto: CancelAppointmentDto,
    token?: string,
  ): Promise<{ success: boolean; appointmentId: string }> {
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return fetchJson<{ success: boolean; appointmentId: string }>(
      `/appointments/${id}/cancel${query}`,
      {
        method: 'POST',
        body: JSON.stringify(dto),
      },
    );
  },

  // Auth
  async login(email: string, password = 'password123'): Promise<AuthResponseDto> {
    return fetchJson<AuthResponseDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  // Internal dashboard
  async getCalendar(
    token: string,
    params?: { staffId?: string; startsAt?: string; endsAt?: string },
  ): Promise<AppointmentDto[]> {
    const query = new URLSearchParams();
    if (params?.staffId) query.append('staffId', params.staffId);
    if (params?.startsAt) query.append('startsAt', params.startsAt);
    if (params?.endsAt) query.append('endsAt', params.endsAt);
    return fetchJson<AppointmentDto[]>(`/calendar?${query.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getCalendarMetrics(token: string): Promise<any> {
    return fetchJson<any>('/calendar/metrics', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getServices(token: string): Promise<ServiceDto[]> {
    return fetchJson<ServiceDto[]>('/services', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async getStaff(token: string): Promise<StaffProfileDto[]> {
    return fetchJson<StaffProfileDto[]>('/staff', {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};

