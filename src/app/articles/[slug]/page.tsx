import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Scale,
  Sparkles,
} from 'lucide-react';
import { absoluteUrl } from '@/lib/insights/seo';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { FooterCta } from '@/components/marketing/footer-cta';
import { ArticleChart } from '@/components/articles/article-chart';
import { ArticleRelatedCases } from '@/components/articles/article-related-cases';
import { ALL_ARTICLES, getArticleBySlug, getRelatedArticles } from '@/lib/articles';
import { formatDate } from '@/lib/utils';

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return ALL_ARTICLES.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: 'Article Not Found | RegComplaints' };

  return {
    title: `${article.title} | The RegComplaints Journal`,
    description: article.excerpt,
    alternates: { canonical: absoluteUrl(`/articles/${article.slug}`) },
    openGraph: {
      title: article.title,
      description: article.excerpt,
      url: absoluteUrl(`/articles/${article.slug}`),
      siteName: 'RegComplaints',
      type: 'article',
      publishedTime: article.publishedAt,
      images: [
        {
          url: absoluteUrl(article.coverImage),
          width: 1280,
          height: 720,
          alt: article.coverAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.excerpt,
      images: [absoluteUrl(article.coverImage)],
    },
  };
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  const related = getRelatedArticles(article, 4);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedAt,
    image: absoluteUrl(article.coverImage),
    author: {
      '@type': 'Organization',
      name: article.author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'RegComplaints',
      url: absoluteUrl('/'),
    },
    mainEntityOfPage: absoluteUrl(`/articles/${article.slug}`),
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <MarketingHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
        <Link
          href="/articles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f1f4f] hover:text-sky-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to The RegComplaints Journal
        </Link>

        {/* Editorial Header */}
        <header className="mt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-[#0f1f4f] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#f5daa3]">
              Issue {article.issueNumber} · {article.category}
            </span>
            <span>{article.format}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {article.readMinutes} min read
            </span>
            <span>·</span>
            <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
          </div>

          <h1 className="mt-3 max-w-4xl text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-[#08162f] md:text-4xl lg:text-[2.65rem]">
            {article.title}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600">
            {article.subtitle}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="font-semibold text-[#08162f]">{article.author}</span>
              <span>·</span>
              <span>{article.authorRole}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {article.rulesCited.map((rule) => (
                <span
                  key={rule}
                  className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0f1f4f]"
                >
                  {rule}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* 2-Column Magazine Reading Layout: Main Briefing + Rich Live Evidence & Articles Sidebar */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="min-w-0 space-y-6">
            {/* Instant-loading 16:9 Unique Cover Image */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm">
              <Image
                src={article.coverImage}
                alt={article.coverAlt}
                fill
                priority
                unoptimized
                sizes="(min-width: 1024px) 740px, 100vw"
                className="object-cover"
              />
            </div>

            <article className="space-y-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <ArticleChart
                title={article.chartTitle}
                subtitle={article.chartSubtitle}
                unit={article.chartUnit}
                data={article.chartData}
                caseQuery={article.caseQuery}
                height={230}
              />

              {article.sections.map((section) => (
                <section key={section.heading} className="space-y-3">
                  <h2 className="text-xl font-semibold tracking-tight text-[#08162f] md:text-2xl">
                    {section.heading}
                  </h2>
                  {section.paragraphs.map((paragraph, idx) => (
                    <p key={idx} className="text-sm leading-7 text-slate-700 md:text-[15px]">
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}

              {/* Worked Case Scenario Box */}
              <section className="rounded-2xl border border-[#0f1f4f]/15 bg-[#f7f9fd] p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f1f4f] text-[#f5daa3]">
                    <Scale className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]">Worked Regulatory Scenario</p>
                    <h3 className="text-sm font-semibold text-[#08162f]">{article.workedExample.title}</h3>
                  </div>
                </div>
                <div className="mt-3.5 grid gap-3 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">The Situation</p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-700">{article.workedExample.scenario}</p>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-800">How FOS Assesses It</p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-800">{article.workedExample.ombudsmanView}</p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-800">What Firms Must Change</p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-800">{article.workedExample.firmTakeaway}</p>
                  </div>
                </div>
              </section>

              {/* Actionable Firm Implementation Table */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f1f4f] text-[#f5daa3]">
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#0f1f4f]">Operational Action Plan</p>
                    <h3 className="text-sm font-semibold text-[#08162f]">What Your Team Should Do Next</h3>
                  </div>
                </div>

                <div className="mt-3.5 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                        <th className="py-2 pr-3">Owner</th>
                        <th className="py-2 pr-3">Control / Concrete Action</th>
                        <th className="py-2 text-right">Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {article.actionChecklist.map((row) => (
                        <tr key={row.action}>
                          <td className="whitespace-nowrap py-2.5 pr-3 font-semibold text-[#08162f]">{row.owner}</td>
                          <td className="py-2.5 pr-3 leading-5 text-slate-700">{row.action}</td>
                          <td className="whitespace-nowrap py-2.5 text-right">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-[#0f1f4f]">
                              {row.timeframe}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                Editorial note: Published by MEMA Consultants&apos; regulatory research desk for informational and benchmarking purposes. Historical Financial Ombudsman outcomes inform research and governance; they are not legal advice or individual outcome predictions.
              </p>
            </article>
          </div>

          {/* Sticky Right Rail: Key Takeaways + Live Related FOS Cases + More Journal Briefings + Tool CTA */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f1f4f] text-[#f5daa3]">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#08162f]">Key Takeaways</h2>
                  <p className="text-[11px] text-slate-500">Executive summary of this briefing</p>
                </div>
              </div>
              <ul className="mt-3.5 space-y-2.5">
                {article.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0f1f4f]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Live Related FOS Cases straight from the published database */}
            <ArticleRelatedCases query={article.caseQuery} topicLabel={article.category} />

            {/* Related Journal Briefings right in the sidebar */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0f1f4f] text-[#f5daa3]">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#08162f]">More From The Journal</h2>
                    <p className="text-[11px] text-slate-500">Related regulatory briefings</p>
                  </div>
                </div>
                <Link href="/articles" className="text-[11px] font-semibold text-[#0f1f4f] hover:underline">
                  All {ALL_ARTICLES.length}
                </Link>
              </div>
              <div className="mt-3 space-y-2.5">
                {related.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/articles/${item.slug}`}
                    className="group flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition hover:border-[#0f1f4f]/30 hover:bg-white hover:shadow-sm"
                  >
                    <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-200">
                      <Image
                        src={item.coverImage}
                        alt={item.coverAlt}
                        fill
                        unoptimized
                        sizes="80px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0f1f4f]">
                        Issue {item.issueNumber} · {item.category}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-4 text-[#08162f] group-hover:text-[#0f1f4f]">
                        {item.title}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#0f1f4f]/15 bg-[#08162f] p-5 text-white shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e2b12f]">Put This Into Practice</p>
              <h2 className="mt-1.5 text-base font-semibold leading-snug">{article.relatedRoute.label}</h2>
              <p className="mt-1.5 text-xs leading-5 text-white/75">{article.relatedRoute.helper}</p>
              <Link
                href={article.relatedRoute.href}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#e2b12f] px-4 py-2 text-xs font-semibold text-[#08162f] transition hover:bg-[#f5daa3]"
              >
                Open tool
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <FooterCta />
    </div>
  );
}
