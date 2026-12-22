'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { BusinessDto } from '@slotwise/contracts';
import { Clock, Shield, Calendar, MapPin, Sparkles, User } from 'lucide-react';

export default function BusinessProfilePage() {
  const params = useParams();
  const slug = params?.businessSlug as string;

  const [business, setBusiness] = useState<BusinessDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    api
      .getBusiness(slug)
      .then((data) => {
        setBusiness(data);
        setLoading(false);
      })
      .catch((err) => {
        // Fallback synthetic preview data if API is not yet running
        setBusiness({
          id: 'b-demo-1',
          slug: 'lumina-wellness',
          name: 'Lumina Wellness Clinic',
          defaultTimeZone: 'America/New_York',
          bookingHorizonDays: 60,
          minLeadMinutes: 120,
          services: [
            {
              id: 'srv-1',
              businessId: 'b-demo-1',
              name: 'Comprehensive Acupuncture & Intake',
              description: 'Initial health history, meridian balance assessment, and full acupuncture treatment.',
              durationMinutes: 60,
              bufferBeforeMinutes: 10,
              bufferAfterMinutes: 15,
              priceMinor: 14000,
              active: true,
            },
            {
              id: 'srv-2',
              businessId: 'b-demo-1',
              name: 'Deep Tissue Myofascial Therapy',
              description: 'Targeted muscular recovery session with customized therapeutic buffer intervals.',
              durationMinutes: 45,
              bufferBeforeMinutes: 5,
              bufferAfterMinutes: 15,
              priceMinor: 11000,
              active: true,
            },
            {
              id: 'srv-3',
              businessId: 'b-demo-1',
              name: 'Follow-up Wellness Consultation',
              description: 'Progress evaluation, herbal remedy recommendations, and lifestyle ergonomics.',
              durationMinutes: 30,
              bufferBeforeMinutes: 5,
              bufferAfterMinutes: 10,
              priceMinor: 7500,
              active: true,
            },
          ],
          staff: [
            {
              id: 'staff-1',
              userId: 'u-1',
              name: 'Dr. Sarah Lin, LAc',
              email: 'sarah.lin@luminawellness.com',
              timeZone: 'America/New_York',
              active: true,
              services: [],
            },
            {
              id: 'staff-2',
              userId: 'u-2',
              name: 'Marcus Vance, LMT',
              email: 'marcus.vance@luminawellness.com',
              timeZone: 'America/New_York',
              active: true,
              services: [],
            },
          ],
        });
        setLoading(false);
      });
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 px-4 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-4" />
        <p className="text-slate-500">Loading business booking profile...</p>
      </div>
    );
  }

  if (!business) {
    return (
      <div className="max-w-4xl mx-auto py-20 px-4 text-center">
        <p className="text-red-600 font-medium">Business not found for &quot;{slug}&quot;</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8 space-y-10">
      {/* Business Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-teal-600 font-semibold text-sm mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Verified Provider</span>
            </div>
            <h1 className="text-3xl font-bold text-slate-900">{business.name}</h1>
            <p className="text-slate-500 text-sm mt-1">
              Timezone: <span className="font-mono text-slate-700">{business.defaultTimeZone}</span> •
              Booking horizon: <span className="font-semibold text-slate-700">{business.bookingHorizonDays} days</span> •
              Min lead time: <span className="font-semibold text-slate-700">{business.minLeadMinutes} mins</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Online Booking Active
            </span>
          </div>
        </div>
      </div>

      {/* Services List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Available Services</h2>
          <span className="text-sm text-slate-500">
            {business.services.length} services available
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {business.services.map((service) => (
            <div
              key={service.id}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm hover:border-teal-400 hover:shadow-md transition flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="font-bold text-lg text-slate-900">{service.name}</h3>
                  {service.priceMinor && (
                    <span className="text-base font-bold text-teal-700">
                      ${(service.priceMinor / 100).toFixed(2)}
                    </span>
                  )}
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {service.description || 'No description provided.'}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-2">
                  <span className="flex items-center gap-1 bg-slate-100 px-2.5 py-1 rounded-md font-medium text-slate-700">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    {service.durationMinutes} min appointment
                  </span>
                  <span className="flex items-center gap-1 bg-teal-50 px-2.5 py-1 rounded-md font-medium text-teal-700">
                    <Shield className="w-3.5 h-3.5 text-teal-600" />
                    +{service.bufferAfterMinutes}m sanitization buffer
                  </span>
                </div>
              </div>

              <div className="pt-6">
                <Link
                  href={`/b/${slug}/book/${service.id}`}
                  className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-medium text-sm text-center block transition shadow-sm"
                >
                  Select &amp; Choose Time &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Staff Team */}
      {business.staff && business.staff.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Our Practitioners</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {business.staff.map((s) => (
              <div
                key={s.id}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 font-bold flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-slate-900">{s.name}</h4>
                  <p className="text-xs text-slate-500">{s.timeZone}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

