'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Calculator,
  Check,
  Code2,
  Loader2,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { trackPublicEvent } from '@/lib/analytics/public-events';

type BillingCycle = 'monthly' | 'annual';
type RoiMode = 'firm' | 'cmc';

const TIERS = [
  {
    key: 'free',
    name: 'Public Free',
    tagline: 'Open UK Ombudsman research & Journal briefings.',
    monthlyPrice: 0,
    annualMonthly: 0,
    badge: null,
    ctaLabel: 'Explore public data',
    ctaHref: '/insights',
    highlight: false,
    features: [
      '396,782 published FOS decisions indexed',
      'Instant homepage firm & theme lookup',
      'All 20 RegComplaints Journal briefings',
      'Public Outcome Estimator & CMC hub',
    ],
  },
  {
    key: 'pro',
    name: 'Intelligence Pro',
    tagline: 'For compliance officers, heads of complaints & advisers.',
    monthlyPrice: 149,
    annualMonthly: 124,
    badge: 'Fastest start',
    ctaLabel: 'Create Pro workspace',
    ctaHref: '/register?plan=pro',
    highlight: false,
    features: [
      'Unlimited Outcome Estimator & Advisor briefs',
      'Firm & theme watchlists with weekly FOS digests',
      '4-firm side-by-side peer benchmarking',
      'Full precedent inspection & up to 3 seats',
    ],
  },
  {
    key: 'operations',
    name: 'Complaints Operations',
    tagline: 'Isolated multi-tenant workspace for FCA-regulated firms.',
    monthlyPrice: 499,
    annualMonthly: 416,
    badge: 'Most popular',
    ctaLabel: 'Launch isolated workspace',
    ctaHref: '/register?plan=operations',
    highlight: true,
    features: [
      'Dedicated tenant-isolated /complaints workspace (10 seats)',
      'DISP 4-week & 8-week SLA tracker + bulk CSV/XLSX import',
      'FOS-informed Final Response drafting & four-eyes sign-off',
      '1-click branded PDF & PowerPoint (.pptx) Board Packs',
    ],
  },
  {
    key: 'enterprise',
    name: 'CMC Batch & Data API',
    tagline: 'For high-volume CMCs, law firms, insurers & consultancies.',
    monthlyPrice: 1250,
    annualMonthly: 1040,
    badge: 'API & Multi-Entity',
    ctaLabel: 'Request API / Enterprise',
    ctaHref: null,
    highlight: false,
    features: [
      'Registered JSON Data API with per-key quotas & provenance',
      'Bulk claim pre-screening for £260 / £80 FOS fee control',
      'Multi-entity white-label Board Packs for consultancies',
      'Dedicated onboarding, SLA & custom role provisioning',
    ],
  },
] as const;

export default function PricingPage() {
  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [roiMode, setRoiMode] = useState<RoiMode>('firm');
  const [monthlyCases, setMonthlyCases] = useState(12);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (modalOpen && !dialog.open) dialog.showModal();
    else if (!modalOpen && dialog.open) dialog.close();
  }, [modalOpen]);

  const unitFee = roiMode === 'firm' ? 680 : 260;
  const preventablePerMonth = Math.max(1, Math.round(monthlyCases * 0.25));
  const annualFeeSavings = preventablePerMonth * unitFee * 12;
  const recommendedAnnualCost = roiMode === 'firm' ? 4990 : 1490;
  const netAnnualValue = annualFeeSavings - recommendedAnnualCost;

  async function handleInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const form = new FormData(event.currentTarget);
    try {
      const res = await fetch('/api/commercial/inquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: String(form.get('inquiryType') || 'enterprise'),
          organizationName: String(form.get('organizationName') || ''),
          contactName: String(form.get('contactName') || ''),
          contactEmail: String(form.get('contactEmail') || ''),
          monthlyVolume: String(form.get('monthlyVolume') || ''),
          planInterest: 'CMC Batch & Data API',
          notes: String(form.get('notes') || ''),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not submit inquiry.');
      setSubmitted(true);
      trackPublicEvent('commercial_inquiry_submitted', { plan: 'enterprise' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf9f6] text-slate-900">
      <MarketingHeader />

      <main className="mx-auto max-w-7xl px-4 py-10 md:px-6 lg:py-12 xl:px-8">
        {/* Compact Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#102a4e]">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
            UK Financial Services &amp; CMC Pricing
          </p>
          <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
            Stop paying avoidable £680 &amp; £260 Ombudsman fees.
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Start with live public FOS intelligence for free, or launch an isolated multi-tenant workspace for your firm in 30 seconds.
          </p>

          {/* Billing Toggle */}
          <div className="mt-6 inline-flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${cycle === 'monthly' ? 'bg-[#102a4e] text-white' : 'text-slate-600 hover:text-slate-950'}`}
            >
              Monthly billing
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${cycle === 'annual' ? 'bg-[#102a4e] text-white' : 'text-slate-600 hover:text-slate-950'}`}
            >
              Annual billing <span className="ml-1 text-amber-400">(2 months free)</span>
            </button>
          </div>
        </section>

        {/* 4-Tier Grid */}
        <section className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {TIERS.map((tier) => {
            const displayPrice = cycle === 'annual' ? tier.annualMonthly : tier.monthlyPrice;
            return (
              <div
                key={tier.key}
                className={`flex flex-col justify-between rounded-2xl border p-6 shadow-sm transition ${
                  tier.highlight
                    ? 'border-[#102a4e] bg-[#0e2038] text-white shadow-lg'
                    : 'border-slate-200 bg-white text-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-serif text-xl font-semibold">{tier.name}</h2>
                    {tier.badge && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                          tier.highlight ? 'bg-amber-400/20 text-amber-300' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  <p className={`mt-1.5 text-xs leading-5 ${tier.highlight ? 'text-slate-300' : 'text-slate-600'}`}>
                    {tier.tagline}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span className="text-3xl font-bold tracking-tight">
                      {displayPrice === 0 ? '£0' : `£${displayPrice.toLocaleString('en-GB')}`}
                    </span>
                    <span className={`text-xs ${tier.highlight ? 'text-slate-300' : 'text-slate-500'}`}>
                      {displayPrice === 0 ? 'forever' : '/ month'}
                    </span>
                  </div>
                  {displayPrice > 0 && cycle === 'annual' && (
                    <p className={`mt-1 text-[11px] ${tier.highlight ? 'text-amber-300/90' : 'text-emerald-700'}`}>
                      Billed annually (£{(tier.monthlyPrice * 10).toLocaleString('en-GB')}/yr)
                    </p>
                  )}

                  <ul className="mt-5 space-y-2.5 text-xs leading-5">
                    {tier.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${tier.highlight ? 'text-amber-400' : 'text-teal-600'}`} />
                        <span className={tier.highlight ? 'text-slate-200' : 'text-slate-700'}>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6">
                  {tier.ctaHref ? (
                    <Link
                      href={tier.ctaHref}
                      onClick={() => trackPublicEvent('pricing_cta_clicked', { tier: tier.key, cycle })}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                        tier.highlight
                          ? 'bg-amber-400 text-[#0e2038] hover:bg-amber-300'
                          : 'bg-[#102a4e] text-white hover:bg-[#173960]'
                      }`}
                    >
                      {tier.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setError(null);
                        setModalOpen(true);
                        trackPublicEvent('pricing_cta_clicked', { tier: tier.key, cycle });
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#102a4e] bg-white px-4 py-2.5 text-xs font-semibold text-[#102a4e] transition hover:bg-slate-50"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      {tier.ctaLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Compact Interactive ROI Calculator */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
                <Calculator className="h-3.5 w-3.5" />
                Live FOS Fee Payback Estimator
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-slate-950">
                See how fast RegComplaints pays for itself
              </h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRoiMode('firm')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    roiMode === 'firm' ? 'bg-[#102a4e] text-white' : 'border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  FCA-Regulated Firm (£680 FOS fee)
                </button>
                <button
                  type="button"
                  onClick={() => setRoiMode('cmc')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    roiMode === 'cmc' ? 'bg-[#102a4e] text-white' : 'border border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  CMC / Law Firm (£260 non-upheld fee)
                </button>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>
                    {roiMode === 'firm' ? 'Monthly FOS escalations' : 'Monthly FOS claim submissions'}
                  </span>
                  <span className="font-semibold text-[#102a4e]">{monthlyCases} cases / month</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={100}
                  value={monthlyCases}
                  onChange={(e) => setMonthlyCases(Number(e.target.value))}
                  aria-label="Monthly FOS cases"
                  className="mt-2 w-full accent-[#102a4e]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="rounded-lg bg-white p-3">
                <p className="text-[11px] font-medium text-slate-500">Est. avoided fees / yr (25%)</p>
                <p className="mt-1 text-2xl font-bold text-[#102a4e]">
                  £{annualFeeSavings.toLocaleString('en-GB')}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {preventablePerMonth} cases/mo × £{unitFee}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3">
                <p className="text-[11px] font-medium text-slate-500">Net annual ROI</p>
                <p className={`mt-1 text-2xl font-bold ${netAnnualValue >= 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {netAnnualValue >= 0 ? `+£${netAnnualValue.toLocaleString('en-GB')}` : `£${netAnnualValue.toLocaleString('en-GB')}`}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  After £{recommendedAnnualCost.toLocaleString('en-GB')}/yr plan
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Enterprise / API Inquiry Modal */}
      <dialog
        ref={dialogRef}
        onClose={() => setModalOpen(false)}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-slate-950">Request CMC Batch or Data API Access</h3>
            <p className="text-xs text-slate-500">Direct scoping with the MEMA Consultants regulatory engineering desk.</p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {submitted ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="font-semibold">Request received.</p>
              <p className="mt-1 text-xs text-emerald-800">
                Our team will send API documentation, sandbox credentials, and bespoke pricing to your work email within one UK business day.
              </p>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={handleInquiry}>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Organisation name
                  <input name="organizationName" required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="e.g. Acme Insurance UK Ltd" />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Your name
                  <input name="contactName" required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Full name" />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-medium text-slate-700">
                  Work email
                  <input name="contactEmail" type="email" required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="you@firm.co.uk" />
                </label>
                <label className="block text-xs font-medium text-slate-700">
                  Primary use case
                  <select name="inquiryType" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <option value="api_access">Registered Data API</option>
                    <option value="cmc_batch">CMC Bulk Claim Pre-Screening</option>
                    <option value="enterprise">Multi-Entity / Consultancy Pack</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs font-medium text-slate-700">
                Estimated monthly complaints or API queries
                <input name="monthlyVolume" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="e.g. 200 complaints/month" />
              </label>
              <label className="block text-xs font-medium text-slate-700">
                Notes (optional)
                <textarea name="notes" rows={3} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="Tell us about your FCA permissions, entities, or integration goals." />
              </label>
              {error && <p className="text-xs font-medium text-rose-700">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#102a4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173960] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit access request
              </button>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}
