import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { absoluteUrl } from '@/lib/insights/seo';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { FooterCta } from '@/components/marketing/footer-cta';
import { ArticleChart } from '@/components/articles/article-chart';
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
          width: 1200,
          height: 675,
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

  const related = getRelatedArticles(article, 3);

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

      <main className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-9">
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

          <h1 className="mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-[#08162f] md:text-4xl lg:text-[2.75rem]">
            {article.title}
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600 md:text-lg">
            {article.subtitle}
          </p>

          <div className="mt-4 flex items-center gap-3 text-xs text-slate-500">
            <span className="font-semibold text-[#08162f]">{article.author}</span>
            <span>·</span>
            <span>{article.authorRole}</span>
          </div>
        </header>

        {/* 16:9 Editorial Hero Cover */}
        <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-slate-200 bg-[#08162f] shadow-md">
          <Image
            src={article.coverImage}
            alt={article.coverAlt}
            fill
            priority
            sizes="(min-width: 1024px) 960px, 100vw"
            className="object-cover"
          />
        </div>

        {/* 2-Column Reading Layout: Article Body + Sticky Takeaways/Tool Rail */}
        <div className="mt-7 grid gap-7 lg:grid-cols-[1fr_320px] lg:items-start">
          <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
            <ArticleChart
              title={article.chartTitle}
              subtitle={article.chartSubtitle}
              unit={article.chartUnit}
              data={article.chartData}
              height={220}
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

            <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
              Editorial note: Published by MEMA Consultants&apos; regulatory research desk for informational and benchmarking purposes. Historical Financial Ombudsman outcomes inform research and governance — they are not legal advice or individual outcome predictions.
            </p>
          </article>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0f1f4f]">Key Takeaways</p>
              <ul className="mt-3 space-y-2.5">
                {article.keyTakeaways.map((point) => (
                  <li key={point} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0f1f4f]" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[#0f1f4f]/15 bg-[#08162f] p-5 text-white shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#e2b12f]">Put This Into Practice</p>
              <h2 className="mt-1.5 text-lg font-semibold leading-snug">{article.relatedRoute.label}</h2>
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

        {/* Related Briefings */}
        <section className="mt-9">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold text-[#08162f]">Continue Reading</h2>
            <Link href="/articles" className="text-xs font-semibold text-[#0f1f4f] hover:underline">
              View all {ALL_ARTICLES.length} briefings →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {related.map((item) => (
              <Link
                key={item.slug}
                href={`/articles/${item.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-[#0f1f4f]/30 hover:shadow-md"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#08162f]">
                  <Image
                    src={item.coverImage}
                    alt={item.coverAlt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f1f4f]">
                    Issue {item.issueNumber} · {item.category}
                  </p>
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-snug text-[#08162f] group-hover:text-[#0f1f4f]">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <FooterCta />
    </div>
  );
}
