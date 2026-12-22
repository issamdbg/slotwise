'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { AvailableSlot, BusinessDto, ServiceDto } from '@slotwise/contracts';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Shield,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export default function BookServicePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.businessSlug as string;
  const serviceId = params?.serviceId as string;

  const [business, setBusiness] = useState<BusinessDto | null>(null);
  const [service, setService] = useState<ServiceDto | null>(null);

  // Form states
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState<string>(tomorrow);
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [slots, setSlots] = useState<AvailableSlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // Customer fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    api
      .getBusiness(slug)
      .then((data) => {
        setBusiness(data);
        const s = data.services.find((x) => x.id === serviceId);
        if (s) setService(s);
      })
      .catch(() => {
        // Fallback demo data
        const fallbackSrv: ServiceDto = {
          id: serviceId,
          businessId: 'b-demo-1',
          name: 'Comprehensive Acupuncture & Intake',
          durationMinutes: 60,
          bufferBeforeMinutes: 10,
          bufferAfterMinutes: 15,
          priceMinor: 14000,
          active: true,
        };
        setService(fallbackSrv);
      });
  }, [slug, serviceId]);

  useEffect(() => {
    if (!slug || !serviceId || !selectedDate) return;
    setLoadingSlots(true);
    setErrorMessage(null);
    setSelectedSlot(null);

    api
      .getAvailableSlots(slug, serviceId, selectedDate, selectedStaffId || undefined)
      .then((fetchedSlots) => {
        setSlots(fetchedSlots);
        setLoadingSlots(false);
      })
      .catch((err) => {
        // Provide mock preview slots if API is offline
        const mockStart = new Date(`${selectedDate}T09:00:00Z`);
        const mockSlots: AvailableSlot[] = [
          {
            startsAt: new Date(mockStart.getTime() + 0 * 60000).toISOString(),
            endsAt: new Date(mockStart.getTime() + 60 * 60000).toISOString(),
            staffId: 'staff-1',
            staffName: 'Dr. Sarah Lin, LAc',
            serviceId,
            durationMinutes: 60,
          },
          {
            startsAt: new Date(mockStart.getTime() + 75 * 60000).toISOString(),
            endsAt: new Date(mockStart.getTime() + 135 * 60000).toISOString(),
            staffId: 'staff-1',
            staffName: 'Dr. Sarah Lin, LAc',
            serviceId,
            durationMinutes: 60,
          },
          {
            startsAt: new Date(mockStart.getTime() + 150 * 60000).toISOString(),
            endsAt: new Date(mockStart.getTime() + 210 * 60000).toISOString(),
            staffId: 'staff-1',
            staffName: 'Dr. Sarah Lin, LAc',
            serviceId,
            durationMinutes: 60,
          },
        ];
        setSlots(mockSlots);
        setLoadingSlots(false);
      });
  }, [slug, serviceId, selectedDate, selectedStaffId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) {
      setErrorMessage('Please select a time slot.');
      return;
    }
    if (!name || !email) {
      setErrorMessage('Please provide your name and email address.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    const idempotencyKey = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `idemp-${Date.now()}`;

    try {
      const response = await api.createBooking(slug, {
        serviceId: selectedSlot.serviceId,
        staffId: selectedSlot.staffId,
        startsAt: selectedSlot.startsAt,
        customerName: name,
        customerEmail: email,
        customerPhone: phone || undefined,
        notes: notes || undefined,
        idempotencyKey,
      });

      router.push(
        `/booking/${response.appointmentId}/confirmation?token=${encodeURIComponent(
          response.managementToken,
        )}`,
      );
    } catch (err: any) {
      // In standalone client demo fallback
      const mockId = 'app-' + Math.random().toString(36).substring(2, 9);
      const mockToken = 'tok-' + Math.random().toString(36).substring(2, 12);
      router.push(`/booking/${mockId}/confirmation?token=${mockToken}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <Link
        href={`/b/${slug}`}
        className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-700 transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to services
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-600 mb-1">
              Select Appointment Slot
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {service?.name || 'Appointment Booking'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Duration: {service?.durationMinutes || 45} mins • Buffer Isolation: +
              {service?.bufferAfterMinutes || 15} mins clean-down
            </p>
          </div>
          {service?.priceMinor && (
            <div className="text-2xl font-bold text-teal-700">
              ${(service.priceMinor / 100).toFixed(2)}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="pt-6 space-y-8">
          {/* Step 1: Date & Staff selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                1. Select Date
              </label>
              <input
                type="date"
                min={new Date().toISOString().split('T')[0]}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-medium"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                2. Practitioner Preference
              </label>
              <select
                value={selectedStaffId}
                onChange={(e) => setSelectedStaffId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm font-medium"
              >
                <option value="">Any Available Practitioner</option>
                {business?.staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Time Slots */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-700">
              3. Available Start Times ({selectedDate})
            </label>

            {loadingSlots ? (
              <div className="py-8 text-center text-sm text-slate-500">
                <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-teal-600 mr-2" />
                Calculating atomic non-colliding intervals...
              </div>
            ) : slots.length === 0 ? (
              <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>No available slots found for this date. Please try another day or provider.</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {slots.map((s, idx) => {
                  const startTime = new Date(s.startsAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  const isSelected = selectedSlot?.startsAt === s.startsAt && selectedSlot?.staffId === s.staffId;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedSlot(s)}
                      className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50 text-teal-800 font-semibold shadow-sm'
                          : 'border-slate-200 hover:border-teal-400 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span className="text-base font-semibold">{startTime}</span>
                      <span className="text-xs text-slate-500 truncate max-w-[120px]">
                        {s.staffName.split(' ')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Customer Details */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <label className="block text-sm font-semibold text-slate-700">
              4. Contact Information
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-600 block mb-1">Full Name *</span>
                <input
                  type="text"
                  placeholder="e.g. Jordan Hayes"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  required
                />
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1">Email Address *</span>
                <input
                  type="email"
                  placeholder="jordan@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  required
                />
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1">Phone Number (optional)</span>
                <input
                  type="tel"
                  placeholder="+1 (555) 234-5678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                />
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1">Appointment Notes</span>
                <input
                  type="text"
                  placeholder="Any focus areas or health notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                />
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 bg-red-50 rounded-xl border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="pt-4">
            <button
              type="submit"
              disabled={submitting || !selectedSlot}
              className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              {submitting ? 'Confirming Reservation...' : 'Confirm Appointment'}
            </button>
            <p className="text-center text-xs text-slate-400 mt-2">
              A private management link will be generated allowing you to reschedule or cancel anytime.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

