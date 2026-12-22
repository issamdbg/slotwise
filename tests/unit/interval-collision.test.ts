import { describe, it, expect } from 'vitest';
import {
  calculateOccupiedRange,
  hasIntervalCollision,
  assertNoIntervalCollision,
  BookingCollisionError,
  AppointmentState,
  OccupiedInterval,
} from '../../packages/contracts/src/index.js';

describe('Interval & Buffer Calculation', () => {
  it('calculates occupied range with before and after buffers correctly', () => {
    // 10:00 AM start, 45 min duration, 10 min buffer before, 15 min buffer after
    const startsAt = new Date('2026-11-16T10:00:00.000Z');
    const range = calculateOccupiedRange(startsAt, 45, 10, 15);

    expect(range.startsAt.toISOString()).toBe('2026-11-16T10:00:00.000Z');
    expect(range.endsAt.toISOString()).toBe('2026-11-16T10:45:00.000Z');
    expect(range.occupiedStart.toISOString()).toBe('2026-11-16T09:50:00.000Z');
    expect(range.occupiedEnd.toISOString()).toBe('2026-11-16T11:00:00.000Z');
  });

  it('rejects invalid inputs (non-positive duration, negative buffer)', () => {
    const start = new Date('2026-11-16T10:00:00.000Z');
    expect(() => calculateOccupiedRange(start, 0)).toThrow(BookingCollisionError);
    expect(() => calculateOccupiedRange(start, -10)).toThrow(BookingCollisionError);
    expect(() => calculateOccupiedRange(start, 30, -5, 0)).toThrow(BookingCollisionError);
  });
});

describe('Collision Detection (Half-Open Intervals [start, end))', () => {
  const staffId = 'staff-1';
  const existing: OccupiedInterval[] = [
    {
      id: 'app-1',
      staffId,
      startsAt: new Date('2026-11-16T10:00:00.000Z'),
      endsAt: new Date('2026-11-16T10:45:00.000Z'),
      occupiedStart: new Date('2026-11-16T09:50:00.000Z'),
      occupiedEnd: new Date('2026-11-16T11:00:00.000Z'),
      state: AppointmentState.CONFIRMED,
    },
    {
      id: 'app-2',
      staffId,
      startsAt: new Date('2026-11-16T14:00:00.000Z'),
      endsAt: new Date('2026-11-16T14:30:00.000Z'),
      occupiedStart: new Date('2026-11-16T14:00:00.000Z'),
      occupiedEnd: new Date('2026-11-16T14:30:00.000Z'),
      state: AppointmentState.CANCELED, // Canceled appointments do not block!
    },
  ];

  it('detects collision when occupied intervals overlap', () => {
    // Proposed: 10:30 to 11:30 (overlaps with app-1 ending at 11:00)
    const proposed = {
      staffId,
      occupiedStart: new Date('2026-11-16T10:30:00.000Z'),
      occupiedEnd: new Date('2026-11-16T11:30:00.000Z'),
    };

    expect(hasIntervalCollision(proposed, existing)).toBe(true);
    expect(() => assertNoIntervalCollision(proposed, existing)).toThrow(BookingCollisionError);
  });

  it('allows adjacent intervals without false positive collision (half-open boundary)', () => {
    // Proposed: exactly starts at 11:00:00, where app-1 ends
    const proposed = {
      staffId,
      occupiedStart: new Date('2026-11-16T11:00:00.000Z'),
      occupiedEnd: new Date('2026-11-16T12:00:00.000Z'),
    };

    expect(hasIntervalCollision(proposed, existing)).toBe(false);
  });

  it('ignores canceled appointments', () => {
    // Proposed: overlaps exactly with canceled app-2 (14:00 - 14:30)
    const proposed = {
      staffId,
      occupiedStart: new Date('2026-11-16T14:00:00.000Z'),
      occupiedEnd: new Date('2026-11-16T14:30:00.000Z'),
    };

    expect(hasIntervalCollision(proposed, existing)).toBe(false);
  });

  it('ignores self when excludeAppointmentId is provided during reschedule check', () => {
    // Proposed: modifying app-1 itself
    const proposed = {
      staffId,
      occupiedStart: new Date('2026-11-16T10:00:00.000Z'),
      occupiedEnd: new Date('2026-11-16T11:15:00.000Z'),
    };

    expect(hasIntervalCollision(proposed, existing, 'app-1')).toBe(false);
  });
});
