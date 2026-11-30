'use client';

import { useState, type FormEvent } from 'react';

const contactEmail = 'contact@memaconsultants.com';

export function DemoRequestForm() {
  const [draftHref, setDraftHref] = useState<string | null>(null);

  function prepareDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get('name') || '').trim();
    const firm = String(data.get('firm') || '').trim();
    const email = String(data.get('email') || '').trim();
    const subject = encodeURIComponent('RegComplaints workspace demo');
    const body = encodeURIComponent([
      'I would like to request a walkthrough of the RegComplaints workspace.',
      '',
      `Name: ${name}`,
      `Firm: ${firm}`,
      `Business email: ${email}`,
    ].join('\n'));

    setDraftHref(`mailto:${contactEmail}?subject=${subject}&body=${body}`);
  }

  const inputClass = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base';
  return (
    <form onSubmit={prepareDraft} onChange={() => setDraftHref(null)} className="mt-5 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <label className="block text-sm font-semibold">
        Your name
        <input required name="name" autoComplete="name" maxLength={120} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold">
        Firm or organisation
        <input required name="firm" autoComplete="organization" maxLength={160} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold">
        Business email
        <input required type="email" name="email" autoComplete="email" maxLength={254} className={inputClass} />
      </label>
      <button type="submit" className="rounded-lg bg-[#102a4e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173960]">
        Prepare demo email
      </button>
      {draftHref && (
        <div className="border-t border-slate-200 pt-4 text-sm">
          <p role="status">Your email draft is ready. Send it from your email app to submit the request.</p>
          <a href={draftHref} className="mt-2 inline-block font-semibold text-violet-800 underline underline-offset-2">
            Open demo email in your email app
          </a>
        </div>
      )}
      <p className="text-sm text-slate-700">
        You can also write directly to <a href={`mailto:${contactEmail}`} className="break-words underline underline-offset-2">{contactEmail}</a>.
      </p>
    </form>
  );
}
