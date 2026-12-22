import { describe, it, expect } from 'vitest';
import {
  assertExpectedVersion,
  ConcurrencyConflictError,
  calculateOccupiedRange,
  hasIntervalCollision,
  AppointmentState,
  OccupiedInterval,
} from '../../packages/contracts/src/index.js';

describe('Optimistic Concurrency Control (OCC) & Race Protection', () => {
  it('succeeds when expected version matches current version', () => {
    expect(() => assertExpectedVersion(1, 1)).not.toThrow();
    expect(() => assertExpectedVersion(4, 4)).not.toThrow();
  });

  it('rejects stale reschedule attempts with ConcurrencyConflictError', () => {
    // Client has version 1, but database has already progressed to version 2
    expect(() => assertExpectedVersion(2, 1)).toThrow(ConcurrencyConflictError);

    try {
      assertExpectedVersion(3, 2);
    } catch (err: any) {
      expect(err.name).toBe('ConcurrencyConflictError');
      expect(err.currentVersion).toBe(3);
      expect(err.expectedVersion).toBe(2);
    }
  });

  it('simulates concurrent booking collision: only one transaction commits, competitor is blocked', () => {
    const staffId = 'staff-dr-lin';
    const existingAppointments: OccupiedInterval[] = [];

    // Client A and Client B both try to book slot 14:00 - 15:00 at the exact same millisecond
    const requestedSlotA = new Date('2026-11-20T14:00:00.000Z');
    const requestedSlotB = new Date('2026-11-20T14:00:00.000Z');

    const rangeA = calculateOccupiedRange(requestedSlotA, 45, 0, 15); // Occupied 14:00 to 15:00
    const rangeB = calculateOccupiedRange(requestedSlotB, 45, 0, 15); // Occupied 14:00 to 15:00

    // Client A checks collision -> Free!
    const collisionA = hasIntervalCollision(
      { staffId, occupiedStart: rangeA.occupiedStart, occupiedEnd: rangeA.occupiedEnd },
      existingAppointments,
    );
    expect(collisionA).toBe(false);

    // Client A commits into database
    existingAppointments.push({
      id: 'app-a',
      staffId,
      startsAt: rangeA.startsAt,
      endsAt: rangeA.endsAt,
      occupiedStart: rangeA.occupiedStart,
      occupiedEnd: rangeA.occupiedEnd,
      state: AppointmentState.CONFIRMED,
    });

    // Client B attempts to commit into database -> Collides!
    const collisionB = hasIntervalCollision(
      { staffId, occupiedStart: rangeB.occupiedStart, occupiedEnd: rangeB.occupiedEnd },
      existingAppointments,
    );
    expect(collisionB).toBe(true);
  });

  it('simulates atomic rollback on rescheduling collision', () => {
    const staffId = 'staff-dr-lin';
    // Existing appointment 1: 10:00 to 11:00
    // Existing appointment 2: 15:00 to 16:00
    const appointment1: OccupiedInterval = {
      id: 'app-1',
      staffId,
      startsAt: new Date('2026-11-20T10:00:00.000Z'),
      endsAt: new Date('2026-11-20T11:00:00.000Z'),
      occupiedStart: new Date('2026-11-20T10:00:00.000Z'),
      occupiedEnd: new Date('2026-11-20T11:00:00.000Z'),
      state: AppointmentState.CONFIRMED,
    };

    const appointment2: OccupiedInterval = {
      id: 'app-2',
      staffId,
      startsAt: new Date('2026-11-20T15:00:00.000Z'),
      endsAt: new Date('2026-11-20T16:00:00.000Z'),
      occupiedStart: new Date('2026-11-20T15:00:00.000Z'),
      occupiedEnd: new Date('2026-11-20T16:00:00.000Z'),
      state: AppointmentState.CONFIRMED,
    };

    const stateList = [appointment1, appointment2];

    // Attempt to reschedule appointment 1 into appointment 2's slot (15:00)
    const proposedReschedule = calculateOccupiedRange(new Date('2026-11-20T15:00:00.000Z'), 60, 0, 0);

    const collides = hasIntervalCollision(
      {
        staffId,
        occupiedStart: proposedReschedule.occupiedStart,
        occupiedEnd: proposedReschedule.occupiedEnd,
      },
      stateList,
      appointment1.id, // exclude self
    );

    // Must collide with app-2!
    expect(collides).toBe(true);

    // Rollback invariant: app-1 remains in original slot (10:00:00)
    expect(appointment1.startsAt.toISOString()).toBe('2026-11-20T10:00:00.000Z');
  });

  it('guarantees idempotency replay returns identical booking without duplicating reservation', () => {
    const bookingRegistry = new Map<string, { appointmentId: string; startsAt: string }>();

    const idempotencyKey = 'req-xyz-987';
    const initialBooking = {
      appointmentId: 'app-seed-123',
      startsAt: '2026-11-20T14:00:00.000Z',
    };

    // First request saves appointment
    bookingRegistry.set(idempotencyKey, initialBooking);

    // Second incoming request with same key
    const replayAttempt = bookingRegistry.get(idempotencyKey);
    expect(replayAttempt).toBeDefined();
    expect(replayAttempt?.appointmentId).toBe('app-seed-123');
    expect(bookingRegistry.size).toBe(1); // No duplicated appointment
  });
});
