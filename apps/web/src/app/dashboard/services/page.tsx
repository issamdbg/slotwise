'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ServiceDto } from '@slotwise/contracts';
import {
  Layers,
  Clock,
  Shield,
  Plus,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  DollarSign,
} from 'lucide-react';

export default function ServicesDashboardPage() {
  const [services, setServices] = useState<ServiceDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('slotwise_token') || 'demo-token' : 'demo-token';
    api
      .getServices(token)
      .then((data) => {
        setServices(data);
        setLoading(false);
      })
      .catch(() => {
        // Fallback demo services
        setServices([
          {
            id: 'srv-1',
            businessId: 'b-demo-1',
            name: 'Comprehensive Acupuncture & Intake',
            description: 'Full health history, meridian balance assessment, and full acupuncture treatment.',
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
        ]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-teal-600 mb-1">
            Catalog Management
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900">Services &amp; Buffer Windows</h1>
          <p className="text-sm text-slate-500 mt-1">
            Configure appointment durations and pre/post transition buffer intervals enforced by the booking engine.
          </p>
        </div>

        <Link
          href="/b/lumina-wellness"
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-semibold transition shadow-sm"
        >
          View Public Booking Page
        </Link>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">
          <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-teal-600 mr-2" />
          Loading service configuration...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((srv) => {
            const totalOccupied = srv.bufferBeforeMinutes + srv.durationMinutes + srv.bufferAfterMinutes;

            return (
              <div
                key={srv.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 hover:border-teal-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-slate-900 text-lg">{srv.name}</h3>
                  {srv.priceMinor && (
                    <span className="text-sm font-bold text-teal-700">
                      ${(srv.priceMinor / 100).toFixed(2)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed min-h-[40px]">
                  {srv.description || 'No description provided.'}
                </p>

                {/* Buffer calculation breakdown */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Preparation Buffer:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {srv.bufferBeforeMinutes} min
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Client Active Duration:</span>
                    <span className="font-mono font-semibold text-teal-700">
                      {srv.durationMinutes} min
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Sanitization / Wrap-up:</span>
                    <span className="font-mono font-semibold text-slate-800">
                      {srv.bufferAfterMinutes} min
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex justify-between items-center font-bold text-slate-900">
                    <span>Total Occupied Window:</span>
                    <span className="font-mono text-teal-800">{totalOccupied} min</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Active in Public Schedule
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

