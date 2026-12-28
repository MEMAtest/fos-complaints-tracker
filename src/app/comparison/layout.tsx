import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/insights/seo';

const CANONICAL = absoluteUrl('/comparison');

export const metadata: Metadata = {
  title: 'Compare UK Firms | Financial Ombudsman Uphold Rates & Peer Benchmarking | RegComplaints',
  description:
    'Compare Financial Ombudsman Service (FOS) complaint volumes, uphold rates, product mix, and annual trends side-by-side across UK banks, insurers, and lenders.',
  keywords: [
    'FOS firm comparison',
    'Financial Ombudsman uphold rate comparison',
    'UK bank complaint comparison',
    'insurer FOS benchmarking',
    'RegComplaints',
  ],
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'Compare UK Firms | Financial Ombudsman Benchmarking | RegComplaints',
    description:
      'Side-by-side peer benchmarking of published Financial Ombudsman decisions, uphold rates, and complaint themes across UK regulated firms.',
    url: CANONICAL,
    siteName: 'RegComplaints',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compare UK Firms | RegComplaints',
    description: 'Benchmark UK firm Financial Ombudsman uphold rates, complaint volumes, and themes side-by-side.',
  },
};

export default function ComparisonLayout({ children }: { children: ReactNode }) {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'RegComplaints Firm Comparison',
      url: CANONICAL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description:
        'Interactive UK Financial Ombudsman Service peer comparison tool for benchmarking uphold rates, decision volumes, and complaint themes across firms.',
      publisher: { '@type': 'Organization', name: 'MEMA Consultants', url: 'https://regcomplaints.com' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Compare Firms', item: CANONICAL },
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
