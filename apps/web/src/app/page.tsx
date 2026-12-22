import Link from 'next/link';
import {
  Calendar,
  Clock,
  Shield,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  UserCheck,
  RefreshCw,
  Zap,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
      {/* Hero Section */}
      <section className="text-center space-y-6 pt-8 pb-4">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-semibold uppercase tracking-wider">
          <Zap className="w-3.5 h-3.5 text-teal-600" />
          High-Concurrency Appointment Engine
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
          Bulletproof Scheduling with <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-emerald-600">
            Atomic Interval Collision Protection
          </span>
        </h1>

        <p className="max-w-3xl mx-auto text-lg text-slate-600 leading-relaxed">
          Slotwise guarantees absolute zero double-bookings. Engineered with
          strict interval intersection checks, pre/post appointment buffers,
          optimistic concurrency control (OCC) versions, and self-service tokenized
          rescheduling.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
          <Link
            href="/b/lumina-wellness"
            className="px-6 py-3 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition font-semibold shadow-md flex items-center gap-2"
          >
            Try Public Booking Demo <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard/calendar"
            className="px-6 py-3 bg-white text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition font-semibold shadow-sm flex items-center gap-2"
          >
            Open Staff Calendar
          </Link>
        </div>
      </section>

      {/* Architecture Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Buffer Isolation</h3>
          <p className="text-slate-600 text-sm leading-relaxed">
            Every service configures <code className="text-teal-700 font-mono">bufferBefore</code> and{' '}
            <code className="text-teal-700 font-mono">bufferAfter</code>. Appointments reserve the full
            occupied window:
          </p>
          <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700 border border-slate-200">
            [start - bufferBefore, end + bufferAfter)
          </div>
          <p className="text-xs text-slate-500">
            Preventing setup or cleanup collisions across providers.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <Shield className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Atomic Collision Guards</h3>
          <p className="text-slate-600 text-sm leading-relaxed">
            Slot verification validates interval non-intersection:
          </p>
          <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700 border border-slate-200">
            (proposedStart &lt; existingEnd) &amp;&amp; (proposedEnd &gt; existingStart)
          </div>
          <p className="text-xs text-slate-500">
            Wrapped in serializable DB transactions; competing simultaneous bookings get 409 Conflict.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
            <RefreshCw className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">OCC Rescheduling</h3>
          <p className="text-slate-600 text-sm leading-relaxed">
            Appointments carry monotonic <code className="text-indigo-700 font-mono">version</code> integers.
            Reschedules verify expected version:
          </p>
          <div className="p-3 bg-slate-50 rounded-lg text-xs font-mono text-slate-700 border border-slate-200">
            UPDATE ... WHERE id = :id AND version = :expectedVersion
          </div>
          <p className="text-xs text-slate-500">
            Zero stale overwrites. Collision triggers instant rollback of the original slot.
          </p>
        </div>
      </section>

      {/* Pre-seeded demo scenarios */}
      <section className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
        <h2 className="text-2xl font-bold text-slate-900">Interactive Evaluation Scenarios</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Scenario 1: Public Client Booking</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                Live
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Browse services for <strong>Lumina Wellness Clinic</strong>, pick a service with custom
              buffers, select an available staff slot, and confirm appointment with idempotency.
            </p>
            <Link
              href="/b/lumina-wellness"
              className="inline-flex items-center text-sm font-semibold text-teal-600 hover:text-teal-700"
            >
              Start Lumina Wellness Booking &rarr;
            </Link>
          </div>

          <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Scenario 2: Staff Calendar & OCC Reschedule</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                Staff Portal
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Log in as <strong>Elena Rostova (Business Owner)</strong> or staff member. View the
              agenda, test rescheduling an appointment, and inspect real-time metrics.
            </p>
            <Link
              href="/dashboard/calendar"
              className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Open Staff Agenda &rarr;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

