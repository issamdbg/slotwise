import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Clock, UserCheck, ShieldCheck } from 'lucide-react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Slotwise | Enterprise Real-Time Booking Engine',
  description:
    'High-concurrency appointment scheduling with atomic interval collision detection, buffer isolation, and OCC conflict prevention.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased text-slate-800 bg-slate-50 flex flex-col min-h-screen">
        <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5 font-bold text-xl text-teal-700">
              <div className="p-2 bg-teal-50 text-teal-600 rounded-lg border border-teal-200">
                <Calendar className="w-5 h-5" />
              </div>
              <span>Slotwise</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 font-medium ml-1">
                v1.0
              </span>
            </Link>

            <nav className="flex items-center gap-6 text-sm font-medium">
              <Link
                href="/b/lumina-wellness"
                className="text-slate-600 hover:text-teal-700 transition"
              >
                Public Booking Demo
              </Link>
              <Link
                href="/dashboard/calendar"
                className="text-slate-600 hover:text-teal-700 transition"
              >
                Staff Agenda
              </Link>
              <Link
                href="/dashboard/services"
                className="text-slate-600 hover:text-teal-700 transition"
              >
                Services & Buffers
              </Link>
              <Link
                href="/login"
                className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition font-medium shadow-sm"
              >
                Persona Switcher
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-teal-700 font-semibold">
              <ShieldCheck className="w-4 h-4" />
              <span>Slotwise Scheduling Engine — OCC & Buffer Invariant Protection</span>
            </div>
            <div className="flex gap-6 text-slate-500">
              <span>Port: 3003 (Web) / 4003 (API)</span>
              <span>PostgreSQL: 5437</span>
              <span>Redis: 6384</span>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

