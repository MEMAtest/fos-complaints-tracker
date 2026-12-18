'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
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
  height?: number;
}

export function ArticleChart({ title, subtitle, unit, data, height = 220 }: ArticleChartProps) {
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
