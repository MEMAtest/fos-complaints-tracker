'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RegComplaintsLockup } from '@/components/brand/regcomplaints-brand';

export function LoginForm({ nextPath, destination }: { nextPath: string; destination: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to sign in.');
      }
      window.location.assign(nextPath);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#dbeafe,_#f8fafc_55%)] px-4 py-10">
      <Card className="w-full max-w-md border-slate-200 shadow-xl shadow-slate-200/60">
        <CardHeader className="space-y-4">
          <div className="rounded-2xl border border-slate-200/80 bg-[#faf8f2] px-4 py-3">
            <RegComplaintsLockup width={280} tone="light" className="mx-auto" />
          </div>
          <div>
            <CardTitle className="text-2xl font-semibold text-slate-900">Workspace sign in</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Sign in to open {destination}.</p>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Email</span>
              <input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                data-testid="login-email"
                autoComplete="username"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="you@example.com"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Password</span>
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                data-testid="login-password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                placeholder="Enter your password"
              />
            </label>

            {error ? <p role="alert" className="text-sm text-rose-700">{error}</p> : null}

            <Button type="submit" className="w-full gap-2" disabled={saving} data-testid="login-submit">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              Sign in
            </Button>
          </form>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-sm">
            <Link href="/register" className="font-semibold text-[#102a4e] underline underline-offset-2">Create isolated workspace</Link>
            <Link href="/workspace" className="font-semibold text-slate-700 underline underline-offset-2">Back to Workspace</Link>
            <a href="mailto:contact@memaconsultants.com?subject=RegComplaints%20workspace%20access" className="font-semibold text-slate-700 underline underline-offset-2">Email for access help</a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
