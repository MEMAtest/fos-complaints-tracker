'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, Loader2, Plus, Search, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/components/auth/auth-provider';
import { ComplaintFormDialog } from './ComplaintFormDialog';
import type { ComplaintFacets, ComplaintFilters, ComplaintListResult, ComplaintRecord } from '@/lib/complaints/types';
import { formatDate, formatNumber } from '@/lib/utils';

const DEFAULT_FILTERS: ComplaintFilters = {
  query: '',
  status: 'all',
  priority: 'all',
  firm: '',
  product: '',
  assignedTo: '',
  reviewer: '',
  letterStatus: 'all',
  hasEvidence: 'all',
  slaState: 'all',
  fosReferred: 'all',
  page: 1,
  pageSize: 20,
};

export function ComplaintsRegisterClient() {
  const [filters, setFilters] = useState<ComplaintFilters>(() => {
    const state = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('slaState') : null;
    return state === 'overdue' || state === 'due_soon' ? { ...DEFAULT_FILTERS, slaState: state } : DEFAULT_FILTERS;
  });
  const [data, setData] = useState<ComplaintListResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ComplaintRecord | null>(null);
  const [facets, setFacets] = useState<ComplaintFacets>({ firms: [], products: [], assignedTo: [], reviewers: [] });
  const { can } = useAuth();
  const canEdit = can('operator');
  const canExport = can('reviewer');

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/complaints/facets', { cache: 'no-store' })
      .then(async (response) => ({ response, payload: await response.json().catch(() => ({})) }))
      .then(({ response, payload }) => {
        if (!cancelled && response.ok && payload.success) setFacets(payload.facets);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.query) params.set('query', filters.query);
      if (filters.status !== 'all') params.set('status', filters.status);
      if (filters.priority !== 'all') params.set('priority', filters.priority);
      if (filters.firm) params.set('firm', filters.firm);
      if (filters.product) params.set('product', filters.product);
      if (filters.assignedTo) params.set('assignedTo', filters.assignedTo);
      if (filters.reviewer) params.set('reviewer', filters.reviewer);
      if (filters.letterStatus !== 'all') params.set('letterStatus', filters.letterStatus);
      if (filters.hasEvidence !== 'all') params.set('hasEvidence', filters.hasEvidence);
      if (filters.slaState !== 'all') params.set('slaState', filters.slaState);
      if (filters.fosReferred !== 'all') params.set('fosReferred', filters.fosReferred);
      params.set('page', String(filters.page));
      params.set('pageSize', String(filters.pageSize));
      const response = await fetch(`/api/complaints?${params.toString()}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to fetch complaints.');
      }
      setData({
        records: payload.records || [],
        total: payload.total || 0,
        page: payload.page || filters.page,
        pageSize: payload.pageSize || filters.pageSize,
        totalPages: payload.totalPages || 1,
        stats: payload.stats,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch complaints.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchComplaints();
  }, [fetchComplaints]);

  const firms = facets.firms;
  const products = facets.products;
  const exportHref = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.query) params.set('query', filters.query);
    if (filters.status !== 'all') params.set('status', filters.status);
    if (filters.priority !== 'all') params.set('priority', filters.priority);
    if (filters.firm) params.set('firm', filters.firm);
    if (filters.product) params.set('product', filters.product);
    if (filters.assignedTo) params.set('assignedTo', filters.assignedTo);
    if (filters.reviewer) params.set('reviewer', filters.reviewer);
    if (filters.letterStatus !== 'all') params.set('letterStatus', filters.letterStatus);
    if (filters.hasEvidence !== 'all') params.set('hasEvidence', filters.hasEvidence);
    if (filters.slaState !== 'all') params.set('slaState', filters.slaState);
    if (filters.fosReferred !== 'all') params.set('fosReferred', filters.fosReferred);
    return `/api/complaints/export?${params.toString()}`;
  }, [filters]);

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 py-5 md:px-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Complaints Workspace</h1>
          <p className="mt-1 text-sm text-slate-600">Review deadlines and open a complaint to see its timeline, evidence and actions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit ? <Link href="/imports/complaints" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-slate-300">
            <Upload className="h-4 w-4" /> Bulk import
          </Link> : null}
          {canExport ? <a data-testid="complaints-export" href={exportHref} download className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-slate-300">
            <Download className="h-4 w-4" /> Export CSV
          </a> : null}
          {canEdit ? <Button className="gap-2 bg-teal-800 hover:bg-teal-900" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-4 w-4" /> Add complaint
          </Button> : null}
        </div>
      </section>

      <section aria-label="Complaint queue summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <MetricCard label="Overdue" value={data ? formatNumber(data.stats.overdueComplaints) : '—'} helper="Filter overdue complaints" tone="overdue" pressed={filters.slaState === 'overdue'} onClick={() => setFilters((current) => ({ ...current, slaState: current.slaState === 'overdue' ? 'all' : 'overdue', page: 1 }))} />
        <MetricCard label="Due within 7 days" value={data ? formatNumber(data.stats.dueSoonComplaints) : '—'} helper="Filter upcoming deadlines" tone="due" pressed={filters.slaState === 'due_soon'} onClick={() => setFilters((current) => ({ ...current, slaState: current.slaState === 'due_soon' ? 'all' : 'due_soon', page: 1 }))} />
        <MetricCard label="Total complaints" value={data ? formatNumber(data.stats.totalComplaints) : '—'} helper="Operational complaints records in workspace." />
        <MetricCard label="Open complaints" value={data ? formatNumber(data.stats.openComplaints) : '—'} helper="Still in active workflow." />
      </section>

      {data && (
        <dl className="flex flex-wrap gap-x-5 gap-y-1 px-1 text-sm text-slate-700">
          {[
            ['Urgent', data.stats.urgentComplaints],
            ['FOS referred', data.stats.referredToFos],
            ['Open actions', data.stats.openActions],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center gap-1.5">
              <dt>{label}</dt>
              <dd className="font-semibold tabular-nums text-slate-950">{formatNumber(Number(value))}</dd>
            </div>
          ))}
        </dl>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-6 xl:grid-cols-8">
          <label className="relative md:col-span-2 xl:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              data-testid="complaints-query"
              aria-label="Search complaints"
              value={filters.query}
              onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value, page: 1 }))}
              placeholder="Search complaint, notes, letters, evidence, owner"
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm"
            />
          </label>
          <select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value as ComplaintFilters['status'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="escalated">Escalated</option>
            <option value="referred_to_fos">Referred to FOS</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select value={filters.priority} onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value as ComplaintFilters['priority'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
          <select value={filters.fosReferred} onChange={(event) => setFilters((current) => ({ ...current, fosReferred: event.target.value as ComplaintFilters['fosReferred'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All FOS states</option>
            <option value="yes">FOS referred</option>
            <option value="no">Not referred</option>
          </select>
          <select data-testid="complaints-letter-status" value={filters.letterStatus} onChange={(event) => setFilters((current) => ({ ...current, letterStatus: event.target.value as ComplaintFilters['letterStatus'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All letter states</option>
            <option value="draft">Draft</option>
            <option value="generated">Generated</option>
            <option value="under_review">Under review</option>
            <option value="approved">Approved</option>
            <option value="rejected_for_rework">Rejected for rework</option>
            <option value="sent">Sent</option>
          </select>
          <select data-testid="complaints-has-evidence" value={filters.hasEvidence} onChange={(event) => setFilters((current) => ({ ...current, hasEvidence: event.target.value as ComplaintFilters['hasEvidence'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All evidence states</option>
            <option value="yes">Has evidence</option>
            <option value="no">No evidence</option>
          </select>
          <select data-testid="complaints-sla-state" value={filters.slaState} onChange={(event) => setFilters((current) => ({ ...current, slaState: event.target.value as ComplaintFilters['slaState'], page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="all">All SLA states</option>
            <option value="on_track">On track</option>
            <option value="due_soon">Due soon</option>
            <option value="overdue">Overdue</option>
            <option value="closed">Closed</option>
          </select>
          <select value={filters.firm} onChange={(event) => setFilters((current) => ({ ...current, firm: event.target.value, page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All firms</option>
            {firms.map((firm) => <option key={firm} value={firm}>{firm}</option>)}
          </select>
          <select value={filters.product} onChange={(event) => setFilters((current) => ({ ...current, product: event.target.value, page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All products</option>
            {products.map((product) => <option key={product} value={product}>{product}</option>)}
          </select>
          <select value={filters.assignedTo} onChange={(event) => setFilters((current) => ({ ...current, assignedTo: event.target.value, page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All owners</option>
            {facets.assignedTo.map((owner) => <option key={owner} value={owner}>{owner}</option>)}
          </select>
          <select data-testid="complaints-reviewer" value={filters.reviewer} onChange={(event) => setFilters((current) => ({ ...current, reviewer: event.target.value, page: 1 }))} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
            <option value="">All reviewers</option>
            {facets.reviewers.map((reviewer) => <option key={reviewer} value={reviewer}>{reviewer}</option>)}
          </select>
          <div className="md:col-span-6 xl:col-span-8 flex justify-end">
            <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>Reset filters</Button>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Complaints Register</h2>
            <p className="text-sm text-slate-500">{data ? `${formatNumber(data.total)} complaints matched the current filters.` : 'Loading complaints register.'}</p>
          </div>
        </div>
        {loading ? (
          <div className="space-y-3 px-6 py-8 text-slate-400">
            <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading complaints register</div>
            <div className="grid gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-16 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="space-y-3 px-6 py-12 text-sm">
            <p className="font-semibold text-rose-600">Unable to load complaints workspace.</p>
            <p className="text-slate-500">{error}</p>
            <div>
              <Button variant="outline" onClick={() => void fetchComplaints()}>Retry</Button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Complainant</TableHead>
                  <TableHead>Firm</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Received</TableHead>
                  <TableHead>SLA</TableHead>
                  <TableHead>Letters</TableHead>
                  <TableHead>Evidence</TableHead>
                  <TableHead>FOS</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data?.records || []).map((record) => (
                  <TableRow key={record.id}>
                    <TableCell><Link href={`/complaints/${record.id}`} className="font-semibold text-teal-800 hover:underline">{record.complaintReference}</Link></TableCell>
                    <TableCell>{record.complainantName}</TableCell>
                    <TableCell>{record.firmName}</TableCell>
                    <TableCell><Badge className="bg-slate-100 text-slate-700">{record.status.replace(/_/g, ' ')}</Badge></TableCell>
                    <TableCell><Badge variant="outline">{record.priority}</Badge></TableCell>
                    <TableCell>{formatDate(record.receivedDate)}</TableCell>
                    <TableCell>
                      {record.slaSummary ? (
                        <Badge className={record.slaSummary.state === 'overdue' ? 'whitespace-nowrap bg-rose-100 text-rose-900' : record.slaSummary.state === 'due_soon' ? 'whitespace-nowrap bg-amber-100 text-amber-900' : 'whitespace-nowrap bg-slate-100 text-slate-700'}>
                          {record.slaSummary.state.replace(/_/g, ' ')}
                        </Badge>
                      ) : '—'}
                    </TableCell>
                    <TableCell>
                      {record.latestLetterStatus ? (
                        <div className="space-y-1">
                          <Badge variant="outline">{record.latestLetterStatus.replace(/_/g, ' ')}</Badge>
                          {record.latestReviewedBy ? <p className="text-xs text-slate-500">Reviewer: {record.latestReviewedBy}</p> : null}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">No letters</span>
                      )}
                    </TableCell>
                    <TableCell>{record.evidenceCount || 0}</TableCell>
                    <TableCell>{record.fosReferred ? 'Yes' : 'No'}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {canEdit ? <Button size="sm" variant="outline" onClick={() => { setEditing(record); setDialogOpen(true); }}>Edit</Button> : null}
                        <Link href={`/complaints/${record.id}`} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                          Open <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {data && data.records.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="py-12 text-center">
                      <div className="mx-auto max-w-md space-y-3">
                        <p className="text-base font-semibold text-slate-900">No complaints matched the current filter set.</p>
                        <p className="text-sm text-slate-500">Try widening the search, clearing one of the workflow filters, or import a new complaints file.</p>
                        <div className="flex justify-center gap-2">
                          <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</Button>
                          {canEdit ? <Button onClick={() => { setEditing(null); setDialogOpen(true); }}>Add complaint</Button> : null}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
        )}

        {data ? (
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
            <span>Page {data.page} of {data.totalPages}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFilters((current) => ({ ...current, page: Math.max(1, current.page - 1) }))} disabled={data.page <= 1}>Previous</Button>
              <Button variant="outline" size="sm" onClick={() => setFilters((current) => ({ ...current, page: Math.min(data.totalPages, current.page + 1) }))} disabled={data.page >= data.totalPages}>Next</Button>
            </div>
          </div>
        ) : null}
      </section>

      <ComplaintFormDialog open={dialogOpen} onOpenChange={setDialogOpen} record={editing} onSaved={fetchComplaints} />
    </div>
  );
}

function MetricCard({ label, value, helper, tone, onClick, pressed }: {
  label: string;
  value: string;
  helper: string;
  tone?: 'overdue' | 'due';
  onClick?: () => void;
  pressed?: boolean;
}) {
  if (onClick) {
    return (
      <button type="button" aria-pressed={pressed} onClick={onClick} className={`rounded-xl border p-3 text-left shadow-sm hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${tone === 'overdue' ? 'border-rose-200 bg-rose-50 text-rose-950' : 'border-amber-200 bg-amber-50 text-amber-950'} ${pressed ? 'ring-2 ring-inset ring-current' : ''}`}>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-2xl font-semibold tabular-nums">{value}</span>
        <span className="block text-xs">{helper}</span>
      </button>
    );
  }
  return (
    <Card>
      <CardHeader className="px-3 pb-1 pt-3">
        <CardTitle className="text-sm text-slate-700">{label}</CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <div className="text-2xl font-semibold text-slate-900">{value}</div>
        <p className="mt-1 text-xs text-slate-500">{helper}</p>
      </CardContent>
    </Card>
  );
}
