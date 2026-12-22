import { describe, it, expect } from 'vitest';
import {
  generateCandidateSlots,
  AppointmentState,
  OccupiedInterval,
} from '../../packages/contracts/src/index.js';

describe('Candidate Slot Generation', () => {
  it('generates non-overlapping candidate slots within window', () => {
    // 09:00 to 12:00 window, 30 min duration, 0 buffer before, 0 buffer after, step 30 mins
    const windowStart = new Date('2026-11-16T09:00:00.000Z');
    const windowEnd = new Date('2026-11-16T12:00:00.000Z');

    const slots = generateCandidateSlots({
      staffId: 'staff-1',
      staffName: 'Dr. Sarah Lin',
      serviceId: 'srv-1',
      durationMinutes: 30,
      bufferBeforeMinutes: 0,
      bufferAfterMinutes: 0,
      windowStart,
      windowEnd,
      stepMinutes: 30,
      existingAppointments: [],
    });

    // 09:00, 09:30, 10:00, 10:30, 11:00, 11:30 -> 6 slots
    expect(slots.length).toBe(6);
    expect(slots[0].startsAt).toBe('2026-11-16T09:00:00.000Z');
    expect(slots[0].endsAt).toBe('2026-11-16T09:30:00.000Z');
    expect(slots[5].startsAt).toBe('2026-11-16T11:30:00.000Z');
    expect(slots[5].endsAt).toBe('2026-11-16T12:00:00.000Z');
  });

  it('filters out candidate slots that collide with booked appointments including buffers', () => {
    // 09:00 to 11:00, step 15 min, duration 45 min, bufferAfter 15 min (occupied 60 min)
    const windowStart = new Date('2026-11-16T09:00:00.000Z');
    const windowEnd = new Date('2026-11-16T12:00:00.000Z');

    // Existing appointment from 09:30 to 10:30 (occupied 09:30 to 10:45)
    const existing: OccupiedInterval[] = [
      {
        id: 'app-99',
        staffId: 'staff-1',
        startsAt: new Date('2026-11-16T09:30:00.000Z'),
        endsAt: new Date('2026-11-16T10:15:00.000Z'),
        occupiedStart: new Date('2026-11-16T09:30:00.000Z'),
        occupiedEnd: new Date('2026-11-16T10:30:00.000Z'),
        state: AppointmentState.CONFIRMED,
      },
    ];

    const slots = generateCandidateSlots({
      staffId: 'staff-1',
      staffName: 'Dr. Sarah Lin',
      serviceId: 'srv-1',
      durationMinutes: 45,
      bufferBeforeMinutes: 0,
      bufferAfterMinutes: 15,
      windowStart,
      windowEnd,
      stepMinutes: 15,
      existingAppointments: existing,
    });

    // Slots overlapping with 09:30-10:30 will be pruned
    for (const slot of slots) {
      const slotStart = new Date(slot.startsAt).getTime();
      const slotEnd = new Date(slot.endsAt).getTime();
      const occupiedEnd = slotEnd + 15 * 60000;

      const collidesWithBooked =
        slotStart < new Date('2026-11-16T10:30:00.000Z').getTime() &&
        occupiedEnd > new Date('2026-11-16T09:30:00.000Z').getTime();

      expect(collidesWithBooked).toBe(false);
    }
  });

  it('prunes candidate slots that would overrun window end with trailing buffer', () => {
    // Window ends at 17:00. Service is 60m with 15m bufferAfter.
    // A slot starting at 16:30 would finish at 17:30 + 15m = 17:45, overrunning windowEnd.
    const windowStart = new Date('2026-11-16T16:00:00.000Z');
    const windowEnd = new Date('2026-11-16T17:00:00.000Z');

    const slots = generateCandidateSlots({
      staffId: 'staff-1',
      staffName: 'Marcus Vance',
      serviceId: 'srv-2',
      durationMinutes: 45,
      bufferBeforeMinutes: 0,
      bufferAfterMinutes: 15, // Total occupied: 60 min
      windowStart,
      windowEnd,
      stepMinutes: 15,
      existingAppointments: [],
    });

    // Only 16:00 to 16:45 (+ 15m = 17:00 occupied) fits!
    expect(slots.length).toBe(1);
    expect(slots[0].startsAt).toBe('2026-11-16T16:00:00.000Z');
    expect(slots[0].endsAt).toBe('2026-11-16T16:45:00.000Z');
  });
});
