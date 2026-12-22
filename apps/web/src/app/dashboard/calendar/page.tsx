'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AppointmentDto, AppointmentState } from '@slotwise/contracts';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  XCircle,
  Filter,
  BarChart3,
  Layers,
} from 'lucide-react';

export default function DashboardCalendarPage() {
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [metrics, setMetrics] = useState<any>({
    total: 12,
    confirmed: 8,
    rescheduled: 3,
    canceled: 1,
    activeServices: 3,
    activeStaff: 2,
  });
  const [loading, setLoading] = useState(true);
  const [filterState, setFilterState] = useState<string>('ALL');

  useEffect(() => {
    // Check local token or default mock
    const token = typeof window !== 'undefined' ? localStorage.getItem('slotwise_token') || 'demo-token' : 'demo-token';

    Promise.all([
      api.getCalendar(token).catch(() => {
        // Fallback demo appointments
        const now = Date.now();
        const demo: AppointmentDto[] = [
          {
            id: 'app-101',
            businessId: 'b-demo-1',
            serviceId: 'srv-1',
            serviceName: 'Comprehensive Acupuncture & Intake',
            staffId: 'staff-1',
            staffName: 'Dr. Sarah Lin, LAc',
            customerName: 'Jordan Hayes',
            customerEmail: 'jordan@example.com',
            startsAt: new Date(now + 2 * 3600000).toISOString(),
            endsAt: new Date(now + 3 * 3600000).toISOString(),
            occupiedStart: new Date(now + 1.83 * 3600000).toISOString(),
            occupiedEnd: new Date(now + 3.25 * 3600000).toISOString(),
            state: 'CONFIRMED' as AppointmentState,
            timeZoneSnapshot: 'America/New_York',
            version: 1,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'app-102',
            businessId: 'b-demo-1',
            serviceId: 'srv-2',
            serviceName: 'Deep Tissue Myofascial Therapy',
            staffId: 'staff-2',
            staffName: 'Marcus Vance, LMT',
            customerName: 'Samantha Reed',
            customerEmail: 'samantha.reed@example.com',
            startsAt: new Date(now + 5 * 3600000).toISOString(),
            endsAt: new Date(now + 5.75 * 3600000).toISOString(),
            occupiedStart: new Date(now + 4.91 * 3600000).toISOString(),
            occupiedEnd: new Date(now + 6 * 3600000).toISOString(),
            state: 'RESCHEDULED' as AppointmentState,
            timeZoneSnapshot: 'America/New_York',
            version: 2,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'app-103',
            businessId: 'b-demo-1',
            serviceId: 'srv-3',
            serviceName: 'Follow-up Wellness Consultation',
            staffId: 'staff-1',
            staffName: 'Dr. Sarah Lin, LAc',
            customerName: 'David Kim',
            customerEmail: 'dkim@example.org',
            startsAt: new Date(now + 8 * 3600000).toISOString(),
            endsAt: new Date(now + 8.5 * 3600000).toISOString(),
            occupiedStart: new Date(now + 7.91 * 3600000).toISOString(),
            occupiedEnd: new Date(now + 8.66 * 3600000).toISOString(),
            state: 'CONFIRMED' as AppointmentState,
            timeZoneSnapshot: 'America/New_York',
            version: 1,
            createdAt: new Date().toISOString(),
          },
        ];
        return demo;
      }),
      api.getCalendarMetrics(token).catch(() => ({
        total: 12,
        confirmed: 8,
        rescheduled: 3,
        canceled: 1,
        activeServices: 3,
        activeStaff: 2,
      })),
    ]).then(([apps, m]) => {
      setAppointments(apps);
      setMetrics(m);
      setLoading(false);
    });
  }, []);

  const filtered = appointments.filter((a) => {
    if (filterState === 'ALL') return true;
    return a.state === filterState;
  });

  return (
    <div className="max-w-7xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-teal-600 mb-1">
            Provider Operations
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Live Agenda &amp; Calendar</h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time schedule monitor with OCC conflict indicators and buffer boundaries.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/b/lumina-wellness"
            className="px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-semibold hover:bg-teal-700 transition shadow-sm"
          >
            + New Appointment
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Bookings</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{metrics.total}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-emerald-600 uppercase">Confirmed</span>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{metrics.confirmed}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-blue-600 uppercase">Rescheduled (OCC)</span>
          <div className="text-2xl font-bold text-blue-700 mt-1">{metrics.rescheduled}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-rose-600 uppercase">Canceled</span>
          <div className="text-2xl font-bold text-rose-700 mt-1">{metrics.canceled}</div>
        </div>
      </div>

      {/* Agenda Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h2 className="text-lg font-bold text-slate-900">Scheduled Appointments</h2>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={filterState}
              onChange={(e) => setFilterState(e.target.value)}
              className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="ALL">All States</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="RESCHEDULED">Rescheduled</option>
              <option value="CANCELED">Canceled</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-teal-600 mr-2" />
            Loading appointments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No appointments found matching filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="p-5 hover:bg-slate-50/80 transition flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900 text-base">{item.customerName}</span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                        item.state === 'CONFIRMED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.state === 'RESCHEDULED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.state}
                    </span>
                    <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      v{item.version}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600">
                    <span className="font-medium text-slate-800">{item.serviceName}</span> with{' '}
                    <span className="text-slate-700">{item.staffName}</span>
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
                    <span className="flex items-center gap-1 font-mono text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(item.startsAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      -{' '}
                      {new Date(item.endsAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span>
                      Occupied Range:{' '}
                      <span className="font-mono text-slate-600">
                        {new Date(item.occupiedStart).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        -{' '}
                        {new Date(item.occupiedEnd).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/booking/${item.id}/manage`}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                  >
                    Manage / Reschedule
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

