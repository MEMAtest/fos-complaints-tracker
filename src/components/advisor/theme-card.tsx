'use client';

import { FOSAdvisorThemeExtract } from '@/lib/fos/types';

interface ThemeCardProps {
  title: string;
  themes: FOSAdvisorThemeExtract[];
  variant: 'wins' | 'loses';
}

export function ThemeCard({ title, themes, variant }: ThemeCardProps) {
  const isWins = variant === 'wins';
  const borderColor = isWins ? 'border-emerald-200' : 'border-rose-200';
  const headerBg = isWins ? 'bg-emerald-50' : 'bg-rose-50';
  const headerText = isWins ? 'text-emerald-800' : 'text-rose-800';
  const dotColor = isWins ? 'bg-emerald-400' : 'bg-rose-400';

  return (
    <div className={`rounded-2xl border ${borderColor} bg-white overflow-hidden`}>
      <div className={`${headerBg} px-4 py-3`}>
        <h3 className={`text-sm font-semibold ${headerText}`}>{title}</h3>
      </div>

      <div className="p-4">
        {themes.length > 0 ? (
          <div>
            <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-slate-500">Structured themes extracted from the brief</p>
            <ul className="space-y-2">
            {themes.map((theme, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dotColor}`} />
                <span className="text-sm text-slate-700">{theme.theme}</span>
              </li>
            ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-slate-600">Open Sample Decisions to review the published reasoning for individual cases.</p>
        )}
      </div>
    </div>
  );
}
