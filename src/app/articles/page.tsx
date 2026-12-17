import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/insights/seo';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { FooterCta } from '@/components/marketing/footer-cta';
import { JournalHubClient } from '@/components/articles/journal-hub-client';
import { ALL_ARTICLES } from '@/lib/articles';

export const metadata: Metadata = {
  title: 'The RegComplaints Journal | UK FCA & FOS Regulatory Briefings',
  description:
    '20 authoritative briefings, regulatory guides, and data studies on UK Financial Ombudsman decisions, FCA insurance claims handling, CMCOB 2.1, APP fraud, and Consumer Duty.',
  alternates: { canonical: absoluteUrl('/articles') },
  openGraph: {
    title: 'The RegComplaints Journal | UK FCA & FOS Regulatory Briefings',
    description:
      'Editorial briefings and data studies grounded in 395,692+ published Financial Ombudsman Service decisions.',
    url: absoluteUrl('/articles'),
    siteName: 'RegComplaints',
    type: 'website',
    images: [
      {
        url: absoluteUrl('/images/journal/claims-handling.jpg'),
        width: 1200,
        height: 675,
        alt: 'The RegComplaints Journal — UK Financial Ombudsman & FCA Briefings',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The RegComplaints Journal | UK FCA & FOS Regulatory Briefings',
    description:
      '20 authoritative briefings on UK Financial Ombudsman decisions, claims handling, and CMCOB 2.1.',
    images: [absoluteUrl('/images/journal/claims-handling.jpg')],
  },
};

export default function ArticlesPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'The RegComplaints Journal',
    url: absoluteUrl('/articles'),
    description: metadata.description,
    numberOfItems: ALL_ARTICLES.length,
  };

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <MarketingHeader />
      <main>
        <JournalHubClient articles={ALL_ARTICLES} />
      </main>
      <FooterCta />
    </div>
  );
}
