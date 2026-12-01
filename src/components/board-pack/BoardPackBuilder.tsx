'use client';

import { useEffect, useMemo, useState } from 'react';
import { Bookmark, FileText, Loader2, Presentation, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ComplaintWorkspaceSettingsPanel } from '@/components/complaints/ComplaintWorkspaceSettingsPanel';
import type { BoardPackDefinition, BoardPackPreview, BoardPackRequest, BoardPackTemplateKey } from '@/lib/board-pack/types';
import { formatDateTime, formatNumber } from '@/lib/utils';
import { trackOwnedEvent } from '@/lib/analytics/public-events';
import { useAuth } from '@/components/auth/auth-provider';

const DEFAULT_FROM = new Date(new Date().getUTCFullYear(), 0, 1).toISOString().slice(0, 10);
const DEFAULT_TO = new Date().toISOString().slice(0, 10);

export function BoardPackBuilder() {
  const { can } = useAuth();
  const canGenerate = can('manager');
  const [form, setForm] = useState<Omit<BoardPackRequest, 'format'>>({
    title: 'FOS Complaints Board Pack',
    templateKey: 'board',
    dateFrom: DEFAULT_FROM,
    dateTo: DEFAULT_TO,
    firms: [],
    products: [],
    outcomes: [],
    includeOperationalComplaints: true,
    includeComparison: true,
    includeRootCauseDeepDive: true,
    includeAppendix: true,
    executiveSummaryNote: '',
    boardFocusNote: '',
    actionSummaryNote: '',
  });
  const [preview, setPreview] = useState<BoardPackPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [downloading, setDownloading] = useState<'pdf' | 'pptx' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [definitionName, setDefinitionName] = useState('');
  const [savingDefinition, setSavingDefinition] = useState(false);
  const [deletingDefinitionId, setDeletingDefinitionId] = useState<string | null>(null);

  const previewParams = useMemo(() => {
    const params = new URLSearchParams();
    params.set('title', form.title);
    params.set('templateKey', form.templateKey || '');
    params.set('dateFrom', form.dateFrom);
    params.set('dateTo', form.dateTo);
    params.set('includeOperationalComplaints', String(form.includeOperationalComplaints));
    params.set('includeComparison', String(form.includeComparison));
    params.set('includeRootCauseDeepDive', String(form.includeRootCauseDeepDive));
    params.set('includeAppendix', String(form.includeAppendix));
    form.firms.forEach((value) => params.append('firm', value));
    form.products.forEach((value) => params.append('product', value));
    form.outcomes.forEach((value) => params.append('outcome', value));
    return params.toString();
  }, [form]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPreview() {
      setLoadingPreview(true);
      try {
        const response = await fetch(`/api/fos/board-pack?${previewParams}`, { signal: controller.signal });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(payload.error || 'Failed to build board pack preview.');
        }
        if (!controller.signal.aborted) {
          setPreview(payload);
          setDefinitionName((current) => current.trim() ? current : `${payload.branding.organizationName} ${form.title}`.trim());
        }
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error instanceof Error ? error.message : 'Failed to build board pack preview.');
      } finally {
        if (!controller.signal.aborted) setLoadingPreview(false);
      }
    }
    const timer = window.setTimeout(() => void loadPreview(), 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [form.title, previewParams]);

  async function download(format: 'pdf' | 'pptx') {
    setDownloading(format);
    setMessage(null);
    try {
      const response = await fetch('/api/fos/board-pack/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, format }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || 'Failed to generate board pack.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${slugify(form.title)}.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
      trackOwnedEvent('download_completed', { format, report: 'board_pack' });
      setMessage(`Generated ${format.toUpperCase()} board pack successfully.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to generate board pack.');
    } finally {
      setDownloading(null);
    }
  }

  async function saveDefinition() {
    if (!definitionName.trim()) return;
    setSavingDefinition(true);
    setMessage(null);
    try {
      const response = await fetch('/api/fos/board-pack/definitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: definitionName,
          templateKey: form.templateKey,
          request: form,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to save board pack definition.');
      }
      setPreview((current) => current ? { ...current, savedDefinitions: [payload.definition, ...current.savedDefinitions.filter((item) => item.id !== payload.definition.id)] } : current);
      setMessage('Saved board pack definition.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to save board pack definition.');
    } finally {
      setSavingDefinition(false);
    }
  }

  async function deleteDefinition(definitionId: string) {
    setDeletingDefinitionId(definitionId);
    setMessage(null);
    try {
      const response = await fetch(`/api/fos/board-pack/definitions/${definitionId}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to delete board pack definition.');
      }
      setPreview((current) => current ? { ...current, savedDefinitions: current.savedDefinitions.filter((item) => item.id !== definitionId) } : current);
      setMessage('Deleted board pack definition.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Failed to delete board pack definition.');
    } finally {
      setDeletingDefinitionId(null);
    }
  }

  function applyTemplate(templateKey: BoardPackTemplateKey) {
    setForm((current) => ({
      ...current,
      ...templateDefaults(templateKey),
      templateKey,
    }));
  }

  function loadDefinition(definition: BoardPackDefinition) {
    setForm(definition.request);
    setDefinitionName(definition.name);
    setMessage(`Loaded saved definition: ${definition.name}`);
  }

  return (
    <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-5 px-4 py-5 md:px-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Board Pack Builder</h1>
          <p className="mt-1 text-sm text-slate-600">Choose a reporting period, preview the figures and export a PDF or PowerPoint.</p>
        </div>
        {canGenerate ? <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="gap-2" onClick={() => void download('pdf')} disabled={downloading !== null}>
            {downloading === 'pdf' ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} PDF pack
          </Button>
          <Button className="gap-2 bg-teal-800 hover:bg-teal-900" onClick={() => void download('pptx')} disabled={downloading !== null}>
            {downloading === 'pptx' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Presentation className="h-4 w-4" />} PPTX deck
          </Button>
        </div> : null}
      </section>

      {message ? (
        <div role="status" className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-sm">{message}</div>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader className="p-4"><CardTitle className="text-base">Board pack scope</CardTitle></CardHeader>
          <CardContent className="grid min-w-0 gap-3 p-4 pt-0 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Template</span>
              <select data-testid="board-pack-template" value={form.templateKey || 'board'} onChange={(event) => applyTemplate(event.target.value as BoardPackTemplateKey)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm">
                {(preview?.templates || []).map((template) => (
                  <option key={template.key} value={template.key}>{template.label}</option>
                ))}
              </select>
              <p className="text-xs text-slate-500">{(preview?.templates || []).find((template) => template.key === form.templateKey)?.description}</p>
            </label>
            <Field label="Title" wide value={form.title} onChange={(value) => setForm((current) => ({ ...current, title: value }))} />
            <Field label="Date from" type="date" value={form.dateFrom} onChange={(value) => setForm((current) => ({ ...current, dateFrom: value }))} />
            <Field label="Date to" type="date" value={form.dateTo} onChange={(value) => setForm((current) => ({ ...current, dateTo: value }))} />
            <p className="text-xs text-slate-600 sm:col-span-2">Published decisions use the decision date. Workspace complaints use the date received.</p>
            <ScopeSelect label="Firms" values={form.firms} options={preview?.scopeOptions.firms || []} onChange={(firms) => setForm((current) => ({ ...current, firms }))} />
            <ScopeSelect label="Products" values={form.products} options={preview?.scopeOptions.products || []} onChange={(products) => setForm((current) => ({ ...current, products }))} />
            <ScopeSelect label="Outcomes" values={form.outcomes} options={preview?.scopeOptions.outcomes || ['upheld', 'not_upheld', 'partially_upheld', 'settled', 'not_settled', 'unknown']} onChange={(outcomes) => setForm((current) => ({ ...current, outcomes }))} />
            {canGenerate ? <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Definition name</span>
              <div className="flex gap-2">
                <input data-testid="board-pack-definition-name" value={definitionName} onChange={(event) => setDefinitionName(event.target.value)} className="min-w-0 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <Button data-testid="board-pack-save-definition" type="button" variant="outline" className="gap-2" onClick={() => void saveDefinition()} disabled={savingDefinition || !definitionName.trim()}>
                  {savingDefinition ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save
                </Button>
              </div>
            </label> : null}
            <details className="rounded-xl border border-slate-200 sm:col-span-2">
              <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-800">
                Sections and report notes
              </summary>
              <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2">
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Executive summary note</span>
                  <textarea rows={2} value={form.executiveSummaryNote || ''} onChange={(event) => setForm((current) => ({ ...current, executiveSummaryNote: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Board focus note</span>
                  <textarea rows={2} value={form.boardFocusNote || ''} onChange={(event) => setForm((current) => ({ ...current, boardFocusNote: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Action summary note</span>
                  <textarea rows={2} value={form.actionSummaryNote || ''} onChange={(event) => setForm((current) => ({ ...current, actionSummaryNote: event.target.value }))} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </label>
                <Toggle label="Include operational complaints section" checked={form.includeOperationalComplaints} onChange={(checked) => setForm((current) => ({ ...current, includeOperationalComplaints: checked }))} />
                <Toggle label="Compare the two firms with most decisions in scope" checked={form.includeComparison} onChange={(checked) => setForm((current) => ({ ...current, includeComparison: checked }))} />
                <Toggle label="Include root-cause deep dive" checked={form.includeRootCauseDeepDive} onChange={(checked) => setForm((current) => ({ ...current, includeRootCauseDeepDive: checked }))} />
                <Toggle label="Include appendix" checked={form.includeAppendix} onChange={(checked) => setForm((current) => ({ ...current, includeAppendix: checked }))} />
              </div>
            </details>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4"><CardTitle className="text-base">Preview</CardTitle></CardHeader>
          <CardContent className="space-y-3 p-4 pt-0" aria-busy={loadingPreview}>
            {loadingPreview ? (
              <div className="flex items-center justify-center gap-2 py-5 text-sm text-slate-600"><Loader2 className="h-4 w-4 animate-spin" /> Updating preview</div>
            ) : preview ? (
              <>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <p className="font-semibold text-slate-900">{preview.branding.organizationName}</p>
                  <p className="mt-1">{preview.branding.subtitle || 'Board-ready complaints and ombudsman intelligence pack'}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 xl:grid-cols-3">
                  <SummaryCard label="FOS cases" value={formatNumber(preview.metrics.totalCases)} />
                  <SummaryCard label="Upheld rate" value={`${preview.metrics.upheldRate.toFixed(1)}%`} />
                  {form.includeOperationalComplaints && preview.metrics.complaintsOpen !== undefined ? (
                    <>
                      <SummaryCard label="Open complaints" value={formatNumber(preview.metrics.complaintsOpen)} />
                      <SummaryCard label="Overdue complaints" alert value={formatNumber(preview.metrics.overdueComplaints ?? 0)} />
                      <SummaryCard label="Open actions" value={formatNumber(preview.metrics.openActions ?? 0)} />
                      <SummaryCard label="Overdue actions" alert value={formatNumber(preview.metrics.overdueActions ?? 0)} />
                      <SummaryCard label="FOS referred" value={formatNumber(preview.metrics.fosReferredCount ?? 0)} />
                    </>
                  ) : null}
                  {form.includeAppendix && preview.metrics.appendixLetters !== undefined ? (
                    <>
                      <SummaryCard label="Appendix letters" value={formatNumber(preview.metrics.appendixLetters)} />
                      <SummaryCard label="Appendix evidence" value={formatNumber(preview.metrics.appendixEvidence ?? 0)} />
                      <SummaryCard label="Appendix actions" value={formatNumber(preview.metrics.appendixActions ?? 0)} />
                    </>
                  ) : null}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">Included sections</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {preview.sections.filter((section) => section.status === 'included').map((section) => (
                      <span key={section.key} className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">
                        {section.title}
                      </span>
                    ))}
                  </div>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="p-4"><CardTitle className="text-base">Saved definitions</CardTitle></CardHeader>
          <CardContent className="space-y-3 p-4 pt-0" data-testid="board-pack-definitions">
            {(preview?.savedDefinitions || []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">No saved board-pack definitions yet.</p>
            ) : (
              preview?.savedDefinitions.map((definition) => (
                <div key={definition.id} data-testid="board-pack-definition-card" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{definition.name}</p>
                    <p className="text-xs text-slate-500">{definition.templateKey ? definition.templateKey.replace(/_/g, ' ') : 'custom'} · updated {formatDateTime(definition.updatedAt)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="gap-2" onClick={() => loadDefinition(definition)}>
                      <Bookmark className="h-3.5 w-3.5" /> Load
                    </Button>
                    {canGenerate ? <Button size="sm" variant="outline" className="gap-2" onClick={() => void deleteDefinition(definition.id)} disabled={deletingDefinitionId === definition.id}>
                      {deletingDefinitionId === definition.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      Delete
                    </Button> : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-4"><CardTitle className="text-base">Recent generated packs</CardTitle></CardHeader>
          <CardContent className="space-y-3 p-4 pt-0">
            {(preview?.recentRuns || []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">No board packs have been generated yet.</p>
            ) : (
              preview?.recentRuns.map((run) => (
                <div key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 px-4 py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{run.title}</p>
                    <p className="text-xs text-slate-500">{formatDateTime(run.createdAt)}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded-full bg-slate-100 px-2 py-1">{run.format.toUpperCase()}</span>
                    <span className={`rounded-full px-2 py-1 ${run.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>{run.status}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <details className="rounded-xl border border-slate-200 bg-white">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-800">Brand and correspondence policy</summary>
        <div className="border-t border-slate-100 p-3">
          <ComplaintWorkspaceSettingsPanel compact />
        </div>
      </details>
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', wide = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; wide?: boolean }) {
  return (
    <label className={wide ? "space-y-1 sm:col-span-2" : "min-w-0 space-y-1"}>
      <span className="text-xs font-semibold uppercase tracking-[0.10em] text-slate-600">{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
    </label>
  );
}

function ScopeSelect({ label, values, options, onChange }: { label: string; values: string[]; options: string[]; onChange: (values: string[]) => void }) {
  const choices = Array.from(new Set([...options, ...values]));
  return (
    <details className="rounded-xl border border-slate-200 sm:col-span-2">
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-800">
        {label} <span className="ml-1 text-xs font-normal text-slate-600">{values.length ? `${values.length} selected` : 'All'}</span>
      </summary>
      <div role="group" aria-label={`${label} scope`} className="max-h-40 space-y-2 overflow-auto border-t border-slate-100 p-3 text-sm">
        {values.length > 0 && <button type="button" className="font-semibold text-teal-800 hover:underline" onClick={() => onChange([])}>Clear {label.toLowerCase()}</button>}
        {choices.map((option) => (
          <label key={option} className="flex items-start gap-2">
            <input className="mt-1 accent-teal-800" type="checkbox" checked={values.includes(option)} onChange={(event) => onChange(event.target.checked ? [...values, option] : values.filter((value) => value !== option))} />
            <span className="break-words">{option.replace(/_/g, ' ')}</span>
          </label>
        ))}
        {choices.length === 0 && <p className="text-slate-600">No options available.</p>}
      </div>
    </details>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function SummaryCard({ label, value, alert = false }: { label: string; value: string; alert?: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2 ${alert && value !== '0' ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-slate-200 bg-slate-50 text-slate-900'}`}>
      <p className="text-xs font-medium">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function slugify(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'board-pack';
}

function templateDefaults(templateKey: BoardPackTemplateKey): Partial<Omit<BoardPackRequest, 'format'>> {
  switch (templateKey) {
    case 'risk_committee':
      return {
        title: 'Risk Committee Complaints Pack',
        includeComparison: false,
        includeRootCauseDeepDive: true,
        includeOperationalComplaints: true,
        includeAppendix: true,
      };
    case 'exco':
      return {
        title: 'Executive Complaints Pack',
        includeComparison: true,
        includeRootCauseDeepDive: false,
        includeOperationalComplaints: true,
        includeAppendix: true,
      };
    case 'complaints_mi':
      return {
        title: 'Complaints MI Pack',
        includeComparison: false,
        includeRootCauseDeepDive: true,
        includeOperationalComplaints: true,
        includeAppendix: true,
      };
    case 'board':
    default:
      return {
        title: 'FOS Complaints Board Pack',
        includeComparison: true,
        includeRootCauseDeepDive: true,
        includeOperationalComplaints: true,
        includeAppendix: true,
      };
  }
}
