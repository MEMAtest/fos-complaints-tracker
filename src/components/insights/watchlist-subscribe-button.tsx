'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Loader2, X } from 'lucide-react';
import { trackPublicEvent } from '@/lib/analytics/public-events';

interface WatchlistSubscribeButtonProps {
  targetKind: 'firm' | 'product' | 'type' | 'year';
  targetSlug: string;
  targetLabel: string;
}

export function WatchlistSubscribeButton({
  targetKind,
  targetSlug,
  targetLabel,
}: WatchlistSubscribeButtonProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [cadence, setCadence] = useState<'weekly' | 'monthly'>('weekly');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/watchlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, targetKind, targetSlug, targetLabel, cadence }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not save alert.');
      setSaved(true);
      trackPublicEvent('watchlist_subscribed', { targetKind, targetSlug, cadence });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save alert.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSaved(false);
          setError(null);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
      >
        <Bell className="h-3.5 w-3.5 text-amber-700" />
        Watch weekly alerts
      </button>

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-slate-950">Watch FOS Decisions</h3>
            <p className="text-xs text-slate-500">Get notified when new rulings publish for {targetLabel}.</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close watchlist dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {saved ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Watchlist alert active
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                We will send {cadence} FOS decision updates for <strong>{targetLabel}</strong> to <strong>{email}</strong>.
              </p>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={handleSubmit}>
              <label className="block text-xs font-medium text-slate-700">
                Work email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  placeholder="compliance@firm.co.uk"
                />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Digest frequency
                <select
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value as 'weekly' | 'monthly')}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="weekly">Weekly FOS digest (Mondays)</option>
                  <option value="monthly">Monthly executive summary</option>
                </select>
              </label>
              {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#102a4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173960] disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Activate watchlist alert
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
