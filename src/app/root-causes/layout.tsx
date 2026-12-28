import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/insights/seo';

const CANONICAL = absoluteUrl('/root-causes');

export const metadata: Metadata = {
  title: 'FOS Root-Cause & Complaint Theme Analytics | RegComplaints',
  description:
    'Identify recurring complaint drivers across UK financial services using interactive Financial Ombudsman root-cause hierarchies, treemaps, and trend tables.',
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'FOS Root-Cause & Complaint Theme Analytics | RegComplaints',
    description: 'Interactive root-cause taxonomy and complaint driver analytics across published Financial Ombudsman decisions.',
    url: CANONICAL,
    siteName: 'RegComplaints',
    type: 'website',
  },
};

export default function RootCausesLayout({ children }: { children: ReactNode }) {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'RegComplaints Root-Cause Analytics',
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
        { '@type': 'ListItem', position: 2, name: 'Root Causes', item: CANONICAL },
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
