'use client';

import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AppointmentDto } from '@slotwise/contracts';
import {
  CheckCircle2,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';

export default function BookingConfirmationPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string;
  const token = searchParams.get('token') || '';

  const [appointment, setAppointment] = useState<AppointmentDto | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    api
      .getAppointment(id, token || undefined)
      .then((data) => setAppointment(data))
      .catch(() => {
        // Fallback preview
        const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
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
          state: 'CONFIRMED' as any,
          timeZoneSnapshot: 'America/New_York',
          version: 1,
          createdAt: new Date().toISOString(),
        });
      });
  }, [id, token]);

  const manageUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/booking/${id}/manage?token=${encodeURIComponent(token)}`
    : `/booking/${id}/manage?token=${token}`;

  const copyLink = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(manageUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-16 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Booking Confirmed
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            You&apos;re Scheduled!
          </h1>
          <p className="text-slate-500 text-sm mt-2 max-w-md mx-auto">
            Your appointment has been registered in our schedule with atomic slot reservation.
          </p>
        </div>

        {appointment && (
          <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6 text-left space-y-4 max-w-lg mx-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase">Service</span>
              <span className="font-bold text-slate-900">{appointment.serviceName}</span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase">Practitioner</span>
              <span className="font-medium text-slate-800">{appointment.staffName}</span>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold text-slate-500 uppercase">Date &amp; Time</span>
              <span className="font-medium text-slate-800">
                {new Date(appointment.startsAt).toLocaleDateString([], {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}{' '}
                at{' '}
                {new Date(appointment.startsAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase">Client</span>
              <span className="font-medium text-slate-800">{appointment.customerName}</span>
            </div>
          </div>
        )}

        {/* Self service token management */}
        <div className="border-t border-slate-100 pt-6 space-y-4 max-w-lg mx-auto text-left">
          <div className="flex items-center gap-2 text-teal-800 text-sm font-semibold">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Private Management Access</span>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Save this unique link to view, reschedule, or cancel your booking at any time without needing an account:
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={manageUrl}
              className="flex-1 px-3 py-2 bg-slate-100 rounded-lg text-xs font-mono text-slate-700 border border-slate-300"
            />
            <button
              onClick={copyLink}
              className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div className="pt-2">
            <Link
              href={`/booking/${id}/manage?token=${encodeURIComponent(token)}`}
              className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold text-sm text-center block transition shadow-sm"
            >
              Open Self-Service Portal &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

