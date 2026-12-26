'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, ArrowUpRight, CheckCircle2, FileText, Loader2, Scale } from 'lucide-react';
import { CaseDetailSheet } from '@/components/dashboard/case-detail-sheet';
import { useCaseDetail } from '@/hooks/use-fos-dashboard';
import { trackPublicEvent } from '@/lib/analytics/public-events';
import { cn, formatDate } from '@/lib/utils';

interface RelatedCaseItem {
  caseId: string;
  decisionReference: string;
  decisionDate: string | null;
  firmName: string | null;
  productGroup: string | null;
  outcome: string;
  decisionSummary: string | null;
}

interface ArticleRelatedCasesProps {
  query: string;
  topicLabel: string;
}

function cleanCaseSummary(raw: string | null, ref: string): string {
  if (!raw) return 'Published Financial Ombudsman determination. Click to inspect full reasoning and final award.';
  const cleaned = raw
    .replace(new RegExp(`^\\s*${ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*`, 'i'), '')
    .replace(/^(?:The\s+)?complaint\s*[:\-]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || 'Published Financial Ombudsman determination. Click to inspect full reasoning and final award.';
}

export function ArticleRelatedCases({ query, topicLabel }: ArticleRelatedCasesProps) {
  const [cases, setCases] = useState<RelatedCaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { selectedCaseId, setSelectedCaseId, selectedCase, caseLoading, caseError } = useCaseDetail();

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ query, pageSize: '5' });
        const res = await fetch(`/api/fos/cases?${params.toString()}`, { signal: controller.signal });
        const payload = await res.json().catch(() => null);
        if (!controller.signal.aborted && payload?.success && Array.isArray(payload.data?.cases)) {
          setCases(payload.data.cases.slice(0, 4));
        }
      } catch {
        // best-effort live sidebar enrichment
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [query]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0f1f4f] text-[#f5daa3] shadow-sm">
          <Scale className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#08162f]">
              Related FOS Decisions
            </h2>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              Live Corpus
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-4 text-slate-600">
            Real Financial Ombudsman rulings on <strong>{topicLabel}</strong>. Click any case to read the full reasoning and final award.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0f1f4f]" aria-hidden="true" />
          Loading published Ombudsman decisions...
        </div>
      ) : cases.length === 0 ? (
        <p className="py-4 text-xs text-slate-500">No recent decisions matched this topic.</p>
      ) : (
        <div className="mt-3.5 space-y-2.5">
          {cases.map((item) => {
            const upheld = item.outcome === 'upheld' || item.outcome === 'partially_upheld';
            const summary = cleanCaseSummary(item.decisionSummary, item.decisionReference);
            return (
              <button
                key={item.caseId}
                type="button"
                onClick={() => {
                  trackPublicEvent('fos_case_inspected', {
                    source: 'journal_sidebar',
                    decisionReference: item.decisionReference,
                    topic: topicLabel,
                  });
                  setSelectedCaseId(item.caseId);
                }}
                className="group block w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-[#0f1f4f]/35 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#0f1f4f] group-hover:underline">
                    <FileText className="h-3 w-3 shrink-0 text-[#c9971a]" aria-hidden="true" />
                    {item.decisionReference}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      upheld ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                    )}
                  >
                    {upheld ? (
                      <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {upheld ? 'Upheld' : 'Not upheld'}
                  </span>
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-[#08162f]">
                    {item.firmName || 'Published respondent firm'}
                  </p>
                  {item.productGroup && (
                    <span className="shrink-0 rounded bg-slate-200/70 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-600">
                      {item.productGroup.slice(0, 18)}
                    </span>
                  )}
                </div>

                <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-slate-600">
                  {summary}
                </p>

                <div className="mt-2 flex items-center justify-between border-t border-slate-200/60 pt-1.5 text-[10px] text-slate-500">
                  <span>Decided {item.decisionDate ? formatDate(item.decisionDate) : 'recently'}</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#0f1f4f]">
                    Read ruling <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CaseDetailSheet
        open={!!selectedCaseId}
        onOpenChange={(open) => !open && setSelectedCaseId(null)}
        caseDetail={selectedCase}
        loading={caseLoading}
        error={caseError}
        onSelectCase={setSelectedCaseId}
      />
    </div>
  );
}
