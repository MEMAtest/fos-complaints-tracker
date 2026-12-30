export type SampleConfidenceTier = 'high' | 'moderate' | 'low';

export interface WilsonInterval {
  lower: number;
  upper: number;
  margin: number;
}

export interface EstimatorStatisticalContext {
  rawRate: number;
  smoothedRate: number;
  wilson: WilsonInterval;
  confidenceTier: SampleConfidenceTier;
  confidenceLabel: string;
  recentRate: number | null;
  recentCases: number;
  recencyDelta: number | null;
}

const Z_95 = 1.96;

/**
 * Exact 95% Wilson score confidence interval for a binomial proportion.
 * Prevents misleading 0% or 100% certainty on small samples.
 */
export function computeWilsonInterval(ratePct: number, sampleSize: number): WilsonInterval {
  if (!Number.isFinite(sampleSize) || sampleSize <= 0) {
    return { lower: 0, upper: 100, margin: 50 };
  }
  const p = Math.max(0, Math.min(1, ratePct / 100));
  const n = sampleSize;
  const z2 = Z_95 * Z_95;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (Z_95 * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
  const lower = Math.max(0, Math.min(100, Number(((centre - half) * 100).toFixed(1))));
  const upper = Math.max(0, Math.min(100, Number(((centre + half) * 100).toFixed(1))));
  return {
    lower,
    upper,
    margin: Number(((upper - lower) / 2).toFixed(1)),
  };
}

/**
 * Empirical-Bayes smoothed rate shrinking thin slices gently toward the corpus prior.
 * For large n (>= 500), smoothedRate tracks rawRate within ~0.1–0.3 percentage points.
 */
export function computeSmoothedUpheldRate(
  rawRatePct: number,
  sampleSize: number,
  priorRatePct: number,
  priorWeight = 15
): number {
  if (!Number.isFinite(sampleSize) || sampleSize <= 0) {
    return Number(priorRatePct.toFixed(1));
  }
  const rawUpheld = (Math.max(0, Math.min(100, rawRatePct)) / 100) * sampleSize;
  const priorProb = Math.max(0, Math.min(1, priorRatePct / 100));
  const smoothed = ((rawUpheld + priorWeight * priorProb) / (sampleSize + priorWeight)) * 100;
  return Number(Math.max(0.5, Math.min(99.5, smoothed)).toFixed(1));
}

export function classifySampleConfidence(sampleSize: number): {
  tier: SampleConfidenceTier;
  label: string;
} {
  if (sampleSize >= 100) {
    return { tier: 'high', label: 'High statistical confidence' };
  }
  if (sampleSize >= 30) {
    return { tier: 'moderate', label: 'Moderate confidence (directional)' };
  }
  return { tier: 'low', label: 'Thin sample (interpret cautiously)' };
}

export function buildEstimatorStatisticalContext(params: {
  rawRate: number;
  sampleSize: number;
  overallUpheldRate: number;
  yearTrend?: Array<{ year: number; upheldRate: number; total: number }>;
}): EstimatorStatisticalContext {
  const wilson = computeWilsonInterval(params.rawRate, params.sampleSize);
  const smoothedRate = computeSmoothedUpheldRate(params.rawRate, params.sampleSize, params.overallUpheldRate);
  const { tier, label } = classifySampleConfidence(params.sampleSize);

  const recentRows = (params.yearTrend || []).filter((r) => r.year >= 2024 && r.total > 0);
  const recentCases = recentRows.reduce((sum, r) => sum + r.total, 0);
  const recentRate =
    recentCases >= 15
      ? Number(
          (
            recentRows.reduce((sum, r) => sum + (r.upheldRate / 100) * r.total, 0) /
            recentCases *
            100
          ).toFixed(1)
        )
      : null;
  const recencyDelta = recentRate !== null ? Number((recentRate - params.rawRate).toFixed(1)) : null;

  return {
    rawRate: Number(params.rawRate.toFixed(1)),
    smoothedRate,
    wilson,
    confidenceTier: tier,
    confidenceLabel: label,
    recentRate,
    recentCases,
    recencyDelta,
  };
}
