import { PublicTrackedLink } from '@/components/analytics/public-tracked-link';
import { InsightInteractiveWorkspace } from '@/components/insights/insight-interactive-workspace';
import type { InsightPageData } from '@/lib/insights/types';
import { buildBreadcrumbSchema, buildFaqSchema, buildWebPageSchema } from '@/lib/insights/seo';
import { formatDate } from '@/lib/utils';

const METRIC_TONES = [
  'border-sky-200 bg-[linear-gradient(180deg,#f3f9ff_0%,#ffffff_100%)]',
  'border-amber-200 bg-[linear-gradient(180deg,#fff8ed_0%,#ffffff_100%)]',
  'border-violet-200 bg-[linear-gradient(180deg,#f7f2ff_0%,#ffffff_100%)]',
  'border-slate-200 bg-white',
] as const;

export function InsightDetailView({ page }: { page: InsightPageData }) {
  const breadcrumbSchema = buildBreadcrumbSchema(page);
  const faqSchema = buildFaqSchema(page.faq);
  const webPageSchema = buildWebPageSchema(page);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 md:px-8 md:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {faqSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} /> : null}

      {/* Compact Executive Hero */}
      <section className="overflow-hidden rounded-[2rem] border border-slate-200/80 bg-[linear-gradient(140deg,#fffdf7_0%,#f5f8ff_48%,#edf3ff_100%)] shadow-sm">
        <div className="grid items-start gap-5 p-5 md:p-7 xl:grid-cols-[1.05fr_0.95fr]">
          <div>
            <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {page.breadcrumbs.map((crumb, index) => (
                <span key={crumb.href} className="flex items-center gap-2">
                  <PublicTrackedLink
                    href={crumb.href}
                    eventName="public_nav_clicked"
                    eventProps={{ source: 'insight_breadcrumb', cta: crumb.title }}
                    className="hover:text-slate-900"
                  >
                    {crumb.title}
                  </PublicTrackedLink>
                  {index < page.breadcrumbs.length - 1 ? <span>/</span> : null}
                </span>
              ))}
            </nav>
            <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#0f1f4f]/75">{page.hero.eyebrow}</p>
            <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-[#08162f] md:text-4xl md:leading-[1.06]">
              {page.hero.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 md:text-[15px]">{page.hero.dek}</p>
            {page.metrics.length >= 2 && (
              <div className="mt-3.5 rounded-xl border border-[#0f1f4f]/12 bg-white/85 px-3.5 py-2.5 text-xs leading-5 text-slate-700 shadow-sm">
                <span className="font-semibold text-[#08162f]">At a glance: </span>
                This view tracks <strong>{page.metrics[0].value}</strong> published Financial Ombudsman decisions with a{' '}
                <strong>{page.metrics[1].value}</strong> upheld rate
                {page.metrics[2] ? (
                  <>
                    , led by <strong>{page.metrics[2].value}</strong>
                  </>
                ) : null}
                {page.metrics[3] ? (
                  <>
                    {' '}and highest firm volume at <strong>{page.metrics[3].value}</strong>
                  </>
                ) : null}
                . Use the tabs below to inspect multi-year trends, read individual rulings, or compare firms.
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500">
              Source: published Financial Ombudsman Service decisions.
              {page.lastUpdated ? ` Latest decision in this view: ${formatDate(page.lastUpdated)}.` : ''}
            </p>
          </div>

          <section aria-label="Decision metrics" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {page.metrics.map((metric, index) => (
              <article key={metric.label} className={`rounded-2xl border p-4 shadow-sm ${METRIC_TONES[index % METRIC_TONES.length]}`}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{metric.label}</p>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#08162f]">{metric.value}</p>
                {metric.helper ? <p className="mt-1 text-xs leading-5 text-slate-600">{metric.helper}</p> : null}
              </article>
            ))}
          </section>
        </div>
      </section>

      {/* Main Interactive Workspace + Compact Ranked Sidebar */}
      <section className="grid gap-5 xl:grid-cols-[1.28fr_0.72fr] xl:items-start">
        <InsightInteractiveWorkspace page={page} />

        <aside className="grid gap-4 xl:sticky xl:top-20">
          {page.rankedLists.slice(0, 2).map((section, sectionIndex) => {
            const maxValue = Math.max(...section.items.map((item) => item.value), 1);
            return (
              <section
                key={section.key}
                className={
                  sectionIndex === 0
                    ? 'rounded-2xl border border-[#0f1f4f] bg-[#08162f] p-5 text-white shadow-sm'
                    : 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm'
                }
              >
                <p className={sectionIndex === 0 ? 'text-[10px] font-semibold uppercase tracking-[0.18em] text-[#e2b12f]' : 'text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500'}>
                  Ranked view
                </p>
                <h2 className={sectionIndex === 0 ? 'mt-1 text-lg font-semibold tracking-tight text-white' : 'mt-1 text-lg font-semibold tracking-tight text-[#08162f]'}>
                  {section.title}
                </h2>
                <div className="mt-3.5 grid gap-3">
                  {section.items.slice(0, 6).map((item) => (
                    <div key={`${section.key}-${item.label}`}>
                      <div className={sectionIndex === 0 ? 'flex items-start justify-between gap-3 text-xs text-white' : 'flex items-start justify-between gap-3 text-xs'}>
                        {item.href ? (
                          <PublicTrackedLink
                            href={item.href}
                            eventName="public_cta_clicked"
                            eventProps={{ source: 'insight_ranked_view', cta: section.key }}
                            className={sectionIndex === 0 ? 'font-medium text-white hover:text-[#f5daa3]' : 'font-medium text-[#08162f] hover:text-[#0f1f4f]'}
                          >
                            {item.label}
                          </PublicTrackedLink>
                        ) : (
                          <span className={sectionIndex === 0 ? 'font-medium text-white' : 'font-medium text-[#08162f]'}>{item.label}</span>
                        )}
                        <span className={sectionIndex === 0 ? 'shrink-0 font-semibold tabular-nums text-white' : 'shrink-0 font-semibold tabular-nums text-[#08162f]'}>
                          {item.valueLabel}
                        </span>
                      </div>
                      {item.helper ? (
                        <p className={sectionIndex === 0 ? 'mt-0.5 text-[11px] text-white/60' : 'mt-0.5 text-[11px] text-slate-500'}>{item.helper}</p>
                      ) : null}
                      <div className={sectionIndex === 0 ? 'mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10' : 'mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100'}>
                        <div
                          className={sectionIndex === 0 ? 'h-full rounded-full bg-[#e2b12f]' : 'h-full rounded-full bg-[#0f1f4f]'}
                          style={{ width: `${Math.max(10, (item.value / maxValue) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}

          {page.relatedLinks.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">Related analysis</p>
              <h2 className="mt-1 text-base font-semibold tracking-tight text-[#08162f]">Keep exploring</h2>
              <div className="mt-3 grid gap-2">
                {page.relatedLinks.slice(0, 4).map((item) => (
                  <PublicTrackedLink
                    key={item.href}
                    href={item.href}
                    eventName="public_cta_clicked"
                    eventProps={{ source: 'insight_related_links', cta: item.title }}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition hover:border-[#0f1f4f]/30 hover:bg-white"
                  >
                    <p className="text-xs font-semibold text-[#08162f]">{item.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-slate-600">{item.description}</p>
                  </PublicTrackedLink>
                ))}
              </div>
            </section>
          )}
        </aside>
      </section>
    </div>
  );
}
