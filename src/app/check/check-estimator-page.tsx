'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowRight, AlertCircle, BookOpen, Loader2, Search, Sparkles } from 'lucide-react';
import { useCheckEstimator } from '@/hooks/use-check-estimator';
import { trackPublicEvent } from '@/lib/analytics/public-events';
import { getWorkspaceEntryHref } from '@/lib/marketing/config';
import { PublicIllustration } from '@/components/illustrations/public-illustration';
import { PublicTrackedLink } from '@/components/analytics/public-tracked-link';
import { CheckExampleChip, CheckExampleChips } from '@/components/check/check-example-chips';
import { CheckExplainerGrid } from '@/components/check/check-explainer-grid';
import { CheckMethodologyPanel } from '@/components/check/check-methodology-panel';
import { CheckResultsSummary } from '@/components/check/check-results-summary';
import { ConfidenceBadge } from '@/components/check/confidence-badge';
import { FirmComparisonBar } from '@/components/check/firm-comparison-bar';
import { OutcomeBreakdown } from '@/components/check/outcome-breakdown';
import { PatternExplorer } from '@/components/check/pattern-explorer';
import { RiskGauge } from '@/components/check/risk-gauge';
import { PublicStatusBanner } from '@/components/public/public-status-banner';
import type { PublicDataStatus } from '@/lib/insights/types';

type CheckEstimatorPageProps = {
  status: PublicDataStatus;
  liveStats: {
    publishedDecisions: string;
    upheldRate: string;
    latestYear: string;
    firms: Array<{ name: string; href: string }>;
    products: Array<{ name: string; href: string }>;
  };
};

const PREFERRED_ROOT_CAUSES = [
  'Delay in claim handling',
  'Fraud Or Scam Concern',
  'Administration Or Processing Error',
  'Service Quality / Customer Service',
  'Incorrect charges / fees',
];

const PREFERRED_FIRMS = ['Barclays', 'Lloyds Bank PLC', 'Bank of Scotland Plc'];

function matchPreferred(options: string[], preferred: string[]): string | undefined {
  return preferred
    .map((candidate) => options.find((option) => option.toLowerCase() === candidate.toLowerCase()))
    .find(Boolean);
}

function buildExampleChips(options: { products: string[]; rootCauses: string[] } | null): CheckExampleChip[] {
  if (!options?.products.length) return [];

  const rootCause = matchPreferred(options.rootCauses, PREFERRED_ROOT_CAUSES);
  const overlayProduct = matchPreferred(options.products, ['Banking and Payments', 'Banking and credit', 'Payment protection insurance (PPI)']) || options.products[0];
  const signalProduct = matchPreferred(options.products, ['Banking and credit', 'Consumer Credit', 'Insurance']) || overlayProduct;
  const secondOverlayProduct = matchPreferred(options.products, ['Payment protection insurance (PPI)', 'Mortgages', 'Insurance']) || overlayProduct;

  const draft: CheckExampleChip[] = [
    {
      label: signalProduct ? `${signalProduct} signal` : 'Banking signal',
      helper: rootCause ? `${rootCause} · public signal only` : 'Public signal only',
      product: signalProduct,
      rootCause,
    },
    {
      label: `${overlayProduct} at Barclays`,
      helper: 'Reliable firm overlay with strong product depth',
      product: overlayProduct,
      firm: PREFERRED_FIRMS[0],
    },
    {
      label: `${secondOverlayProduct} at Lloyds`,
      helper: 'High-volume firm overlay for a deeper read',
      product: secondOverlayProduct,
      firm: PREFERRED_FIRMS[1],
    },
    {
      label: `${overlayProduct} at Bank of Scotland`,
      helper: 'Firm overlay widened to product depth if root cause is thin',
      product: overlayProduct,
      firm: PREFERRED_FIRMS[2],
    },
  ];

  return draft.filter((chip, index, array) => {
    const fingerprint = `${chip.product}__${chip.rootCause || ''}__${chip.firm || ''}`;
    return array.findIndex((candidate) => `${candidate.product}__${candidate.rootCause || ''}__${candidate.firm || ''}` === fingerprint) === index;
  });
}

export function CheckEstimatorPage({ status, liveStats }: CheckEstimatorPageProps) {
  const { estimate, loading, error, options, optionsLoading, fetchEstimate, clearEstimate } = useCheckEstimator();
  const workspaceHref = getWorkspaceEntryHref();

  const [product, setProduct] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [firm, setFirm] = useState('');
  const [firmSuggestions, setFirmSuggestions] = useState<Array<{ firm: string; totalCases: number }>>([]);
  const [firmSearchLoading, setFirmSearchLoading] = useState(false);
  const [firmDropdownOpen, setFirmDropdownOpen] = useState(false);
  const firmBoxRef = useRef<HTMLDivElement | null>(null);
  const [needsRerun, setNeedsRerun] = useState(false);

  useEffect(() => {
    const query = firm.trim();
    if (!firmDropdownOpen) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setFirmSearchLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.set('q', query);
        params.set('limit', '10');
        const res = await fetch(`/api/fos/firms?${params.toString()}`, { signal: controller.signal });
        const payload = await res.json().catch(() => ({}));
        if (!controller.signal.aborted) {
          setFirmSuggestions(Array.isArray(payload.results) ? payload.results : []);
        }
      } catch {
        if (!controller.signal.aborted) setFirmSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setFirmSearchLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [firm, firmDropdownOpen]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (firmBoxRef.current && !firmBoxRef.current.contains(e.target as Node)) {
        setFirmDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const exampleChips = useMemo(() => buildExampleChips(options), [options]);
  const activeExampleLabel = useMemo(
    () =>
      exampleChips.find(
        (chip) => chip.product === product && (chip.rootCause || '') === rootCause && (chip.firm || '') === firm
      )?.label || null,
    [exampleChips, firm, product, rootCause]
  );

  function changeSelection(update: (value: string) => void, value: string) {
    update(value);
    if (estimate || loading || error) setNeedsRerun(true);
    clearEstimate();
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!product) return;
    setNeedsRerun(false);
    trackPublicEvent('check_estimate_submitted', {
      product,
      rootCause: rootCause || 'any',
      hasRootCause: Boolean(rootCause),
      hasFirm: Boolean(firm),
      firm: firm || 'none',
      source: 'manual',
    });
    setFirmDropdownOpen(false);
    void fetchEstimate(product, rootCause || undefined, firm.trim() || undefined);
  }

  function handleExampleSelect(chip: CheckExampleChip) {
    setProduct(chip.product);
    setRootCause(chip.rootCause || '');
    setFirm(chip.firm || '');
    setFirmDropdownOpen(false);
    setNeedsRerun(false);
    trackPublicEvent('check_example_selected', {
      label: chip.label,
      product: chip.product,
      rootCause: chip.rootCause || 'any',
      firm: chip.firm || 'none',
    });
    void fetchEstimate(chip.product, chip.rootCause, chip.firm);
  }

  const brief = estimate?.brief;
  const firmOverlay = estimate?.firmOverlay;
  const risk = brief?.riskAssessment;
  const resultProduct = brief?.query.product;
  const resultRootCause = brief?.query.rootCause;
  const requestedRootCause = estimate?.requestedRootCause;
  const requestedFirm = estimate?.requestedFirm;
  const broadenedFirm = Boolean(requestedRootCause && firmOverlay?.sourceScope === 'product_only');
  const fullAdvisorHref = resultProduct
    ? `/advisor?product=${encodeURIComponent(resultProduct)}${resultRootCause ? `&rootCause=${encodeURIComponent(resultRootCause)}` : ''}`
    : '/advisor';
  const firmProfile = liveStats.firms.find(({ name }) => name.toLowerCase() === firmOverlay?.firmName.toLowerCase());
  const productProfile = liveStats.products.find(({ name }) => name.toLowerCase() === resultProduct?.toLowerCase());

  return (
    <div className="pb-20">
      <section className="relative overflow-hidden border-b border-slate-200 bg-[linear-gradient(180deg,#fcfbf7_0%,#f4f8ff_54%,#eef4ff_100%)]">
        <div className="absolute inset-x-0 top-0 h-48 bg-[radial-gradient(circle_at_top_left,rgba(37,99,235,0.12),transparent_30%),radial-gradient(circle_at_top_right,rgba(245,158,11,0.14),transparent_24%)]" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-4 py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,0.75fr)] md:px-8 md:py-8">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-800">Public estimator</p>
            <h1 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight text-slate-950 md:text-5xl">
              Complaint Outcome Estimator
            </h1>
            <p className="mt-3 max-w-xl text-base leading-6 text-slate-700">
              See how comparable published ombudsman decisions resolved. Choose a product and optionally narrow by root cause or firm.
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:flex sm:flex-wrap sm:gap-4">
              {[
                ['Published decisions', liveStats.publishedDecisions],
                ['Corpus upheld rate', liveStats.upheldRate],
                ['Latest decision year', liveStats.latestYear],
              ].map(([label, value]) => (
                <div key={label} className="border-l-2 border-violet-300 pl-2.5">
                  <dt className="text-xs text-slate-700">{label}</dt>
                  <dd className="mt-0.5 font-semibold tabular-nums text-slate-950">{value}</dd>
                </div>
              ))}
            </dl>
            <a href="#estimate" className="mt-4 inline-flex rounded-xl bg-violet-800 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-900">Start an estimate</a>
          </div>

          <div aria-hidden="true" className="relative mx-auto hidden aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-2xl md:block">
            <Image
              src="/images/illustrations/estimator-journey.webp"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 420px, (min-width: 768px) 42vw, 1px"
              className="object-contain"
            />
            <div className="absolute left-[16.7%] top-[63.2%] flex h-[14%] w-[29.4%] flex-col items-center justify-center rounded-[18%] border border-[#16245b] bg-[#f7f6ff]">
              <span className="text-[8px] font-semibold uppercase leading-tight tracking-wide text-violet-800">Corpus upheld</span>
              <span className="text-base font-semibold leading-tight tabular-nums text-[#13214d]">{liveStats.upheldRate}</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 pt-6 md:px-8">
        <PublicStatusBanner status={status} className="mb-6" />
        <section className="relative z-10 grid items-start gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div id="estimate" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Sparkles className="h-4 w-4 text-amber-500" />
              Guided estimate
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950 md:text-3xl">
              Start with the complaint context that matters.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
              Product is required. Root cause and firm are optional, but they sharpen the signal when published decisions exist.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 rounded-2xl border border-slate-200 bg-[linear-gradient(180deg,#fffefb_0%,#f8fbff_100%)] p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label htmlFor="check-product" className="block text-sm font-medium text-slate-700">
                    Product / sector <span className="text-rose-500">*</span>
                  </label>
                  <select
                    id="check-product"
                    value={product}
                    onChange={(event) => changeSelection(setProduct, event.target.value)}
                    disabled={optionsLoading}
                    required
                    className="mt-2 block w-full rounded-[1rem] border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
                  >
                    <option value="">{optionsLoading ? 'Loading products...' : 'Select a product'}</option>
                    {options?.products.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs leading-5 text-slate-500">This anchors the estimate in the right slice of the published FOS corpus.</p>
                </div>

                <div>
                  <label htmlFor="check-root-cause" className="block text-sm font-medium text-slate-700">
                    Root cause <span className="text-slate-400">(optional)</span>
                  </label>
                  <select
                    id="check-root-cause"
                    value={rootCause}
                    onChange={(event) => changeSelection(setRootCause, event.target.value)}
                    disabled={optionsLoading}
                    className="mt-2 block w-full rounded-[1rem] border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-50"
                  >
                    <option value="">Any root cause</option>
                    {options?.rootCauses.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs leading-5 text-slate-500">Use this when you want a narrower complaint-theme or operational pattern.</p>
                </div>

                <div ref={firmBoxRef} className="relative">
                  <label htmlFor="check-firm" className="block text-sm font-medium text-slate-700">
                    Firm name <span className="text-slate-400">(optional · live database match)</span>
                  </label>
                  <div className="relative mt-2">
                    <input
                      id="check-firm"
                      type="text"
                      value={firm}
                      autoComplete="off"
                      role="combobox"
                      aria-expanded={firmDropdownOpen}
                      aria-autocomplete="list"
                      aria-controls="check-firm-suggestions"
                      onFocus={() => setFirmDropdownOpen(true)}
                      onChange={(event) => {
                        changeSelection(setFirm, event.target.value);
                        setFirmDropdownOpen(true);
                      }}
                      placeholder="Start typing a firm (e.g. Barclays, Lloyds)..."
                      maxLength={200}
                      className="block w-full rounded-[1rem] border border-slate-300 bg-white px-4 py-3 pr-9 text-sm text-slate-900 shadow-sm transition placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                    {firmSearchLoading && (
                      <Loader2 className="pointer-events-none absolute right-3 top-3.5 h-4 w-4 animate-spin text-slate-400" aria-hidden="true" />
                    )}
                    {firmDropdownOpen && (firmSuggestions.length > 0 || (firm.trim().length > 0 && !firmSearchLoading)) && (
                      <ul
                        id="check-firm-suggestions"
                        role="listbox"
                        className="absolute left-0 right-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-xl"
                      >
                        {firmSuggestions.length === 0 ? (
                          <li className="px-3.5 py-2 text-xs text-slate-500">No matching firms in database for &ldquo;{firm.trim()}&rdquo;</li>
                        ) : (
                          firmSuggestions.map((item) => (
                            <li key={item.firm} role="option" aria-selected={firm === item.firm}>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  if (item.firm !== firm) changeSelection(setFirm, item.firm);
                                  setFirmDropdownOpen(false);
                                }}
                                className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs transition hover:bg-slate-50"
                              >
                                <span className="truncate font-medium text-slate-900">{item.firm}</span>
                                <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600">
                                  {item.totalCases.toLocaleString()} cases
                                </span>
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">Type to match exact firm names from the published FOS database.</p>
                </div>
              </div>

              <CheckExampleChips chips={exampleChips} activeLabel={activeExampleLabel} onSelect={handleExampleSelect} />

              {needsRerun && <p role="status" className="mt-4 text-sm text-slate-700">Selections changed. Run the estimate again to see results for this context.</p>}
              <button
                type="submit"
                disabled={!product || loading}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#102a4e] px-5 py-3 text-sm font-semibold text-white shadow-[0_18px_40px_rgba(16,42,78,0.22)] transition hover:bg-[#0d2240] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analysing published decisions...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    {needsRerun ? 'Run estimate again' : 'Estimate likely uphold exposure'}
                  </>
                )}
              </button>
            </form>
          </div>

          <CheckExplainerGrid />
        </section>
      </div>

      {error ? (
        <div className="mx-auto mt-8 w-full max-w-7xl px-4 md:px-8">
          <div className="flex items-start gap-3 rounded-[1.6rem] border border-amber-200 bg-amber-50 p-5 shadow-sm">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">Estimate unavailable</p>
              <p className="mt-1 text-sm leading-6 text-amber-800">{error}</p>
            </div>
          </div>
        </div>
      ) : null}

      {loading && !brief ? (
        <div className="mx-auto mt-8 w-full max-w-7xl px-4 md:px-8">
          <div className="grid gap-4 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="animate-pulse rounded-[1.8rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="h-3 w-24 rounded-full bg-slate-200" />
                <div className="mt-4 h-10 w-36 rounded-full bg-slate-200" />
                <div className="mt-6 h-24 rounded-[1.2rem] bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {brief && risk ? (
        <div className="mx-auto mt-10 flex w-full max-w-7xl flex-col gap-8 px-4 md:px-8">
          <div className="rounded-2xl border border-violet-200 bg-white px-5 py-4 text-sm text-slate-800">
            <h2 className="font-semibold">Estimate for {resultProduct}{resultRootCause ? ` · ${resultRootCause}` : ''}</h2>
            <p className="mt-1">{firmOverlay ? `All-firm estimate with a separate ${firmOverlay.firmName} comparison.` : 'Estimate across firms.'}</p>
            {requestedRootCause && !resultRootCause && (
              <p className="mt-1">A separate brief is unavailable for {requestedRootCause}. The estimate uses the full product.</p>
            )}
          </div>
          <CheckResultsSummary
            upheldRate={risk.upheldRate}
            upholdRiskLevel={risk.upholdRiskLevel}
            sampleSize={risk.sampleSize}
            overallUpheldRate={risk.overallUpheldRate}
            firmName={firmOverlay?.firmName}
            firmRate={firmOverlay?.upheldRate ?? null}
            overlayScope={firmOverlay?.sourceScope}
            broadenedFirm={broadenedFirm}
          />

          <CheckMethodologyPanel
            rawRate={risk.upheldRate}
            sampleSize={risk.sampleSize}
            overallUpheldRate={risk.overallUpheldRate}
            yearTrend={risk.yearTrend}
            dataThrough={brief.dataThrough}
          />

          <section className="grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="grid content-start gap-6">
              <RiskGauge upheldRate={risk.upheldRate} upholdRiskLevel={risk.upholdRiskLevel} />
              {brief.outcomeDistribution && brief.outcomeDistribution.length > 0 ? (
                <div className="rounded-[1.9rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <OutcomeBreakdown distribution={brief.outcomeDistribution} totalCases={risk.totalCases} />
                </div>
              ) : null}
            </div>
            <div className="grid content-start gap-6">
              <ConfidenceBadge sampleSize={risk.sampleSize} />
              <section className="rounded-[1.9rem] border border-[#102a4e] bg-[#102a4e] p-6 text-white shadow-[0_24px_70px_rgba(16,42,78,0.22)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">How to read this</p>
                <h3 className="mt-3 text-xl font-semibold tracking-tight">Use the estimate as fast complaint context, not as the final decision.</h3>
                <ul className="mt-5 grid gap-3 text-sm leading-6 text-white/75">
                  <li className="rounded-[1.2rem] border border-white/10 bg-white/8 px-4 py-3">The upheld rate shows how similar published complaints resolved in the current corpus.</li>
                  <li className="rounded-[1.2rem] border border-white/10 bg-white/8 px-4 py-3">Sample size tells you how much decision history is behind the signal.</li>
                  <li className="rounded-[1.2rem] border border-white/10 bg-white/8 px-4 py-3">Firm overlay only appears when the published corpus has at least 10 matching decisions, and it widens back to the product view if the root-cause slice is too thin.</li>
                </ul>
              </section>
              {firmOverlay ? (
                <div className="rounded-[1.9rem] border border-slate-200 bg-white p-6 shadow-sm">
                  <FirmComparisonBar
                    firmName={firmOverlay.firmName}
                    firmRate={firmOverlay.upheldRate}
                    productRate={risk.upheldRate}
                    overallRate={risk.overallUpheldRate}
                    sourceScope={firmOverlay.sourceScope}
                    benchmarkRootCause={resultRootCause}
                  />
                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    {broadenedFirm
                      ? `Widened to the selected product because the firm + root-cause slice was too thin. Based on ${firmOverlay.totalCases.toLocaleString()} published decision${firmOverlay.totalCases !== 1 ? 's' : ''} for this firm in the wider product context.`
                      : `Based on ${firmOverlay.totalCases.toLocaleString()} published decision${firmOverlay.totalCases !== 1 ? 's' : ''} for this firm in the selected ${firmOverlay.sourceScope === 'product_root_cause' ? 'product and root-cause' : 'product'} context.`}
                  </p>
                </div>
              ) : requestedFirm ? (
                <div className="rounded-[1.9rem] border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600 shadow-sm">
                  No published firm overlay was found for “{requestedFirm}” in this product slice. The wider product estimate is still shown above.
                </div>
              ) : null}
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            {brief.keyPrecedents.length > 0 ? (
              <div className="rounded-[1.9rem] border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-slate-500" />
                  <p className="text-sm font-semibold text-slate-900">Top precedents cited</p>
                </div>
                <div className="grid gap-3">
                  {brief.keyPrecedents.slice(0, 5).map((precedent) => (
                    <div key={precedent.label} className="rounded-[1.2rem] border border-slate-200 bg-[#fbfcfe] px-4 py-3">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium text-slate-900">{precedent.label}</span>
                        <span className="font-semibold text-slate-950">{precedent.count.toLocaleString()}</span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500">{precedent.percentOfCases.toFixed(1)}% of comparable published decisions.</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="rounded-[1.9rem] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">Public analysis links</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-slate-950">Published analysis related to this estimate</h3>
              <div className="mt-5 grid gap-3">
                {[
                  { href: productProfile?.href || '/insights/products', title: productProfile ? `${resultProduct} product analysis` : 'Browse the product archive', scope: productProfile ? 'All firms and root causes for this product' : 'Search all published product analyses' },
                  ...(requestedFirm ? [{
                    href: firmProfile?.href || '/insights/firms',
                    title: firmProfile ? `${firmOverlay?.firmName} firm analysis` : 'Browse the firm archive',
                    scope: firmProfile ? 'All products and root causes for this firm' : 'Search all published firm analyses',
                  }] : []),
                ].map(({ href, title, scope }) => (
                  <PublicTrackedLink
                    key={href}
                    href={href}
                    eventName="public_link_clicked"
                    eventProps={{ source: 'check_evidence_links', destinationType: 'insight' }}
                    className="rounded-[1.2rem] border border-slate-200 bg-[linear-gradient(180deg,#fff9ef_0%,#ffffff_100%)] px-4 py-3 transition hover:border-amber-300"
                  >
                    <p className="font-semibold text-slate-950">{title}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">{scope}</p>
                  </PublicTrackedLink>
                ))}
              </div>
            </div>
          </section>

          {(brief.whatWins.length > 0 || brief.aiWhatWins || brief.whatLoses.length > 0 || brief.aiWhatLoses) ? (
            <PatternExplorer
              wins={brief.whatWins}
              loses={brief.whatLoses}
              winsSynthesis={brief.aiWhatWins}
              losesSynthesis={brief.aiWhatLoses}
            />
          ) : null}

          <section className="overflow-hidden rounded-[2rem] border border-[#102a4e] bg-[#08162f] text-white shadow-[0_32px_90px_rgba(0,0,0,0.22)]">
            <div className="grid gap-6 p-6 md:grid-cols-[1fr_0.9fr] md:p-8">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55">Next step</p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight">Move from a fast public estimate into the full complaint intelligence layer.</h2>
                <p className="mt-4 max-w-2xl text-sm leading-7 text-white/72">
                  Open the Advisor brief for this estimate’s evidence across firms, or move into the workspace to handle a complaint.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <PublicTrackedLink
                    href={fullAdvisorHref}
                    eventName="public_cta_clicked"
                    eventProps={{ source: 'check_next_step', cta: 'advisor_brief' }}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                  >
                    Get the full Advisor Brief across firms
                    <ArrowRight className="h-4 w-4" />
                  </PublicTrackedLink>
                  <PublicTrackedLink
                    href={workspaceHref}
                    eventName="public_cta_clicked"
                    eventProps={{ source: 'check_next_step', cta: 'workspace' }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/8 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
                  >
                    Open workspace
                  </PublicTrackedLink>
                </div>
              </div>
              <PublicIllustration variant="workflow" className="border-white/10 bg-[linear-gradient(180deg,#fffef9_0%,#eef5ff_100%)] shadow-none" />
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
