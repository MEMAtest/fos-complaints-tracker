'use client';

import { FormEvent, Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Building2, Loader2, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RegComplaintsLockup } from '@/components/brand/regcomplaints-brand';

function RegisterFormInner() {
  const searchParams = useSearchParams();
  const initialPlan = searchParams.get('plan') === 'pro' ? 'pro' : 'operations';

  const [organizationName, setOrganizationName] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [plan, setPlan] = useState<'pro' | 'operations'>(initialPlan);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationName, fullName, email, password, plan }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Could not create organisation workspace.');
      }
      window.location.assign('/complaints');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create organisation workspace.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#dbeafe,_#f8fafc_55%)] px-4 py-10">
      <Card className="w-full max-w-md border-slate-200 shadow-xl shadow-slate-200/60">
        <CardHeader className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-[#faf8f2] px-4 py-3">
            <RegComplaintsLockup width={260} tone="light" className="mx-auto" />
          </div>
          <div>
            <CardTitle className="font-serif text-2xl font-semibold text-slate-900">
              Create your isolated workspace
            </CardTitle>
            <p className="mt-1 text-sm text-slate-600">
              Launch a private, tenant-isolated UK complaints workspace for your firm in 30 seconds.
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-3.5" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPlan('pro')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  plan === 'pro' ? 'border-[#102a4e] bg-[#102a4e]/5 font-semibold text-[#102a4e]' : 'border-slate-200 text-slate-600'
                }`}
              >
                <span className="block font-semibold">Intelligence Pro</span>
                <span className="text-[11px] opacity-80">£149/mo · 3 seats</span>
              </button>
              <button
                type="button"
                onClick={() => setPlan('operations')}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  plan === 'operations' ? 'border-[#102a4e] bg-[#102a4e]/5 font-semibold text-[#102a4e]' : 'border-slate-200 text-slate-600'
                }`}
              >
                <span className="block font-semibold">Operations</span>
                <span className="text-[11px] opacity-80">£499/mo · 10 seats</span>
              </button>
            </div>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Organisation name</span>
              <input
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="e.g. Sterling Insurance UK Ltd"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Your full name</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Jane Smith"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Work email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                type="email"
                autoComplete="email"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="jane@sterlinginsurance.co.uk"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Password (min 10 characters)</span>
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={10}
                type="password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Create a strong password"
              />
            </label>

            {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}

            <Button type="submit" className="w-full gap-2" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Building2 className="h-4 w-4" />}
              Create isolated workspace
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Strict tenant isolation
            </span>
            <Link href="/login" className="font-semibold text-[#102a4e] underline underline-offset-2">
              Already have an account? Sign in
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading workspace setup...</div>}>
      <RegisterFormInner />
    </Suspense>
  );
}
