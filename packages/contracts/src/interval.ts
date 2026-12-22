import { AppointmentState } from './enums.js';

export class BookingCollisionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BookingCollisionError';
  }
}

export interface OccupiedInterval {
  id?: string;
  staffId: string;
  startsAt: Date;
  endsAt: Date;
  occupiedStart: Date;
  occupiedEnd: Date;
  state: AppointmentState;
}

export function calculateOccupiedRange(
  startsAt: Date,
  durationMinutes: number,
  bufferBeforeMinutes = 0,
  bufferAfterMinutes = 0
): {
  startsAt: Date;
  endsAt: Date;
  occupiedStart: Date;
  occupiedEnd: Date;
} {
  const startMs = startsAt.getTime();
  if (isNaN(startMs)) {
    throw new BookingCollisionError('Invalid startsAt timestamp');
  }
  if (durationMinutes <= 0) {
    throw new BookingCollisionError(`durationMinutes must be positive (got ${durationMinutes})`);
  }
  if (bufferBeforeMinutes < 0 || bufferAfterMinutes < 0) {
    throw new BookingCollisionError('Buffers cannot be negative');
  }

  const occupiedStart = new Date(startMs - bufferBeforeMinutes * 60 * 1000);
  const endsAt = new Date(startMs + durationMinutes * 60 * 1000);
  const occupiedEnd = new Date(endsAt.getTime() + bufferAfterMinutes * 60 * 1000);

  return {
    startsAt,
    endsAt,
    occupiedStart,
    occupiedEnd,
  };
}

/**
 * Checks whether a proposed occupied range collides with an existing appointment for the staff member.
 * Active occupied intervals [start, end) overlap if:
 * (proposedStart < existingEnd) && (proposedEnd > existingStart)
 * Canceled appointments do not block intervals.
 */
export function hasIntervalCollision(
  proposed: { staffId: string; occupiedStart: Date; occupiedEnd: Date },
  existingList: OccupiedInterval[],
  excludeAppointmentId?: string
): boolean {
  const pStart = proposed.occupiedStart.getTime();
  const pEnd = proposed.occupiedEnd.getTime();

  for (const existing of existingList) {
    if (excludeAppointmentId && existing.id === excludeAppointmentId) {
      continue;
    }
    if (existing.staffId !== proposed.staffId) {
      continue;
    }
    if (existing.state === AppointmentState.CANCELED) {
      continue;
    }

    const eStart = new Date(existing.occupiedStart).getTime();
    const eEnd = new Date(existing.occupiedEnd).getTime();

    if (pStart < eEnd && pEnd > eStart) {
      return true;
    }
  }

  return false;
}

export function assertNoIntervalCollision(
  proposed: { staffId: string; occupiedStart: Date; occupiedEnd: Date },
  existingList: OccupiedInterval[],
  excludeAppointmentId?: string
): void {
  if (hasIntervalCollision(proposed, existingList, excludeAppointmentId)) {
    throw new BookingCollisionError(
      `Booking collision: Staff member ${proposed.staffId} has an existing appointment overlapping with occupied window ${proposed.occupiedStart.toISOString()} - ${proposed.occupiedEnd.toISOString()}`
    );
  }
}

