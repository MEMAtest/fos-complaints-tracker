'use client';

import { useEffect, useState } from 'react';
import { ArrowUpRight, Loader2, Scale } from 'lucide-react';
import { CaseDetailSheet } from '@/components/dashboard/case-detail-sheet';
import { useCaseDetail } from '@/hooks/use-fos-dashboard';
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
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0f1f4f]">
          <Scale className="h-3.5 w-3.5 text-[#c9971a]" aria-hidden="true" />
          Live Related FOS Cases
        </p>
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
          Live DB
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-4 text-slate-500">
        Real published Ombudsman decisions matching {topicLabel}. Click any decision to inspect full reasoning.
      </p>

      {loading ? (
        <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#0f1f4f]" aria-hidden="true" />
          Loading matching decisions...
        </div>
      ) : cases.length === 0 ? (
        <p className="py-4 text-xs text-slate-500">No recent decisions matched this query.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {cases.map((item) => {
            const upheld = item.outcome === 'upheld' || item.outcome === 'partially_upheld';
            return (
              <button
                key={item.caseId}
                type="button"
                onClick={() => setSelectedCaseId(item.caseId)}
                className="group block w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-[#0f1f4f]/30 hover:bg-white hover:shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#0f1f4f] group-hover:underline">
                    {item.decisionReference}
                  </span>
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      upheld ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                    )}
                  >
                    {upheld ? 'Upheld' : 'Not upheld'}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-[#08162f]">
                  {item.firmName || 'Published respondent firm'}
                </p>
                {item.decisionSummary && (
                  <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-600">
                    {item.decisionSummary}
                  </p>
                )}
                <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span>{item.decisionDate ? formatDate(item.decisionDate) : 'Published'}</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#0f1f4f]">
                    Inspect <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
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
