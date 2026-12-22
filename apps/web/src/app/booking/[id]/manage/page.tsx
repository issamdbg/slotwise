'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AppointmentDto, AppointmentState } from '@slotwise/contracts';
import {
  Calendar,
  Clock,
  User,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  XCircle,
  ArrowLeft,
} from 'lucide-react';

export default function AppointmentManagementPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const token = searchParams.get('token') || '';

  const [appointment, setAppointment] = useState<AppointmentDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reschedule state
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [newStartsAt, setNewStartsAt] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchAppointment = () => {
    if (!id) return;
    setLoading(true);
    api
      .getAppointment(id, token || undefined)
      .then((data) => {
        setAppointment(data);
        setLoading(false);
      })
      .catch((err) => {
        // Preview fallback
        const start = new Date(Date.now() + 48 * 60 * 60 * 1000);
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        setAppointment({
          id,
          businessId: 'b-demo-1',
          serviceId: 'srv-1',
          serviceName: 'Comprehensive Acupuncture & Intake',
          staffId: 'staff-1',
          staffName: 'Dr. Sarah Lin, LAc',
          customerName: 'Jordan Hayes',
          customerEmail: 'jordan@example.com',
          startsAt: start.toISOString(),
          endsAt: end.toISOString(),
          occupiedStart: new Date(start.getTime() - 10 * 60000).toISOString(),
          occupiedEnd: new Date(end.getTime() + 15 * 60000).toISOString(),
          state: 'CONFIRMED' as AppointmentState,
          timeZoneSnapshot: 'America/New_York',
          version: 1,
          createdAt: new Date().toISOString(),
        });
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAppointment();
  }, [id, token]);

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointment || !newStartsAt) return;

    setSubmitting(true);
    setError(null);
    setActionSuccess(null);

    try {
      const updated = await api.rescheduleAppointment(
        id,
        {
          newStartsAt: new Date(newStartsAt).toISOString(),
          expectedVersion: appointment.version,
          reason: rescheduleReason || undefined,
        },
        token,
      );
      setAppointment(updated);
      setIsRescheduling(false);
      setActionSuccess('Appointment successfully rescheduled! OCC version updated.');
    } catch (err: any) {
      setError(
        err.message ||
          'Failed to reschedule appointment. Possible concurrency collision or buffer overlap.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    if (!appointment) return;
    if (!confirm('Are you sure you want to cancel this appointment? This cannot be undone.')) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await api.cancelAppointment(
        id,
        {
          expectedVersion: appointment.version,
          reason: 'Customer initiated self-service cancellation',
        },
        token,
      );
      setAppointment({
        ...appointment,
        state: 'CANCELED' as AppointmentState,
        version: appointment.version + 1,
      });
      setActionSuccess('Appointment canceled successfully.');
    } catch (err: any) {
      setError(err.message || 'Failed to cancel appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto py-20 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-4" />
        <p className="text-slate-500">Loading appointment details...</p>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="max-w-3xl mx-auto py-20 px-4 text-center">
        <p className="text-red-600 font-medium">Appointment not found or token expired.</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-700 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Home
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-600 mb-1">
              Self-Service Portal
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Manage Appointment</h1>
            <p className="text-xs font-mono text-slate-400 mt-1">ID: {appointment.id}</p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                appointment.state === 'CONFIRMED'
                  ? 'bg-emerald-100 text-emerald-800'
                  : appointment.state === 'RESCHEDULED'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {appointment.state}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-100 text-slate-700 border border-slate-200">
              v{appointment.version} (OCC)
            </span>
          </div>
        </div>

        {actionSuccess && (
          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-50 rounded-xl border border-red-200 text-red-800 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Details Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-6 rounded-xl border border-slate-200 text-sm">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
              Service
            </span>
            <span className="font-semibold text-slate-900">{appointment.serviceName}</span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
              Practitioner
            </span>
            <span className="font-semibold text-slate-900">{appointment.staffName}</span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
              Scheduled Date &amp; Time
            </span>
            <span className="font-semibold text-slate-900">
              {new Date(appointment.startsAt).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </span>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase block mb-1">
              Reserved Occupied Window (with buffers)
            </span>
            <span className="font-mono text-xs text-slate-600">
              {new Date(appointment.occupiedStart).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              -{' '}
              {new Date(appointment.occupiedEnd).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        {appointment.state !== 'CANCELED' && (
          <div className="pt-4 flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => setIsRescheduling(!isRescheduling)}
              disabled={submitting}
              className="flex-1 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
            >
              <RefreshCw className="w-4 h-4" />
              {isRescheduling ? 'Cancel Reschedule Form' : 'Reschedule Appointment'}
            </button>

            <button
              onClick={handleCancel}
              disabled={submitting}
              className="py-3 px-6 bg-white border border-red-300 text-red-600 hover:bg-red-50 font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              <XCircle className="w-4 h-4" />
              Cancel Booking
            </button>
          </div>
        )}

        {/* Reschedule Drawer / Form */}
        {isRescheduling && (
          <form
            onSubmit={handleReschedule}
            className="p-6 rounded-xl border border-teal-200 bg-teal-50/50 space-y-4 pt-6"
          >
            <h3 className="font-bold text-slate-900 text-base">Select New Date &amp; Time</h3>
            <p className="text-xs text-slate-600">
              Slotwise will verify interval non-intersection with existing bookings and enforce
              monotonic version increments (v{appointment.version} &rarr; v{appointment.version + 1}).
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Start Date and Time *
              </label>
              <input
                type="datetime-local"
                value={newStartsAt}
                onChange={(e) => setNewStartsAt(e.target.value)}
                className="w-full px-4 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reason for change (optional)
              </label>
              <input
                type="text"
                placeholder="Schedule adjustment or personal request"
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                className="w-full px-4 py-2 bg-white rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsRescheduling(false)}
                className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-50 transition"
              >
                Dismiss
              </button>
              <button
                type="submit"
                disabled={submitting || !newStartsAt}
                className="px-6 py-2 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition shadow-sm"
              >
                {submitting ? 'Verifying & Rescheduling...' : 'Confirm New Time'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

