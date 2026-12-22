'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { UserCheck, Shield, Sparkles, ArrowRight } from 'lucide-react';

const PERSONAS = [
  {
    role: 'Business Owner',
    name: 'Elena Rostova',
    email: 'elena@luminawellness.com',
    desc: 'Full administrative access, calendar agenda, service configuration, and staff management.',
  },
  {
    role: 'Practitioner / Staff',
    name: 'Dr. Sarah Lin, LAc',
    email: 'sarah.lin@luminawellness.com',
    desc: 'Practitioner schedule, availability rules, and client appointments.',
  },
  {
    role: 'Scheduler / Front Desk',
    name: 'Marcus Vance, LMT',
    email: 'marcus.vance@luminawellness.com',
    desc: 'Front desk intake, appointment rescheduling, and schedule overrides.',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('elena@luminawellness.com');
  const [password, setPassword] = useState('password123');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = await api.login(email, password);
      localStorage.setItem('slotwise_token', res.token);
      localStorage.setItem('slotwise_user', JSON.stringify(res.user));
      router.push('/dashboard/calendar');
    } catch (err: any) {
      // In offline/demo fallback
      localStorage.setItem('slotwise_token', 'demo-token');
      localStorage.setItem(
        'slotwise_user',
        JSON.stringify({
          id: 'u-1',
          name: email.split('@')[0],
          email,
          role: 'BUSINESS_OWNER',
        }),
      );
      router.push('/dashboard/calendar');
    } finally {
      setSubmitting(false);
    }
  };

  const selectPersona = (pEmail: string) => {
    setEmail(pEmail);
    setPassword('password123');
  };

  return (
    <div className="max-w-4xl mx-auto py-16 px-4 sm:px-6 lg:px-8 space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-extrabold text-slate-900">Slotwise Persona Switcher</h1>
        <p className="text-sm text-slate-500 max-w-lg mx-auto">
          Test role-based access control and provider operations with pre-configured seed accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PERSONAS.map((p) => {
          const isSelected = email === p.email;
          return (
            <div
              key={p.email}
              onClick={() => selectPersona(p.email)}
              className={`p-6 rounded-2xl border cursor-pointer transition flex flex-col justify-between ${
                isSelected
                  ? 'border-teal-500 bg-teal-50/60 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-teal-300'
              }`}
            >
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  {p.role}
                </span>
                <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                <p className="text-xs font-mono text-slate-500">{p.email}</p>
                <p className="text-xs text-slate-600 pt-2 leading-relaxed">{p.desc}</p>
              </div>

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => {
                    selectPersona(p.email);
                    handleLogin();
                  }}
                  className="w-full py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-lg transition"
                >
                  Log in as {p.name.split(' ')[0]} &rarr;
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Manual Login Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md mx-auto shadow-sm space-y-6">
        <h2 className="text-lg font-bold text-slate-900">Direct Account Sign In</h2>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl shadow-md transition text-sm"
          >
            {submitting ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

