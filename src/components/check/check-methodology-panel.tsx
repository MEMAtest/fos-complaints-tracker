'use client';

import { useEffect, useState } from 'react';
import { BarChart3, ExternalLink, Info, Scale, ShieldCheck, TrendingDown, TrendingUp } from 'lucide-react';
import { buildEstimatorStatisticalContext } from '@/lib/fos/estimator-stats';
import type { RegulatorBenchmarkRow } from '@/lib/fos/regulator-benchmarks';
import { cn } from '@/lib/utils';

interface CheckMethodologyPanelProps {
  rawRate: number;
  sampleSize: number;
  overallUpheldRate: number;
  yearTrend?: Array<{ year: number; upheldRate: number; total: number }>;
  dataThrough?: string | null;
}

export function CheckMethodologyPanel({
  rawRate,
  sampleSize,
  overallUpheldRate,
  yearTrend,
  dataThrough,
}: CheckMethodologyPanelProps) {
  const [benchmarks, setBenchmarks] = useState<RegulatorBenchmarkRow[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/fos/benchmarks')
      .then((r) => r.json())
      .then((json) => {
        if (active && Array.isArray(json.benchmarks)) {
          setBenchmarks(json.benchmarks);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const stats = buildEstimatorStatisticalContext({
    rawRate,
    sampleSize,
    overallUpheldRate,
    yearTrend,
  });

  const latestFca = benchmarks.find((b) => b.sourceBody === 'FCA');
  const latestFos = benchmarks.find((b) => b.sourceBody === 'FOS');

  return (
    <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
      {/* Statistical Rigour & Methodology */}
      <div className="rounded-[1.9rem] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
            Statistical Confidence &amp; Methodology
          </p>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]',
              stats.confidenceTier === 'high'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : stats.confidenceTier === 'moderate'
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-rose-50 text-rose-800 border border-rose-200'
            )}
          >
            {stats.confidenceLabel}
          </span>
        </div>

        <h3 className="mt-2 font-serif text-xl font-semibold text-slate-950">
          What this estimate is based on
        </h3>
        <p className="mt-1.5 text-xs leading-5 text-slate-600">
          Historical published Financial Ombudsman Service base rate (not an individual legal prediction). Slices with fewer than 15 decisions are automatically broadened to the parent product so single-case artefacts never produce misleading 100% or 0% scores.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">95% Wilson CI</p>
            <p className="mt-1 text-base font-bold text-[#08162f]">
              {stats.wilson.lower.toFixed(1)}% – {stats.wilson.upper.toFixed(1)}%
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">±{stats.wilson.margin.toFixed(1)} pp margin</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Smoothed Base Rate</p>
            <p className="mt-1 text-base font-bold text-[#08162f]">{stats.smoothedRate.toFixed(1)}%</p>
            <p className="mt-0.5 text-[11px] text-slate-500">Raw published: {stats.rawRate.toFixed(1)}%</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">Recent (2024–2026)</p>
            {stats.recentRate !== null ? (
              <>
                <p className="mt-1 inline-flex items-center gap-1 text-base font-bold text-[#08162f]">
                  {stats.recentRate.toFixed(1)}%
                  {stats.recencyDelta !== null && Math.abs(stats.recencyDelta) >= 1 ? (
                    stats.recencyDelta > 0 ? (
                      <TrendingUp className="h-3.5 w-3.5 text-amber-600" />
                    ) : (
                      <TrendingDown className="h-3.5 w-3.5 text-emerald-600" />
                    )
                  ) : null}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {stats.recentCases.toLocaleString()} recent rulings
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-sm font-semibold text-slate-700">All-time view</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Insufficient 2024–26 slice</p>
              </>
            )}
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          Corpus coverage through {dataThrough ? dataThrough.slice(0, 10) : 'latest publication'}. Published FOS rulings represent escalated formal Ombudsman decisions only.
        </p>
      </div>

      {/* Live Official FCA & FOS Aggregate Industry Funnel */}
      <div className="rounded-[1.9rem] border border-[#102a4e] bg-[#08162f] p-6 text-white shadow-sm">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e2b12f]">
          <Scale className="h-3.5 w-3.5" />
          Official UK Regulator Context (FCA &amp; FOS)
        </p>
        <h3 className="mt-2 font-serif text-xl font-semibold text-white">
          How published FOS rulings fit the full UK funnel
        </h3>
        <p className="mt-1.5 text-xs leading-5 text-white/70">
          Comparing firm-level FCA DISP returns against total FOS referrals (informal investigator + formal Ombudsman decisions).
        </p>

        <div className="mt-4 space-y-3">
          {latestFca ? (
            <div className="rounded-xl border border-white/15 bg-white/8 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f5daa3]">
                  <BarChart3 className="h-3.5 w-3.5" />
                  FCA Firm-Level Data · {latestFca.periodCode}
                </span>
                <a
                  href={latestFca.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                >
                  FCA source <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <p className="text-white/60">Received</p>
                  <p className="font-bold text-white">{(latestFca.complaintsReceived / 1_000_000).toFixed(2)}M</p>
                </div>
                <div>
                  <p className="text-white/60">Upheld by firms</p>
                  <p className="font-bold text-[#f5daa3]">{latestFca.upheldRatePct.toFixed(1)}%</p>
                </div>
                <div>
                  <p className="text-white/60">Redress paid</p>
                  <p className="font-bold text-white">£{latestFca.redressPaidGbpMillions?.toFixed(0)}M</p>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-white/65">{latestFca.notes}</p>
            </div>
          ) : null}

          {latestFos ? (
            <div className="rounded-xl border border-white/15 bg-white/8 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-300">
                  <Scale className="h-3.5 w-3.5" />
                  FOS Annual Aggregate · {latestFos.periodCode}
                </span>
                <a
                  href={latestFos.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
                >
                  FOS source <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-white/60">New FOS complaints</p>
                  <p className="font-bold text-white">{latestFos.complaintsReceived.toLocaleString('en-GB')}</p>
                </div>
                <div>
                  <p className="text-white/60">Overall FOS uphold rate</p>
                  <p className="font-bold text-[#f5daa3]">{latestFos.upheldRatePct.toFixed(1)}%</p>
                </div>
              </div>
              <p className="mt-1.5 text-[11px] text-white/65">{latestFos.notes}</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
