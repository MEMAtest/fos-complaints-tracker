'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, CircleAlert, ClipboardList, ListChecks } from 'lucide-react';
import type { ComplaintListResult } from '@/lib/complaints/types';
import { formatDate, formatNumber } from '@/lib/utils';

export function WorkspaceOperations() {
  const [data, setData] = useState<ComplaintListResult | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/complaints?pageSize=5', { cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error('Unable to load the complaint queue.');
        const payload: ComplaintListResult = await response.json();
        if (!controller.signal.aborted) setData(payload);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const metrics = [
    { label: 'Open complaints', key: 'openComplaints', href: '/complaints', icon: ClipboardList, tone: 'border-sky-200 bg-sky-50 text-sky-900' },
    { label: 'Due within 7 days', key: 'dueSoonComplaints', href: '/complaints?slaState=due_soon', icon: CalendarClock, tone: 'border-amber-200 bg-amber-50 text-amber-900' },
    { label: 'Overdue complaints', key: 'overdueComplaints', href: '/complaints?slaState=overdue', icon: CircleAlert, tone: 'border-rose-200 bg-rose-50 text-rose-900' },
    { label: 'Open actions', key: 'openActions', icon: ListChecks, tone: 'border-teal-200 bg-teal-50 text-teal-900' },
  ] as const;

  const completed = data ? data.stats.totalComplaints - data.stats.openComplaints : 0;
  const activeShare = data?.stats.totalComplaints ? data.stats.openComplaints / data.stats.totalComplaints * 100 : 0;

  return (
    <section aria-labelledby="operations-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="operations-heading" className="text-2xl font-semibold tracking-tight text-slate-950">Complaint Management Overview</h1>
        <Link href="/complaints" className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900">
          Open complaint register <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
      {error && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-rose-800" role="alert">
          Complaint activity is temporarily unavailable.
          <button type="button" className="font-semibold underline" onClick={() => { setError(false); setAttempt(attempt + 1); }}>Retry</button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-busy={!data && !error}>
        {metrics.map(({ label, key, icon: Icon, tone, ...metric }) => {
          const content = (
            <>
              <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold sm:text-sm">{label}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">{data ? formatNumber(data.stats[key]) : '—'}</p>
              </div>
            </>
          );
          const className = `flex items-center gap-2 rounded-2xl border p-3 sm:gap-3 sm:p-4 ${tone}`;
          return 'href' in metric
            ? <Link key={key} href={metric.href} className={`${className} hover:shadow-sm hover:underline`}>{content}</Link>
            : <div key={key} className={className}>{content}</div>;
        })}
      </div>
      {data && (
        <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-950">Recent complaints</h2>
            {data.records.length ? (
              <ul className="divide-y divide-slate-100">
                {data.records.map((record) => {
                  const deadline = record.slaSummary?.state;
                  const deadlineLabel = deadline === 'overdue' ? 'Overdue' : deadline === 'due_soon' ? 'Due soon' : null;
                  const tone = deadline === 'overdue' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900';
                  return (
                    <li key={record.id}>
                      <Link href={`/complaints/${record.id}`} className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-2 px-4 py-2.5 text-sm hover:bg-teal-50 sm:grid-cols-[1.3fr_1fr_1fr_auto] sm:gap-4">
                        <span className="min-w-0">
                          <span className="block break-words font-semibold text-teal-800">{record.complaintReference}</span>
                          <span className="block break-words text-xs text-slate-600">{record.firmName}</span>
                        </span>
                        <span className="hidden break-words text-slate-700 sm:block">{record.product || 'Unspecified product'}</span>
                        <span className="hidden text-slate-600 sm:block">Received {formatDate(record.receivedDate)}</span>
                        <span className={`justify-self-end rounded-full px-2 py-1 text-xs font-semibold capitalize ${deadlineLabel ? tone : 'bg-slate-100 text-slate-700'}`}>
                          {deadlineLabel || record.status.replace(/_/g, ' ')}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="px-4 py-3 text-sm text-slate-600">No complaints have been added yet.</p>}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold text-slate-950">Complaint status mix</h2>
            {data.stats.totalComplaints ? (
              <div aria-hidden="true" className="my-3 flex h-2.5 overflow-hidden rounded-full bg-teal-200">
                <div className="h-full bg-teal-800" style={{ width: `${activeShare}%` }} />
              </div>
            ) : null}
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-700"><span className="h-2.5 w-2.5 rounded-full bg-teal-800" aria-hidden="true" /> Active</dt>
                <dd className="font-semibold tabular-nums text-slate-950">{formatNumber(data.stats.openComplaints)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="flex items-center gap-2 text-slate-700"><span className="h-2.5 w-2.5 rounded-full bg-teal-200" aria-hidden="true" /> Resolved or closed</dt>
                <dd className="font-semibold tabular-nums text-slate-950">{formatNumber(completed)}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
