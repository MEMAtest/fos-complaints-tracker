import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/insights/seo';

const CANONICAL = absoluteUrl('/advisor');

export const metadata: Metadata = {
  title: 'FOS Complaint Advisor & Precedent Intelligence | RegComplaints',
  description:
    'Generate evidence-backed Financial Ombudsman intelligence briefs by product, root cause, and fact pattern, with upheld rates, key precedents, and remediation checklists.',
  keywords: [
    'FOS complaint advisor',
    'Financial Ombudsman precedent search',
    'FCA DISP final response guidance',
    'UK complaint uphold risk',
    'RegComplaints',
  ],
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'FOS Complaint Advisor & Precedent Intelligence | RegComplaints',
    description:
      'Evidence-backed Financial Ombudsman briefs combining uphold rates, recurring themes, and clickable published rulings.',
    url: CANONICAL,
    siteName: 'RegComplaints',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FOS Complaint Advisor | RegComplaints',
    description: 'Research Financial Ombudsman precedents, risk signals, and remediation actions in seconds.',
  },
};

export default function AdvisorLayout({ children }: { children: ReactNode }) {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'RegComplaints FOS Complaint Advisor',
      url: CANONICAL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      description:
        'Precedent research and risk briefing engine built on published UK Financial Ombudsman Service decisions.',
      publisher: { '@type': 'Organization', name: 'MEMA Consultants', url: 'https://regcomplaints.com' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Complaint Advisor', item: CANONICAL },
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
