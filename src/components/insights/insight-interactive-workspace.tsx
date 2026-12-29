'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calculator,
  GitCompare,
  HelpCircle,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PublicTrackedLink } from '@/components/analytics/public-tracked-link';
import { WatchlistSubscribeButton } from '@/components/insights/watchlist-subscribe-button';
import { CaseDetailSheet } from '@/components/dashboard/case-detail-sheet';
import { useCaseDetail } from '@/hooks/use-fos-dashboard';
import { trackPublicEvent } from '@/lib/analytics/public-events';
import type { InsightPageData } from '@/lib/insights/types';
import { cn, formatDate, formatNumber } from '@/lib/utils';

type WorkspaceTab = 'analysis' | 'decisions' | 'faq';

interface LiveTrendRow {
  year: string;
  total: number;
  upheldRate: number;
}

function buildTrendParams(page: InsightPageData): URLSearchParams {
  const params = new URLSearchParams();
  if (page.kind === 'firm' && page.entityKey) {
    params.set('firm', page.entityKey);
  } else if (page.kind === 'product' && page.entityKey) {
    params.set('product', page.entityKey);
  } else if (page.kind === 'type' && page.entityKey) {
    params.set('query', page.entityKey);
  } else if (page.kind === 'firm-product' && page.entityKey) {
    const [firmName, productName] = page.entityKey.split('::');
    if (firmName) params.set('firm', firmName);
    if (productName) params.set('product', productName);
  } else if (page.kind === 'year-product' && page.entityKey) {
    const [, productName] = page.entityKey.split('::');
    if (productName) params.set('product', productName);
  }
  return params;
}

export function InsightInteractiveWorkspace({ page }: { page: InsightPageData }) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('analysis');
  const [trends, setTrends] = useState<LiveTrendRow[] | null>(null);
  const [totalTracked, setTotalTracked] = useState(0);
  const { selectedCaseId, setSelectedCaseId, selectedCase, caseLoading, caseError } = useCaseDetail();

  useEffect(() => {
    const controller = new AbortController();
    async function loadTrends() {
      try {
        const params = buildTrendParams(page);
        const res = await fetch(`/api/fos/trends?${params.toString()}`, { signal: controller.signal });
        const payload = await res.json().catch(() => null);
        const rows = Array.isArray(payload?.data?.trends) ? payload.data.trends : [];
        const valid = rows
          .filter((r: { year: number; total: number }) => r.year >= 2018 && r.total > 0)
          .slice(-8)
          .map((r: { year: number; total: number; upheld: number }) => ({
            year: String(r.year),
            total: r.total,
            upheldRate: r.total > 0 ? Number(((r.upheld / r.total) * 100).toFixed(1)) : 0,
          }));
        if (!controller.signal.aborted && valid.length >= 2) {
          setTrends(valid);
          setTotalTracked(valid.reduce((acc: number, row: LiveTrendRow) => acc + row.total, 0));
        }
      } catch {
        // best-effort live trend enrichment
      }
    }
    void loadTrends();
    return () => controller.abort();
  }, [page]);

  const compareHref = page.kind === 'firm' && page.entityKey
    ? `/comparison?firm=${encodeURIComponent(page.entityKey)}`
    : '/comparison';
  const advisorHref = page.kind === 'product' && page.entityKey
    ? `/advisor?product=${encodeURIComponent(page.entityKey)}`
    : '/advisor';

  return (
    <div className="space-y-5">
      {/* 1. Compact 1-Click Action Bar turning organic SEO readers into product users */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <p className="text-xs font-semibold text-[#08162f]">
          Next actions for this intelligence view:
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <PublicTrackedLink
            href={compareHref}
            eventName="insight_action_clicked"
            eventProps={{ source: 'insight_action_bar', action: 'compare', kind: page.kind }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1f4f] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#08162f]"
          >
            <GitCompare className="h-3.5 w-3.5 text-[#f5daa3]" aria-hidden="true" />
            Compare firms
          </PublicTrackedLink>
          <PublicTrackedLink
            href="/check"
            eventName="insight_action_clicked"
            eventProps={{ source: 'insight_action_bar', action: 'check', kind: page.kind }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#08162f] transition hover:border-[#0f1f4f]/30 hover:bg-white"
          >
            <Calculator className="h-3.5 w-3.5 text-[#0f1f4f]" aria-hidden="true" />
            Outcome estimator
          </PublicTrackedLink>
          <PublicTrackedLink
            href={advisorHref}
            eventName="insight_action_clicked"
            eventProps={{ source: 'insight_action_bar', action: 'advisor', kind: page.kind }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#08162f] transition hover:border-[#0f1f4f]/30 hover:bg-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#c9971a]" aria-hidden="true" />
            Advisor brief
          </PublicTrackedLink>
          <PublicTrackedLink
            href="/articles"
            eventName="insight_action_clicked"
            eventProps={{ source: 'insight_action_bar', action: 'journal', kind: page.kind }}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-[#08162f] transition hover:border-[#0f1f4f]/30 hover:bg-white"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#0f1f4f]" aria-hidden="true" />
            Journal briefings
          </PublicTrackedLink>
          <WatchlistSubscribeButton
            targetKind={
              page.kind === 'firm' || page.kind === 'firm-product'
                ? 'firm'
                : page.kind === 'product' || page.kind === 'year-product'
                ? 'product'
                : page.kind === 'year'
                ? 'year'
                : 'type'
            }
            targetSlug={page.canonicalPath.replace(/^\/insights\//, '').replace(/\//g, '-')}
            targetLabel={page.title}
          />
        </div>
      </div>

      {/* 2. Live Interactive Recharts Trend Chart (Volume Bars + Upheld Rate % Line) */}
      {trends && trends.length >= 2 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]/70">
                Live Published FOS Trend
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-[#08162f]">
                Annual Decision Volume &amp; Upheld Rate Trajectory
              </h2>
              <p className="text-xs text-slate-500">
                Multi-year context: published decisions (navy bars) and upheld rate % (gold line) across {formatNumber(totalTracked)} rulings so you can benchmark this view against prior years.
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Live DB · {formatNumber(totalTracked)} cases
            </span>
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trends} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="year" interval={0} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: '#b45309' }}
                  tickFormatter={(v: number) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    name === 'Upheld %' ? `${Number(value).toFixed(1)}%` : `${Number(value).toLocaleString()} decisions`,
                    String(name),
                  ]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar yAxisId="left" dataKey="total" name="Decisions" fill="#0f1f4f" radius={[5, 5, 0, 0]} maxBarSize={36} opacity={0.88} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="upheldRate"
                  name="Upheld %"
                  stroke="#d97706"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#fff', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* 3. Compact Tabbed Analysis, Supporting Decisions & FAQ (cuts vertical bloat by ~45%) */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 pt-3">
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Insight sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'analysis'}
              onClick={() => setActiveTab('analysis')}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition',
                activeTab === 'analysis' ? 'border-[#0f1f4f] text-[#0f1f4f]' : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Analysis &amp; Findings ({page.sections.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'decisions'}
              onClick={() => setActiveTab('decisions')}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition',
                activeTab === 'decisions' ? 'border-[#0f1f4f] text-[#0f1f4f]' : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              Supporting Decisions ({page.representativeCases.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'faq'}
              onClick={() => setActiveTab('faq')}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition',
                activeTab === 'faq' ? 'border-[#0f1f4f] text-[#0f1f4f]' : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Key Questions ({page.faq.length})
            </button>
          </div>
        </div>

        <div className="p-5 md:p-6">
          {activeTab === 'analysis' && (
            <div className="space-y-6">
              {page.sections.map((section) => (
                <article key={section.key} className="space-y-2.5 border-b border-slate-100 pb-5 last:border-b-0 last:pb-0">
                  <h2 className="text-lg font-semibold tracking-tight text-[#08162f] md:text-xl">{section.title}</h2>
                  <div className="space-y-2.5 text-sm leading-7 text-slate-700">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="mt-3 grid gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700 sm:grid-cols-2">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0f1f4f]" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          )}

          {activeTab === 'decisions' && (
            <div id="representative-decisions" className="grid gap-3 md:grid-cols-2">
              {page.representativeCases.map((item) => {
                const href = item.sourceUrl || item.pdfUrl || null;
                return (
                  <article
                    key={item.caseId}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-[#0f1f4f]/30 hover:bg-white hover:shadow-sm"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-[#0f1f4f]">{item.decisionReference}</span>
                        <span>{item.decisionDate ? formatDate(item.decisionDate) : ''} · {item.outcome}</span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold text-[#08162f]">
                        {item.firmName || 'Unnamed firm'}
                        {item.productGroup ? ` · ${item.productGroup}` : ''}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-600">
                        {item.summary || 'Published Financial Ombudsman determination.'}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          trackPublicEvent('fos_case_inspected', { source: 'insight_detail', decisionReference: item.decisionReference });
                          setSelectedCaseId(item.caseId);
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-[#0f1f4f] hover:underline"
                      >
                        Inspect full ruling <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {href && (
                        <PublicTrackedLink
                          href={href}
                          eventName="public_cta_clicked"
                          eventProps={{ source: 'insight_representative_case', cta: 'source_decision' }}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
                        >
                          Source PDF <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </PublicTrackedLink>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="grid gap-3 md:grid-cols-2">
              {page.faq.map((item) => (
                <article key={item.question} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <h3 className="text-sm font-semibold text-[#08162f]">{item.question}</h3>
                  <p className="mt-1.5 text-xs leading-6 text-slate-600">{item.answer}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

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
