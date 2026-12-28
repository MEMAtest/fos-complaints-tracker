import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/insights/seo';

const CANONICAL = absoluteUrl('/analysis');

export const metadata: Metadata = {
  title: 'Deep FOS Corpus Analysis & Outcome Heatmaps | RegComplaints',
  description:
    'Explore multi-year UK Financial Ombudsman decision heatmaps, product leaderboards, precedent matrices, and filtered decision tables across 396,000+ rulings.',
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'Deep FOS Corpus Analysis & Outcome Heatmaps | RegComplaints',
    description: 'Interactive multi-year Financial Ombudsman outcome heatmaps, firm benchmarks, and decision subsets.',
    url: CANONICAL,
    siteName: 'RegComplaints',
    type: 'website',
  },
};

export default function AnalysisLayout({ children }: { children: ReactNode }) {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'RegComplaints Deep Corpus Analysis',
      url: CANONICAL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      publisher: { '@type': 'Organization', name: 'MEMA Consultants', url: 'https://regcomplaints.com' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Corpus Analysis', item: CANONICAL },
      ],
    },
  ];

  return (
    <>
      {jsonLd.map((schema, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      ))}
      {children}
    </>
  );
}
