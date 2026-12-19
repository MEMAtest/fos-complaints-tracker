'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { WritingQuillUnderline } from '@/components/brand/determination-quill-motion';
import { ArticleChart } from '@/components/articles/article-chart';
import { ARTICLE_CATEGORIES, type ArticleCategory, type EditorialArticle } from '@/lib/articles';
import { cn, formatDate } from '@/lib/utils';

const PAGE_SIZE = 6;

interface JournalHubClientProps {
  articles: EditorialArticle[];
}

export function JournalHubClient({ articles }: JournalHubClientProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ArticleCategory>('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [previewArticle, setPreviewArticle] = useState<EditorialArticle | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const leadArticle = useMemo(() => articles.find((a) => a.featured) || articles[0], [articles]);
  const editorsPicks = useMemo(() => articles.filter((a) => a.editorsPick).slice(0, 3), [articles]);

  const filteredArticles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((article) => {
      if (selectedCategory !== 'All' && article.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        article.title.toLowerCase().includes(q) ||
        article.subtitle.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q)
      );
    });
  }, [articles, query, selectedCategory]);

  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedArticles = useMemo(
    () => filteredArticles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredArticles, safePage]
  );

  const closePreview = useCallback(() => setPreviewArticle(null), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (previewArticle && !dialog.open) dialog.showModal();
    else if (!previewArticle && dialog.open) dialog.close();
  }, [previewArticle]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      closePreview();
    };
    dialog.addEventListener('close', handleClose);

    const supportsClosedBy = typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => { pressedOutside = isOutside(e); };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
      pressedOutside = false;
    };
    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
    }
    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      }
    };
  }, [closePreview]);

  return (
    <div className="bg-[#f6f8fc] text-slate-950">
      {/* 1. PLANNETIC-INSPIRED DARK EDITORIAL MASTHEAD + LEAD STORY */}
      <section className="relative overflow-hidden bg-[radial-gradient(circle_at_top_right,rgba(226,177,47,0.16),transparent_36%),linear-gradient(155deg,#061124_0%,#08162f_55%,#0f1f4f_100%)] text-white">
        <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-5 md:px-8 md:pb-10 md:pt-6">
          {/* Top masthead rule */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">
            <span>RegComplaints Research · {articles.length} Curated Briefings</span>
            <span>For UK Compliance, Claims &amp; Legal Teams</span>
          </div>

          <div className="mt-6 grid gap-7 lg:grid-cols-[0.88fr_1.12fr] lg:items-center">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#e2b12f]">
                Evidence. Determination. Practice.
              </p>
              <h1 className="mt-2.5 text-3xl font-semibold leading-[1.06] tracking-[-0.02em] text-white sm:text-4xl md:text-5xl lg:text-[3.5rem]">
                The RegComplaints Journal<span className="text-[#e2b12f]">.</span>
              </h1>
              <WritingQuillUnderline className="mt-2.5" />
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/78 md:text-base">
                Regulatory briefings, data studies, and practical playbooks grounded in 395,692+ published Financial Ombudsman Service decisions.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <a
                  href="#journal-library"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/18"
                >
                  Browse all {articles.length} briefings
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <Link
                  href="/cmc"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#e2b12f] px-4 py-2 text-xs font-semibold text-[#08162f] transition hover:bg-[#f5daa3]"
                >
                  CMCs &amp; Claims Hub
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              {/* Compact Editors' Picks strip inside hero */}
              <div className="mt-6 border-t border-white/12 pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#f5daa3]">Editors&apos; Picks</p>
                <div className="mt-2.5 grid gap-2">
                  {editorsPicks.map((pick) => (
                    <button
                      key={pick.slug}
                      type="button"
                      onClick={() => setPreviewArticle(pick)}
                      className="group flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left transition hover:border-[#e2b12f]/50 hover:bg-white/10"
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#e2b12f]">
                          Issue {pick.issueNumber} · {pick.category}
                        </p>
                        <p className="truncate text-xs font-semibold text-white group-hover:text-[#f5daa3]">
                          {pick.title}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/50 group-hover:translate-x-0.5 group-hover:text-[#e2b12f]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Lead Story Editorial Feature Card */}
            {leadArticle && (
              <article className="overflow-hidden rounded-2xl border border-white/15 bg-white text-slate-950 shadow-[0_28px_72px_rgba(4,10,24,0.45)]">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200">
                  <Image
                    src={leadArticle.coverImage}
                    alt={leadArticle.coverAlt}
                    fill
                    priority
                    unoptimized
                    sizes="(min-width: 1024px) 52vw, 100vw"
                    className="object-cover"
                  />
                  <span className="absolute left-4 top-4 rounded-md bg-[#e2b12f] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#08162f] shadow-sm">
                    Lead Story · Issue {leadArticle.issueNumber}
                  </span>
                </div>
                <div className="p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-[#0f1f4f]">{leadArticle.category}</span>
                    <span>·</span>
                    <span>{leadArticle.format}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {leadArticle.readMinutes} min read
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold leading-snug tracking-tight text-[#08162f] md:text-2xl">
                    {leadArticle.title}
                  </h2>
                  <p className="mt-2 text-xs leading-6 text-slate-600 md:text-sm">
                    {leadArticle.excerpt}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <Link
                      href={`/articles/${leadArticle.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1f4f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#08162f]"
                    >
                      Read lead briefing
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPreviewArticle(leadArticle)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#0f1f4f] transition hover:border-[#0f1f4f]/30 hover:bg-white"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick preview
                    </button>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>
      </section>

      {/* 2. COMPACT ARCHIVE FILTER BAR + PAGINATED 6-CARD MAGAZINE GRID */}
      <section id="journal-library" className="mx-auto w-full max-w-7xl px-4 py-7 md:px-8">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter journal by topic">
            {(['All', ...ARTICLE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  selectedCategory === cat
                    ? 'border-[#0f1f4f] bg-[#0f1f4f] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-[#0f1f4f]/30 hover:bg-white'
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search 20 regulatory briefings..."
              aria-label="Search journal briefings"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#0f1f4f] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            Showing <strong className="text-[#08162f]">{pagedArticles.length}</strong> of{' '}
            <strong className="text-[#08162f]">{filteredArticles.length}</strong> briefings
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </p>
          <p className="inline-flex items-center gap-1.5 text-[11px]">
            <Sparkles className="h-3.5 w-3.5 text-[#c9971a]" aria-hidden="true" />
            Click any card for an instant quick-read modal or open the full article
          </p>
        </div>

        {pagedArticles.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm text-slate-600">No briefings matched &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('All');
                setPage(1);
              }}
              className="mt-3 rounded-full bg-[#0f1f4f] px-4 py-1.5 text-xs font-semibold text-white"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pagedArticles.map((article) => (
              <article
                key={article.slug}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#0f1f4f]/30 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setPreviewArticle(article)}
                  className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200 text-left"
                  aria-label={`Quick preview ${article.title}`}
                >
                  <Image
                    src={article.coverImage}
                    alt={article.coverAlt}
                    fill
                    unoptimized
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 rounded-md bg-[#08162f]/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f5daa3] backdrop-blur">
                    Issue {article.issueNumber} · {article.format}
                  </span>
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-[#0f1f4f]">{article.category}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {article.readMinutes} min · {formatDate(article.publishedAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 line-clamp-2 text-base font-semibold leading-snug text-[#08162f]">
                      <Link href={`/articles/${article.slug}`} className="hover:text-[#0f1f4f] hover:underline decoration-[#e2b12f] decoration-2 underline-offset-4">
                        {article.title}
                      </Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-slate-600">
                      {article.excerpt}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setPreviewArticle(article)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-[#0f1f4f]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick preview
                    </button>
                    <Link
                      href={`/articles/${article.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f1f4f] hover:text-sky-900"
                    >
                      Read article
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Clean Pagination Bar (keeps page height compact!) */}
        {totalPages > 1 && (
          <nav aria-label="Journal pagination" className="mt-6 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0f1f4f]/30 disabled:opacity-40"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                aria-current={safePage === num ? 'page' : undefined}
                onClick={() => setPage(num)}
                className={cn(
                  'h-8 w-8 rounded-full text-xs font-semibold transition',
                  safePage === num
                    ? 'bg-[#0f1f4f] text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-[#0f1f4f]/30'
                )}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#0f1f4f]/30 disabled:opacity-40"
            >
              Next
            </button>
          </nav>
        )}
      </section>

      {/* 3. NATIVE QUICK-READ PREVIEW MODAL (KEY TAKEAWAYS + LIVE CHART) */}
      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        className="rc-native-dialog w-[min(680px,calc(100%-24px))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-950 shadow-2xl"
      >
        {previewArticle && (
          <>
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#08162f] px-6 py-4 text-white">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e2b12f]">
                  Issue {previewArticle.issueNumber} · {previewArticle.category} · {previewArticle.readMinutes} min read
                </p>
                <h1 className="mt-1 text-lg font-semibold leading-snug">{previewArticle.title}</h1>
              </div>
              <button
                type="button"
                onClick={closePreview}
                aria-label="Close article preview"
                className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[75vh] space-y-4 overflow-y-auto p-6">
              <p className="text-sm leading-6 text-slate-600">{previewArticle.subtitle}</p>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]">Key Takeaways</p>
                <ul className="mt-2 space-y-1.5">
                  {previewArticle.keyTakeaways.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0f1f4f]" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <ArticleChart
                title={previewArticle.chartTitle}
                subtitle={previewArticle.chartSubtitle}
                unit={previewArticle.chartUnit}
                data={previewArticle.chartData}
                caseQuery={previewArticle.caseQuery}
                height={190}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <Link
                  href={previewArticle.relatedRoute.href}
                  onClick={closePreview}
                  className="text-xs font-semibold text-[#0f1f4f] underline decoration-[#e2b12f] decoration-2 underline-offset-4 hover:text-sky-900"
                >
                  {previewArticle.relatedRoute.label}
                </Link>
                <Link
                  href={`/articles/${previewArticle.slug}`}
                  onClick={closePreview}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0f1f4f] px-4 py-2 text-xs font-semibold text-white hover:bg-[#08162f]"
                >
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Read full article
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
