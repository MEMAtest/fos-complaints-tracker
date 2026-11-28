'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Loader2, Scale } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ComplaintTimeline } from './ComplaintTimeline';
import { DeadlineTracker } from './DeadlineTracker';
import { QuickActions } from './QuickActions';
import { ComplaintActionsPanel } from './ComplaintActionsPanel';
import { ComplaintEvidencePanel } from './ComplaintEvidencePanel';
import { ComplaintLettersPanel } from './ComplaintLettersPanel';
import type { ComplaintAction, ComplaintActivity, ComplaintEvidence, ComplaintLetter, ComplaintRecord } from '@/lib/complaints/types';
import { formatDate, formatDateTime, formatNumber } from '@/lib/utils';

interface ComplaintPayload extends ComplaintRecord {
  activities?: ComplaintActivity[];
  evidence?: ComplaintEvidence[];
  letters?: ComplaintLetter[];
  actions?: ComplaintAction[];
}

export function ComplaintDetailView({ complaintId }: { complaintId: string }) {
  const [complaint, setComplaint] = useState<ComplaintPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'timeline' | 'evidence' | 'letters'>('overview');

  const request = useRef<AbortController | null>(null);

  const fetchComplaint = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, { cache: 'no-store', signal: controller.signal });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to load complaint.');
      }
      if (!controller.signal.aborted) setComplaint(payload.complaint || null);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Failed to load complaint.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    void fetchComplaint();
    return () => request.current?.abort();
  }, [fetchComplaint]);

  const statusTone = useMemo(() => {
    switch (complaint?.status) {
      case 'resolved':
      case 'closed':
        return 'bg-emerald-100 text-emerald-700';
      case 'escalated':
      case 'referred_to_fos':
        return 'bg-rose-100 text-rose-700';
      case 'investigating':
        return 'bg-amber-100 text-amber-700';
      default:
        return 'bg-blue-100 text-blue-700';
    }
  }, [complaint?.status]);

  if (loading && complaint?.id !== complaintId) {
    return <div className="flex items-center justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-slate-400" /></div>;
  }

  if (!complaint || complaint.id !== complaintId) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 text-center">
        <p className="text-lg font-semibold text-slate-900">Complaint unavailable</p>
        <p className="mt-2 text-sm text-slate-500">{error || 'This complaint record could not be found.'}</p>
        <Link href="/complaints" className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">
          <ArrowLeft className="h-4 w-4" /> Back to complaints
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 py-5 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 sm:px-5 shadow-sm">
        <div className="min-w-0">
          <Link href="/complaints" className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-teal-800">
            <ArrowLeft className="h-4 w-4" /> Back to complaints workspace
          </Link>
          <h1 className="break-words text-2xl font-semibold tracking-tight text-slate-900">{complaint.complainantName}</h1>
          <p className="mt-1 break-words text-sm text-slate-600">Reference {complaint.complaintReference} · {complaint.firmName}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={`${statusTone} capitalize`}>{complaint.status.replace(/_/g, ' ')}</Badge>
          <Badge variant="outline" className={complaint.priority === 'urgent' || complaint.priority === 'high' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-slate-200 bg-slate-100 text-slate-800'}>{complaint.priority} priority</Badge>
          {complaint.fosReferred ? <Badge className="bg-rose-100 text-rose-700"><Scale className="mr-1 h-3.5 w-3.5" />FOS referred</Badge> : null}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-800">
          {error}
          <button type="button" className="font-semibold underline" onClick={() => void fetchComplaint()}>Retry</button>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-4">
        <Row label="Assigned owner" value={complaint.assignedTo || 'Unassigned'} />
        <Row label="Received" value={formatDate(complaint.receivedDate)} />
        <Row label="Final response due" value={complaint.eightWeekDueDate ? formatDate(complaint.eightWeekDueDate) : 'Unscheduled'} />
        <Row label="Product" value={complaint.product || 'Unspecified'} />
      </dl>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div aria-label="Complaint sections" role="group" className="flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            {(['overview', 'timeline', 'evidence', 'letters'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-xl px-3 py-2 text-sm font-semibold ${activeTab === tab ? 'bg-teal-800 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                {tab === 'letters' ? 'Letters & Responses' : tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'overview' ? (
            <>
              <Card>
                <CardHeader className="p-4"><CardTitle className="text-base">Complaint summary</CardTitle></CardHeader>
                <CardContent className="space-y-3 p-4 pt-0 text-sm text-slate-700">
                  <p className="whitespace-pre-line break-words">{complaint.description || 'No complaint narrative has been captured yet.'}</p>
                  <dl className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2">
                    <Row label="Root cause" value={complaint.rootCause || 'Not yet classified'} />
                    <Row label="Updated" value={formatDateTime(complaint.updatedAt)} />
                    <Row label="Resolution" value={complaint.resolution || 'No final resolution recorded'} />
                    <Row label="Compensation / redress" value={complaint.compensationAmount != null ? `£${formatNumber(complaint.compensationAmount)}` : 'No redress recorded'} />
                    {complaint.linkedFosCaseId ? <Row label="Linked FOS case" value={complaint.linkedFosCaseId} /> : null}
                  </dl>
                </CardContent>
              </Card>
              <ComplaintTimeline activities={complaint.activities?.slice(0, 3) || []} onViewAll={() => setActiveTab('timeline')} />
            </>
          ) : null}

          {activeTab === 'timeline' ? <ComplaintTimeline activities={complaint.activities || []} /> : null}

          {activeTab === 'evidence' ? <ComplaintEvidencePanel complaintId={complaint.id} evidence={complaint.evidence || []} onRefresh={fetchComplaint} /> : null}

          {activeTab === 'letters' ? <ComplaintLettersPanel complaint={complaint} letters={complaint.letters || []} onRefresh={fetchComplaint} /> : null}
        </div>

        <div className="min-w-0 space-y-4">
          <DeadlineTracker
            receivedDate={complaint.receivedDate}
            fourWeekDueDate={complaint.fourWeekDueDate}
            eightWeekDueDate={complaint.eightWeekDueDate}
            finalResponseDate={complaint.finalResponseDate}
            resolvedDate={complaint.resolvedDate}
            slaSummary={complaint.slaSummary || null}
          />
          <ComplaintActionsPanel complaintId={complaint.id} actions={complaint.actions || []} slaSummary={complaint.slaSummary || null} onRefresh={fetchComplaint} />
          <QuickActions complaint={complaint} onRefresh={fetchComplaint} />
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 bg-white px-3 py-2.5">
      <dt className="text-xs font-medium text-slate-600">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-sm font-medium text-slate-900">{value}</dd>
    </div>
  );
}
