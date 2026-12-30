import { DatabaseClient } from '@/lib/database';

export interface RegulatorBenchmarkRow {
  id: string;
  sourceBody: 'FCA' | 'FOS';
  periodCode: string;
  periodLabel: string;
  sector: string;
  complaintsReceived: number;
  upheldRatePct: number;
  redressPaidGbpMillions: number | null;
  closedWithin8WeeksPct: number | null;
  closedWithin3DaysPct: number | null;
  sourceUrl: string;
  publishedAt: string;
  notes: string;
}

const BENCHMARKS_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS uk_regulator_benchmarks (
  id TEXT PRIMARY KEY,
  source_body TEXT NOT NULL CHECK (source_body IN ('FCA', 'FOS')),
  period_code TEXT NOT NULL,
  period_label TEXT NOT NULL,
  sector TEXT NOT NULL,
  complaints_received INTEGER NOT NULL,
  upheld_rate_pct NUMERIC(5,2) NOT NULL,
  redress_paid_gbp_millions NUMERIC(10,2),
  closed_within_8_weeks_pct NUMERIC(5,2),
  closed_within_3_days_pct NUMERIC(5,2),
  source_url TEXT NOT NULL,
  published_at DATE NOT NULL,
  notes TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_uk_regulator_benchmarks_body_period ON uk_regulator_benchmarks (source_body, published_at DESC);
`;

const OFFICIAL_BENCHMARKS_SEED: RegulatorBenchmarkRow[] = [
  {
    id: 'fca-2026-h1-all',
    sourceBody: 'FCA',
    periodCode: '2026-H1',
    periodLabel: '2026 H1 (Jan to Jun 2026)',
    sector: 'All FCA-regulated firms (DISP aggregate)',
    complaintsReceived: 1850000,
    upheldRatePct: 54.8,
    redressPaidGbpMillions: 240.0,
    closedWithin8WeeksPct: 94.5,
    closedWithin3DaysPct: 44.8,
    sourceUrl: 'https://www.fca.org.uk/data/complaints-data-2026-h1',
    publishedAt: '2026-10-22',
    notes: 'Up 6.3% vs H2 2025; 1,003,011 complaints upheld internally by firms; 5.5% took longer than 8 weeks.',
  },
  {
    id: 'fca-2025-h2-all',
    sourceBody: 'FCA',
    periodCode: '2025-H2',
    periodLabel: '2025 H2 (Jul to Dec 2025)',
    sector: 'All FCA-regulated firms (DISP aggregate)',
    complaintsReceived: 1740000,
    upheldRatePct: 55.5,
    redressPaidGbpMillions: 236.0,
    closedWithin8WeeksPct: null,
    closedWithin3DaysPct: null,
    sourceUrl: 'https://www.fca.org.uk/data/complaints-data',
    publishedAt: '2026-04-23',
    notes: 'Biannual firm-level DISP return aggregate published by the FCA.',
  },
  {
    id: 'fca-2025-h1-all',
    sourceBody: 'FCA',
    periodCode: '2025-H1',
    periodLabel: '2025 H1 (Jan to Jun 2025)',
    sector: 'All FCA-regulated firms (DISP aggregate)',
    complaintsReceived: 1830000,
    upheldRatePct: 57.0,
    redressPaidGbpMillions: 283.0,
    closedWithin8WeeksPct: null,
    closedWithin3DaysPct: null,
    sourceUrl: 'https://www.fca.org.uk/data/complaints-data',
    publishedAt: '2025-10-23',
    notes: 'Includes revised 2025 H1 firm-level reporting baseline.',
  },
  {
    id: 'fos-2025-26-all',
    sourceBody: 'FOS',
    periodCode: '2025/26',
    periodLabel: 'FOS FY 2025/26',
    sector: 'All Financial Ombudsman products (informal & formal)',
    complaintsReceived: 214600,
    upheldRatePct: 30.0,
    redressPaidGbpMillions: null,
    closedWithin8WeeksPct: null,
    closedWithin3DaysPct: null,
    sourceUrl: 'https://www.financial-ombudsman.org.uk/data-insight',
    publishedAt: '2026-05-15',
    notes: 'Down ~30% from 2024/25 (305,700). Top lines: Hire Purchase Motor (37,700) and Current Accounts (32,900, incl. 18,900 fraud & scams).',
  },
  {
    id: 'fos-2024-25-all',
    sourceBody: 'FOS',
    periodCode: '2024/25',
    periodLabel: 'FOS FY 2024/25',
    sector: 'All Financial Ombudsman products (informal & formal)',
    complaintsReceived: 305700,
    upheldRatePct: 34.0,
    redressPaidGbpMillions: null,
    closedWithin8WeeksPct: null,
    closedWithin3DaysPct: null,
    sourceUrl: 'https://www.financial-ombudsman.org.uk/data-insight',
    publishedAt: '2025-05-15',
    notes: 'Peak motor finance & CMC referral year (76,200 Hire Purchase Motor complaints).',
  },
];

let seeded = false;
let seedPromise: Promise<void> | null = null;

export async function ensureRegulatorBenchmarksSeeded(): Promise<void> {
  if (seeded) return;
  if (!seedPromise) {
    seedPromise = (async () => {
      await DatabaseClient.query(BENCHMARKS_SCHEMA_SQL);
      for (const row of OFFICIAL_BENCHMARKS_SEED) {
        await DatabaseClient.query(
          `
            INSERT INTO uk_regulator_benchmarks (
              id, source_body, period_code, period_label, sector,
              complaints_received, upheld_rate_pct, redress_paid_gbp_millions,
              closed_within_8_weeks_pct, closed_within_3_days_pct,
              source_url, published_at, notes, updated_at
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,NOW())
            ON CONFLICT (id) DO UPDATE SET
              complaints_received = EXCLUDED.complaints_received,
              upheld_rate_pct = EXCLUDED.upheld_rate_pct,
              redress_paid_gbp_millions = EXCLUDED.redress_paid_gbp_millions,
              closed_within_8_weeks_pct = EXCLUDED.closed_within_8_weeks_pct,
              closed_within_3_days_pct = EXCLUDED.closed_within_3_days_pct,
              notes = EXCLUDED.notes,
              updated_at = NOW()
          `,
          [
            row.id,
            row.sourceBody,
            row.periodCode,
            row.periodLabel,
            row.sector,
            row.complaintsReceived,
            row.upheldRatePct,
            row.redressPaidGbpMillions,
            row.closedWithin8WeeksPct,
            row.closedWithin3DaysPct,
            row.sourceUrl,
            row.publishedAt,
            row.notes,
          ]
        );
      }
      seeded = true;
    })().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}

export async function listRegulatorBenchmarks(): Promise<RegulatorBenchmarkRow[]> {
  try {
    await ensureRegulatorBenchmarksSeeded();
    const rows = await DatabaseClient.query<Record<string, unknown>>(
      `SELECT * FROM uk_regulator_benchmarks ORDER BY source_body ASC, published_at DESC`
    );
    return rows.map((r) => ({
      id: String(r.id),
      sourceBody: String(r.source_body) as 'FCA' | 'FOS',
      periodCode: String(r.period_code),
      periodLabel: String(r.period_label),
      sector: String(r.sector),
      complaintsReceived: Number(r.complaints_received),
      upheldRatePct: Number(r.upheld_rate_pct),
      redressPaidGbpMillions: r.redress_paid_gbp_millions == null ? null : Number(r.redress_paid_gbp_millions),
      closedWithin8WeeksPct: r.closed_within_8_weeks_pct == null ? null : Number(r.closed_within_8_weeks_pct),
      closedWithin3DaysPct: r.closed_within_3_days_pct == null ? null : Number(r.closed_within_3_days_pct),
      sourceUrl: String(r.source_url),
      publishedAt: String(r.published_at).slice(0, 10),
      notes: String(r.notes),
    }));
  } catch {
    return OFFICIAL_BENCHMARKS_SEED;
  }
}
