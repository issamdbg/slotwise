export class ConcurrencyConflictError extends Error {
  constructor(public readonly currentVersion: number, public readonly expectedVersion: number) {
    super(
      `Conflict: Appointment has been modified concurrently. Expected version ${expectedVersion}, current version is ${currentVersion}.`
    );
    this.name = 'ConcurrencyConflictError';
  }
}

export function assertExpectedVersion(currentVersion: number, expectedVersion: number): void {
  if (currentVersion !== expectedVersion) {
    throw new ConcurrencyConflictError(currentVersion, expectedVersion);
  }
}

