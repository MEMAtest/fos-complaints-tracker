import { INITIAL_FILTERS } from '@/lib/fos/constants';
import type { FOSDashboardFilters } from '@/lib/fos/types';
import { getDashboardSnapshot, getRootCauseSnapshot } from '@/lib/fos/repository';
import { getComplaintOperationsSummary, getComplaintWorkspaceSettings, listBoardPackDefinitions, listBoardPackRuns, listComplaintAppendixArtifacts } from '@/lib/complaints/repository';
import type { BoardPackData, BoardPackPreview, BoardPackRequest, BoardPackSection, BoardPackTemplateKey } from './types';

const BOARD_PACK_TEMPLATES: Array<{ key: BoardPackTemplateKey; label: string; description: string }> = [
  { key: 'board', label: 'Board', description: 'Balanced board pack with outcomes, concentrations, operations, and appendix.' },
  { key: 'risk_committee', label: 'Risk Committee', description: 'Risk-focused pack with root-cause depth and operational posture.' },
  { key: 'exco', label: 'ExCo', description: 'Executive pack with concise narrative and management-action emphasis.' },
  { key: 'complaints_mi', label: 'Complaints MI', description: 'Operational MI pack with appendix and complaint-performance detail.' },
];

export async function getBoardPackPreview(input: Partial<BoardPackRequest>): Promise<BoardPackPreview> {
  const effectiveInput = resolveBoardPackInput(input);
  const filters = filtersFromBoardPackInput(effectiveInput);
  const dashboard = await getDashboardSnapshot(filters, { includeCases: false });
  const sections = buildBoardPackSections(effectiveInput, dashboard.firms.length);
  const complaintSummary = effectiveInput.includeOperationalComplaints === false ? null
    : await getComplaintOperationsSummary(filters.decisionDateFrom || null, filters.decisionDateTo || null);
  const recentRuns = await listBoardPackRuns(8);
  const savedDefinitions = await listBoardPackDefinitions(12);
  const settings = await getComplaintWorkspaceSettings();
  const appendix = effectiveInput.includeAppendix === false ? null
    : await listComplaintAppendixArtifacts(filters.decisionDateFrom || null, filters.decisionDateTo || null);

  return {
    success: true,
    sections,
    metrics: {
      totalCases: dashboard.overview.totalCases,
      upheldRate: dashboard.overview.upheldRate,
      ...(complaintSummary && {
        complaintsOpen: complaintSummary.open,
        overdueComplaints: complaintSummary.overdue,
        fosReferredCount: complaintSummary.referredToFos,
        openActions: complaintSummary.openActions,
        overdueActions: complaintSummary.overdueActions,
      }),
      ...(appendix && {
        appendixLetters: appendix.recentLetters.length,
        appendixEvidence: appendix.recentEvidence.length,
        appendixActions: appendix.recentActions.length,
      }),
    },
    branding: {
      organizationName: settings.organizationName,
      subtitle: settings.boardPackSubtitle,
    },
    templates: BOARD_PACK_TEMPLATES,
    savedDefinitions,
    recentRuns,
    scopeOptions: {
      firms: dashboard.filters.firms,
      products: dashboard.filters.products,
      outcomes: dashboard.filters.outcomes,
    },
  };
}

export async function buildBoardPackData(input: BoardPackRequest): Promise<BoardPackData> {
  const effectiveInput = resolveBoardPackInput(input);
  const filters = filtersFromBoardPackInput(effectiveInput);
  const dashboard = await getDashboardSnapshot(filters, { includeCases: false });
  const sections = buildBoardPackSections(effectiveInput, dashboard.firms.length);
  const rootCauseSnapshot = effectiveInput.includeRootCauseDeepDive ? await getRootCauseSnapshot(filters) : null;
  const complaintSummary = effectiveInput.includeOperationalComplaints === false ? null
    : await getComplaintOperationsSummary(filters.decisionDateFrom || null, filters.decisionDateTo || null);
  const settings = await getComplaintWorkspaceSettings();
  const appendix = effectiveInput.includeAppendix === false ? null
    : await listComplaintAppendixArtifacts(filters.decisionDateFrom || null, filters.decisionDateTo || null);

  const topFirms = dashboard.firms.slice(0, 8).map((firm) => ({
    firm: firm.firm,
    total: firm.total,
    upheldRate: firm.upheldRate,
    notUpheldRate: firm.notUpheldRate,
  }));

  const topProducts = dashboard.products.slice(0, 8).map((product) => ({
    product: product.product,
    total: product.total,
    upheldRate: product.upheldRate,
  }));

  const topRootCauses = (rootCauseSnapshot?.frequency ?? [])
    .slice(0, 8)
    .map((row) => ({ label: row.label, count: row.count }));

  const trends = dashboard.trends.map((trend) => ({
    year: trend.year,
    total: trend.total,
    upheld: trend.upheld,
    notUpheld: trend.notUpheld,
  }));

  const periodLabel = buildPeriodLabel(filters.decisionDateFrom, filters.decisionDateTo);

  return {
    title: effectiveInput.title || 'FOS Complaints Board Pack',
    generatedAt: new Date().toISOString(),
    dataThrough: dashboard.overview.latestDecisionDate,
    sourceUrl: 'https://www.financial-ombudsman.org.uk/businesses/resolving-complaint/ombudsman-decisions',
    regulatoryDisclaimer: 'Decision-support material only. Historical FOS decisions are fact-specific and do not replace legal, compliance, or independent reviewer judgement.',
    periodLabel,
    branding: {
      organizationName: settings.organizationName,
      subtitle: settings.boardPackSubtitle,
      complaintsTeamName: settings.complaintsTeamName,
      complaintsEmail: settings.complaintsEmail,
      complaintsPhone: settings.complaintsPhone,
      complaintsAddress: settings.complaintsAddress,
    },
    summary: {
      totalCases: dashboard.overview.totalCases,
      upheldRate: dashboard.overview.upheldRate,
      notUpheldRate: dashboard.overview.notUpheldRate,
      totalComplaints: complaintSummary?.total ?? 0,
      openComplaints: complaintSummary?.open ?? 0,
      overdueComplaints: complaintSummary?.overdue ?? 0,
      referredToFos: complaintSummary?.referredToFos ?? 0,
      openActions: complaintSummary?.openActions ?? 0,
      overdueActions: complaintSummary?.overdueActions ?? 0,
    },
    topFirms,
    topProducts,
    topRootCauses,
    trends,
    boardNotes: {
      executiveSummaryNote: sanitizeText(effectiveInput.executiveSummaryNote),
      boardFocusNote: sanitizeText(effectiveInput.boardFocusNote),
      actionSummaryNote: sanitizeText(effectiveInput.actionSummaryNote),
    },
    appendix: {
      recentLetters: appendix?.recentLetters ?? [],
      recentEvidence: appendix?.recentEvidence ?? [],
      recentActions: appendix?.recentActions ?? [],
      overdueComplaints: appendix?.overdueComplaints ?? [],
      lateReferralText: lateReferralPolicyText(settings),
    },
    sections,
  };
}

export function getBoardPackTemplates() {
  return BOARD_PACK_TEMPLATES;
}

export function buildBoardPackSections(input: Partial<BoardPackRequest>, firmCount: number): BoardPackSection[] {
  return [
    { key: 'cover', title: 'Cover & scope', status: 'included' },
    { key: 'executive_summary', title: 'Executive summary', status: 'included' },
    { key: 'outcomes', title: 'Outcome and trend overview', status: 'included' },
    { key: 'root_causes', title: 'Root causes and precedents', status: input.includeRootCauseDeepDive === false ? 'excluded' : 'included' },
    { key: 'concentration', title: 'Firm and product concentration', status: 'included' },
    { key: 'operations', title: 'Operational complaints health', status: input.includeOperationalComplaints === false ? 'excluded' : 'included' },
    { key: 'comparison', title: 'Firm comparison', status: input.includeComparison && firmCount > 1 ? 'included' : 'excluded' },
    { key: 'actions', title: 'Management actions', status: 'included' },
    { key: 'appendix', title: 'Appendix', status: input.includeAppendix === false ? 'excluded' : 'included' },
  ];
}

function resolveBoardPackInput(input: Partial<BoardPackRequest>): Partial<BoardPackRequest> {
  const templateDefaults = getTemplateDefaults(normalizeTemplateKey(input.templateKey));
  return {
    ...templateDefaults,
    ...input,
    templateKey: normalizeTemplateKey(input.templateKey) || templateDefaults.templateKey || null,
  };
}

function filtersFromBoardPackInput(input: Partial<BoardPackRequest>): FOSDashboardFilters {
  return {
    ...INITIAL_FILTERS,
    decisionDateFrom: normalizeDate(input.dateFrom),
    decisionDateTo: normalizeDate(input.dateTo),
    firms: Array.isArray(input.firms) ? input.firms.filter(Boolean) : [],
    products: Array.isArray(input.products) ? input.products.filter(Boolean) : [],
    outcomes: Array.isArray(input.outcomes) ? input.outcomes.filter(Boolean) as FOSDashboardFilters['outcomes'] : [],
    pageSize: 25,
  };
}

function normalizeDate(value?: string): string | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const parsed = new Date(value);
  if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value) return value;
}

function buildPeriodLabel(dateFrom?: string, dateTo?: string): string {
  if (dateFrom && dateTo) {
    return `${dateFrom} to ${dateTo}`;
  }
  if (dateFrom) return `From ${dateFrom}`;
  if (dateTo) return `Through ${dateTo}`;
  return 'All available data';
}

function sanitizeText(value?: string | null): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text ? text : null;
}

function normalizeTemplateKey(value?: BoardPackTemplateKey | null): BoardPackTemplateKey | null {
  switch (value) {
    case 'board':
    case 'risk_committee':
    case 'exco':
    case 'complaints_mi':
      return value;
    default:
      return null;
  }
}

function getTemplateDefaults(templateKey: BoardPackTemplateKey | null): Partial<BoardPackRequest> {
  switch (templateKey) {
    case 'risk_committee':
      return {
        templateKey,
        title: 'Risk Committee Complaints Pack',
        includeOperationalComplaints: true,
        includeComparison: false,
        includeRootCauseDeepDive: true,
        includeAppendix: true,
      };
    case 'exco':
      return {
        templateKey,
        title: 'Executive Complaints Pack',
        includeOperationalComplaints: true,
        includeComparison: true,
        includeRootCauseDeepDive: false,
        includeAppendix: true,
      };
    case 'complaints_mi':
      return {
        templateKey,
        title: 'Complaints MI Pack',
        includeOperationalComplaints: true,
        includeComparison: false,
        includeRootCauseDeepDive: true,
        includeAppendix: true,
      };
    case 'board':
    default:
      return {
        templateKey: templateKey || 'board',
        title: 'FOS Complaints Board Pack',
        includeOperationalComplaints: true,
        includeComparison: true,
        includeRootCauseDeepDive: true,
        includeAppendix: true,
      };
  }
}

function lateReferralPolicyText(settings: Awaited<ReturnType<typeof getComplaintWorkspaceSettings>>): string {
  switch (settings.lateReferralPosition) {
    case 'consent':
      return 'Configured policy: the organisation consents to the Ombudsman considering complaints referred outside the normal time limit.';
    case 'do_not_consent':
      return 'Configured policy: the organisation does not usually consent to the Ombudsman considering complaints referred outside the normal time limit unless an individual-case decision is made.';
    case 'custom':
      return settings.lateReferralCustomText || 'Configured policy: custom late-referral wording has been set for complaint correspondence.';
    case 'review_required':
    default:
      return settings.lateReferralCustomText || 'Configured policy: late-referral wording remains subject to manual review before issue.';
  }
}
