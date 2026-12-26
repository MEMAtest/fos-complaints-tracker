'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Loader2, Search } from 'lucide-react';
import { slugify } from '@/lib/insights/seo';
import { trackPublicEvent } from '@/lib/analytics/public-events';

interface FirmSuggestion {
  firm: string;
  totalCases: number;
}

const QUICK_SHORTCUTS = [
  { label: 'Barclays Bank Plc', href: '/insights/firm/barclays-bank-plc', tag: 'Firm' },
  { label: 'Insurance', href: '/insights/product/insurance', tag: 'Sector' },
  { label: 'Delay in claim handling', href: '/insights/type/delay-in-claim-handling', tag: 'Theme' },
  { label: 'CMCs & £260/£80 fees', href: '/cmc', tag: 'Tool' },
] as const;

export function HeroInstantSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<FirmSuggestion[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ limit: '7' });
        if (query.trim()) params.set('q', query.trim());
        const res = await fetch(`/api/fos/firms?${params.toString()}`, { signal: controller.signal });
        const payload = await res.json().catch(() => null);
        if (!controller.signal.aborted && Array.isArray(payload?.results)) {
          setResults(payload.results);
        }
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const navigateToFirm = (firmName: string) => {
    setOpen(false);
    trackPublicEvent('hero_firm_searched', { firm: firmName });
    router.push(`/insights/firm/${slugify(firmName)}`);
  };

  return (
    <div ref={containerRef} className="mt-5 max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (results[0]) {
            navigateToFirm(results[0].firm);
          } else if (query.trim()) {
            trackPublicEvent('hero_firm_searched', { firm: query.trim(), fallback: true });
            router.push(`/comparison?q=${encodeURIComponent(query.trim())}`);
          }
        }}
        className="relative"
      >
        <label htmlFor="hero-firm-search" className="sr-only">
          Search any UK financial firm in published FOS decisions
        </label>
        <div className="flex items-center rounded-2xl border border-slate-300/90 bg-white p-1.5 shadow-[0_10px_30px_rgba(15,31,79,0.08)] transition focus-within:border-[#0f1f4f] focus-within:ring-2 focus-within:ring-[#0f1f4f]/15">
          <Search className="ml-2.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            id="hero-firm-search"
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-autocomplete="list"
            aria-controls="hero-firm-suggestions"
            autoComplete="off"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder="Search any UK firm (e.g. Barclays, Lloyds, Aviva)..."
            className="w-full bg-transparent px-2.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {loading && <Loader2 className="mr-2 h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden="true" />}
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f1f4f] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#08162f]"
          >
            Inspect
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {open && (results.length > 0 || (query.trim().length > 0 && !loading)) && (
          <ul
            id="hero-firm-suggestions"
            role="listbox"
            className="absolute left-0 right-0 z-40 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl"
          >
            {results.length === 0 ? (
              <li className="px-4 py-2.5 text-xs text-slate-500">
                No direct firm match for &ldquo;{query.trim()}&rdquo;. Press Enter to search in Firm Comparison.
              </li>
            ) : (
              results.map((item) => (
                <li key={item.firm} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => navigateToFirm(item.firm)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-xs transition hover:bg-slate-50"
                  >
                    <span className="truncate font-semibold text-[#08162f]">{item.firm}</span>
                    <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600">
                      {item.totalCases.toLocaleString()} cases
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </form>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500">Quick jump:</span>
        {QUICK_SHORTCUTS.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            onClick={() => trackPublicEvent('hero_quick_chip_clicked', { label: chip.label, href: chip.href })}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-[#0f1f4f]/30 hover:text-[#0f1f4f]"
          >
            <span className="text-[9px] font-semibold uppercase tracking-wider text-[#c9971a]">{chip.tag}</span>
            <span>{chip.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
