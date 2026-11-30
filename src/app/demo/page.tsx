import type { Metadata } from 'next';
import Link from 'next/link';
import { MarketingHeader } from '@/components/marketing/marketing-header';
import { DemoRequestForm } from './demo-request-form';

export const metadata: Metadata = {
  title: 'Request a workspace demo | RegComplaints',
  description: 'Prepare an email to request a walkthrough of the RegComplaints management workspace.',
};

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-950">
      <MarketingHeader />
      <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Request a workspace demo</h1>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          Prepare an email to the RegComplaints team. Open your email app and send it to request a demo.
        </p>
        <DemoRequestForm />
        <Link href="/workspace" className="mt-5 inline-block text-sm font-semibold text-slate-700 underline underline-offset-2">
          Already have access? Open Workspace
        </Link>
      </main>
    </div>
  );
}
