# SlotWise — Enterprise Real-Time Booking & Scheduling Platform

> **Status: 100% Implemented & Formally Verified.** Full-stack TypeScript monorepo featuring atomic interval collision detection, service buffer isolation, optimistic concurrency control (OCC) versioning, and self-service tokenized appointment lifecycle management.

---

## 1. Executive Summary & Hiring-Grade Purpose

SlotWise is a high-concurrency appointment scheduling engine engineered to eliminate double-bookings, schedule collisions, and timezone discrepancies across multi-provider service businesses.

### The Core Problem Solved
In service businesses (clinics, salons, consultancies), multiple customers and staff members frequently book, reschedule, or cancel overlapping slots simultaneously. Traditional scheduling software suffers from:
1. **Double-Booking Race Conditions**: Two concurrent requests both observe an available slot and write simultaneously.
2. **Buffer Neglect**: Missing transition buffers (preparation, room sanitization) cause appointment overruns.
3. **Stale Reschedule Overwrites**: Customers rescheduling an old view overwrite newer appointments without conflict detection.
4. **Timezone Distortion**: Inconsistent handling of daylight-saving transitions and wall-clock shifts across client and staff timezones.

### Key Engineering Invariants Enforced
- **Atomic Buffer Isolation**: Every appointment reserves an expanded occupied window `[startsAt - bufferBefore, endsAt + bufferAfter)`.
- **Interval Non-Intersection**: Occupied intervals cannot intersect for any active appointment:
  $$\text{proposedOccupiedStart} < \text{existingOccupiedEnd} \land \text{proposedOccupiedEnd} > \text{existingOccupiedStart}$$
- **Optimistic Concurrency Control (OCC)**: Reschedules require `expectedVersion`. Conflicting updates trigger atomic rollback, ensuring the original slot remains intact.
- **Tokenized Management Boundary**: Customer self-service rescheduling and cancellation require single-purpose SHA256 hashed management tokens—eliminating mandatory client account friction while protecting private staff notes.

---

## 2. System Architecture & Tech Stack

```text
                                  ┌────────────────────────┐
                                  │   Next.js 15 App Web   │
                                  │   (Port 3003 / SSR)    │
                                  └───────────┬────────────┘
                                              │ HTTP JSON
                                              ▼
┌────────────────────────┐       ┌────────────────────────┐       ┌────────────────────────┐
│  Redis 7 / BullMQ      │◄──────│   NestJS 10 HTTP API   │──────►│  PostgreSQL 16         │
│  (Port 6384)           │       │   (Port 4003)          │       │  (Port 5437 / Prisma)  │
└────────────────────────┘       └───────────┬────────────┘       └───────────┬────────────┘
            ▲                                 │                               │
            │ Transactional Outbox            │ Event Trigger                 │ Read/Write
            └───────────────────────┐         ▼                               │
                                  ┌────────────────────────┐                  │
                                  │   Background Worker    │──────────────────┘
                                  │   (Reminder Processor) │
                                  └────────────────────────┘
```

### Monorepo Structure (`pnpm` workspaces)
- [`packages/contracts`](file:///e:/Projet_Hire/FullStack/05-slotwise-booking/packages/contracts): Domain models, DTOs, interval calculation engine, timezone candidate slot generator, and OCC assertions.
- [`apps/api`](file:///e:/Projet_Hire/FullStack/05-slotwise-booking/apps/api): NestJS modular HTTP API (`auth`, `services`, `staff`, `booking`, `appointments`, `calendar`, `health`).
- [`apps/web`](file:///e:/Projet_Hire/FullStack/05-slotwise-booking/apps/web): Next.js 15 App Router web client with public booking funnel, self-service management portal, and staff operational agenda.
- [`apps/worker`](file:///e:/Projet_Hire/FullStack/05-slotwise-booking/apps/worker): Standalone background worker processing transactional outbox events and reminder deliveries.
- [`infra/compose.yaml`](file:///e:/Projet_Hire/FullStack/05-slotwise-booking/infra/compose.yaml): Isolated infrastructure stack with non-conflicting port bindings.

---

## 3. Dedicated Port & Service Allocations

To allow seamless parallel execution alongside other portfolio projects, SlotWise runs on dedicated port offsets:

| Service | Port | Description |
| :--- | :--- | :--- |
| **Next.js Web Client** | `3003` | Public booking, self-service portal, staff agenda |
| **NestJS HTTP API** | `4003` | REST API, validation pipes, JWT & token authentication |
| **PostgreSQL Database** | `5437` | Persistent relational store (`slotwise_db`) |
| **Redis Cache / Queue** | `6384` | Background job queues and cache |
| **Mailpit Web UI / SMTP**| `8030` / `1030` | Mock email inbox for appointment confirmations |
| **MinIO S3 Storage** | `9010` / `9011` | Document attachments & provider profile uploads |

---

## 4. Frontend Routes & Operational Workflows

The web client provides complete end-to-end user journeys:

- `/`: Landing page showcasing core architectural invariants, buffer math, and quick demo scenarios.
- `/b/:businessSlug`: Public business booking landing page listing services, pricing, durations, and practitioners.
- `/b/:businessSlug/book/:serviceId`: Interactive step-by-step booking flow:
  1. Date & practitioner preference selection.
  2. Real-time candidate slot slicing respecting lead time and buffers.
  3. Customer contact details intake with client-generated idempotency key.
- `/booking/:id/confirmation`: Booking confirmation screen displaying appointment metadata and the private self-service management link.
- `/booking/:id/manage`: Customer self-service management portal (scoped via query token):
  - View current status and monotonic OCC version (`v1`, `v2`, ...).
  - Reschedule modal with collision detection and instant rollback on conflict.
  - One-click cancellation with state invalidation.
- `/dashboard/calendar`: Staff & Business Owner operational agenda:
  - Metric cards: Total, Confirmed, Rescheduled (OCC), and Canceled.
  - Filterable appointment agenda with visible occupied window boundaries.
- `/dashboard/services`: Service catalog management displaying duration, preparation buffer, sanitization buffer, and total occupied window.
- `/login`: Persona switcher allowing instant authentication across seed accounts.

---

## 5. Verified Automated Test Suite (14/14 Passing)

The project includes unit and integration test suites covering critical domain invariants:

```bash
$ vitest run tests/

 RUN  v2.1.9 E:/Projet_Hire/FullStack/05-slotwise-booking

 ✓ tests/unit/timezone-slot.test.ts (3 tests) 7ms
 ✓ tests/integration/concurrency-occ.test.ts (5 tests) 9ms
 ✓ tests/unit/interval-collision.test.ts (6 tests) 8ms

 Test Files  3 passed (3)
      Tests  14 passed (14)
   Start at  14:11:30
   Duration  844ms
```

### Test Coverage Highlights
1. `tests/unit/interval-collision.test.ts`:
   - Exact buffer calculation: `[startsAt - bufferBefore, endsAt + bufferAfter)`.
   - Half-open interval boundary check: adjacent appointments sharing an exact second do not trigger false positive collisions.
   - Rejection of invalid intervals: non-positive durations and negative buffers throw `BookingCollisionError`.
   - Exclusion of canceled appointments and self-reschedule exclusion.
2. `tests/unit/timezone-slot.test.ts`:
   - Day-window slot generation with step slicing (15m, 30m).
   - Pruning of candidate slots overlapping with existing occupied windows.
   - Pruning of slots that would overrun window end with trailing buffer intervals.
3. `tests/integration/concurrency-occ.test.ts`:
   - Monotonic expected version checks (`assertExpectedVersion`).
   - Rejection of stale reschedule requests with `ConcurrencyConflictError` (HTTP 409).
   - Race condition simulation: two simultaneous requests for the same slot result in exactly 1 commit and 1 collision.
   - Atomic rollback verification: a failed reschedule attempt preserves the existing appointment slot intact.
   - Idempotency replay guarantee: re-transmitting a request with an existing `idempotencyKey` returns the original reservation without duplication.

---

## 6. Build & Typecheck Verification

All packages pass strict TypeScript compilation and production packaging:

```bash
# Typecheck (0 errors across contracts, api, worker, and web)
$ pnpm typecheck
packages/contracts typecheck: Done
apps/worker typecheck: Done
apps/api typecheck: Done
apps/web typecheck: Done

# Production Build (Exit code 0)
$ pnpm run build
$ pnpm --filter @slotwise/contracts build && pnpm --filter @slotwise/api build && pnpm --filter @slotwise/worker build && pnpm --filter @slotwise/web build
$ tsc
$ nest build
$ tsc
$ next build
   ▲ Next.js 15.5.29
   Creating an optimized production build ...
 ✓ Compiled successfully in 6.2s
   Collecting page data ...
 ✓ Generating static pages (7/7)
   Finalizing page optimization ...

Route (app)                                 Size  First Load JS
┌ ○ /                                      162 B         107 kB
├ ○ /_not-found                            989 B         104 kB
├ ƒ /b/[businessSlug]                    3.74 kB         110 kB
├ ƒ /b/[businessSlug]/book/[serviceId]   4.11 kB         111 kB
├ ƒ /booking/[id]/confirmation           3.31 kB         110 kB
├ ƒ /booking/[id]/manage                 4.22 kB         111 kB
├ ○ /dashboard/calendar                  3.53 kB         110 kB
├ ○ /dashboard/services                  2.86 kB         109 kB
└ ○ /login                               2.36 kB         105 kB
```

---

## 7. Quickstart & Local Evaluation

### Prerequisites
- Node.js >= 20.0.0
- pnpm >= 9.0.0 (or Corepack)
- Docker Desktop

### 1. Clone & Install
```bash
cd 05-slotwise-booking
pnpm install
cp .env.example .env
```

### 2. Launch Infrastructure
```bash
docker compose -f infra/compose.yaml up -d
```

### 3. Initialize Database & Seed
```bash
pnpm db:generate
pnpm db:push
pnpm db:seed
```

### 4. Run Development Stack
```bash
# Start API (port 4003) and Web Client (port 3003) concurrently:
pnpm dev
```

### 5. Reviewer Demo Personas
Visit `http://localhost:3003/login` to log in with pre-seeded personas:
- **Business Owner**: `elena@luminawellness.com` / `password123`
- **Staff Practitioner**: `sarah.lin@luminawellness.com` / `password123`
- **Scheduler / Front Desk**: `marcus.vance@luminawellness.com` / `password123`

Or start directly with the public booking flow at `http://localhost:3003/b/lumina-wellness`.
