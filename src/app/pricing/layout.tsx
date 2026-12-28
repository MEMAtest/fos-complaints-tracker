import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { absoluteUrl } from '@/lib/insights/seo';

const CANONICAL = absoluteUrl('/pricing');

export const metadata: Metadata = {
  title: 'Pricing & Plans | UK FOS Intelligence & Multi-Tenant Complaints Workspace | RegComplaints',
  description:
    'Transparent UK pricing for RegComplaints: free public FOS intelligence, Intelligence Pro (£149/mo), isolated Complaints Operations Workspace (£499/mo), and CMC Batch & Data API.',
  keywords: [
    'RegComplaints pricing',
    'UK complaints management software pricing',
    'FCA DISP compliance software cost',
    'FOS intelligence subscription',
    'CMC case screening software UK',
  ],
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'Pricing & Plans | RegComplaints',
    description:
      'Compare Free, Intelligence Pro (£149/mo), Isolated Complaints Operations (£499/mo), and Enterprise Data API plans for UK regulated firms and CMCs.',
    url: CANONICAL,
    siteName: 'RegComplaints',
    type: 'website',
  },
};

export default function PricingLayout({ children }: { children: ReactNode }) {
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'RegComplaints',
      url: CANONICAL,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      offers: [
        { '@type': 'Offer', name: 'Public Free', price: '0', priceCurrency: 'GBP' },
        { '@type': 'Offer', name: 'Intelligence Pro', price: '149', priceCurrency: 'GBP' },
        { '@type': 'Offer', name: 'Complaints Operations', price: '499', priceCurrency: 'GBP' },
        { '@type': 'Offer', name: 'CMC Batch & Enterprise Data API', price: '1250', priceCurrency: 'GBP' },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Pricing', item: CANONICAL },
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
