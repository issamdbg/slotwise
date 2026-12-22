import { calculateOccupiedRange, hasIntervalCollision, OccupiedInterval } from './interval.js';

export interface AvailableSlot {
  startsAt: string; // ISO string
  endsAt: string;   // ISO string
  staffId: string;
  staffName: string;
  serviceId: string;
  durationMinutes: number;
}

export function generateCandidateSlots(params: {
  staffId: string;
  staffName: string;
  serviceId: string;
  durationMinutes: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  windowStart: Date;
  windowEnd: Date;
  stepMinutes?: number;
  existingAppointments: OccupiedInterval[];
  excludeAppointmentId?: string;
}): AvailableSlot[] {
  const step = params.stepMinutes || 15;
  const slots: AvailableSlot[] = [];

  let currentStartMs = params.windowStart.getTime();
  const endMs = params.windowEnd.getTime();
  const totalOccupiedDurationMs =
    (params.bufferBeforeMinutes + params.durationMinutes + params.bufferAfterMinutes) * 60 * 1000;

  while (currentStartMs + params.durationMinutes * 60 * 1000 <= endMs) {
    const candidateStartsAt = new Date(currentStartMs);
    const range = calculateOccupiedRange(
      candidateStartsAt,
      params.durationMinutes,
      params.bufferBeforeMinutes,
      params.bufferAfterMinutes
    );

    // Check if range exceeds windowEnd
    if (range.occupiedEnd.getTime() > endMs) {
      break;
    }

    // Check collision against existing bookings
    const collides = hasIntervalCollision(
      {
        staffId: params.staffId,
        occupiedStart: range.occupiedStart,
        occupiedEnd: range.occupiedEnd,
      },
      params.existingAppointments,
      params.excludeAppointmentId
    );

    if (!collides) {
      slots.push({
        startsAt: range.startsAt.toISOString(),
        endsAt: range.endsAt.toISOString(),
        staffId: params.staffId,
        staffName: params.staffName,
        serviceId: params.serviceId,
        durationMinutes: params.durationMinutes,
      });
    }

    currentStartMs += step * 60 * 1000;
  }

  return slots;
}

