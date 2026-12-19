'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ArticleChartPoint } from '@/lib/articles/types';

interface ArticleChartProps {
  title: string;
  subtitle: string;
  unit: string;
  data: ArticleChartPoint[];
  caseQuery?: string;
  height?: number;
}

interface LiveTrendPoint {
  year: string;
  total: number;
  upheldRate: number;
}

export function ArticleChart({ title, subtitle, unit, data, caseQuery, height = 230 }: ArticleChartProps) {
  const [liveSeries, setLiveSeries] = useState<LiveTrendPoint[] | null>(null);
  const [totalCases, setTotalCases] = useState<number>(0);

  useEffect(() => {
    if (!caseQuery) return;
    const controller = new AbortController();

    async function fetchLiveTrends() {
      try {
        const res = await fetch(`/api/fos/trends?query=${encodeURIComponent(caseQuery || '')}`, {
          signal: controller.signal,
        });
        const payload = await res.json().catch(() => null);
        const rows = Array.isArray(payload?.data?.trends) ? payload.data.trends : [];
        const valid = rows
          .filter((r: { year: number; total: number }) => r.year >= 2019 && r.total > 0)
          .slice(-6)
          .map((r: { year: number; total: number; upheld: number }) => ({
            year: String(r.year),
            total: r.total,
            upheldRate: r.total > 0 ? Number(((r.upheld / r.total) * 100).toFixed(1)) : 0,
          }));

        if (!controller.signal.aborted && valid.length >= 2) {
          const sum = valid.reduce((acc: number, item: LiveTrendPoint) => acc + item.total, 0);
          setLiveSeries(valid);
          setTotalCases(sum);
        }
      } catch {
        // graceful fallback to curated dataset
      }
    }

    void fetchLiveTrends();
    return () => controller.abort();
  }, [caseQuery]);

  if (liveSeries && liveSeries.length >= 2) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]/70">
              Live Published FOS Trend
            </p>
            <h3 className="mt-0.5 text-sm font-semibold text-[#08162f]">{title}</h3>
            <p className="text-xs text-slate-500">
              Live annual decision volume (bars) and upheld rate % (gold line) across {totalCases.toLocaleString()} matching FOS rulings.
            </p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            Live DB · {totalCases.toLocaleString()} cases
          </span>
        </div>
        <div style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={liveSeries} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="year"
                interval={0}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickMargin={6}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 10, fill: '#94a3b8' }}
                axisLine={false}
                tickLine={false}
              />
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
                contentStyle={{
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                  boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                }}
              />
              <Bar yAxisId="left" dataKey="total" name="Decisions" fill="#0f1f4f" radius={[5, 5, 0, 0]} maxBarSize={36} opacity={0.85} />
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
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]/70">Interactive Data Visual</p>
          <h3 className="mt-0.5 text-sm font-semibold text-[#08162f]">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
          Unit: {unit}
        </span>
      </div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="label"
              interval={0}
              tick={{ fontSize: 10, fill: '#475569' }}
              tickMargin={8}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              tickFormatter={(v: number) => (unit === '£k' ? `£${v}k` : `${v}${unit}`)}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value: unknown) => [
                unit === '£k' ? `£${Number(value).toFixed(1)}k` : `${value}${unit}`,
                title,
              ]}
              contentStyle={{
                borderRadius: '10px',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
              }}
            />
            <Bar dataKey="value" fill="#0f1f4f" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
