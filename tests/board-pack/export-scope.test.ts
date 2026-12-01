import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { buildBoardPackPdf } from '../../src/lib/board-pack/build-board-pack-pdf';
import { buildBoardPackPptx } from '../../src/lib/board-pack/build-board-pack-pptx';
import type { BoardPackData } from '../../src/lib/board-pack/types';
import { INITIAL_FILTERS } from '../../src/lib/fos/constants';
import { buildWhereClause, hasActiveScopeFilters } from '../../src/lib/fos/repo-helpers';

const require = createRequire(import.meta.url);
const parsePdf: (file: Buffer, options: Record<string, never>) => Promise<{ text: string }> =
  require('pdf-parse/lib/pdf-parse.js');

function report(showOperations: boolean): BoardPackData {
  return {
    title: 'Board pack test',
    generatedAt: '2026-01-01T00:00:00Z',
    dataThrough: '2025-06-04',
    sourceUrl: 'https://example.invalid',
    regulatoryDisclaimer: 'Test fixture.',
    periodLabel: '2025-06-04 to 2025-06-04',
    branding: {
      organizationName: 'Test organisation',
      subtitle: null,
      complaintsTeamName: 'Test team',
      complaintsEmail: null,
      complaintsPhone: null,
      complaintsAddress: null,
    },
    summary: {
      totalCases: 10,
      upheldRate: 30,
      notUpheldRate: 60,
      totalComplaints: 15231,
      openComplaints: 15230,
      overdueComplaints: 15229,
      referredToFos: 15228,
      openActions: 2,
      overdueActions: 1,
    },
    topFirms: [
      { firm: 'Test firm A', total: 7, upheldRate: 30, notUpheldRate: 60 },
      { firm: 'Test firm B', total: 3, upheldRate: 25, notUpheldRate: 50 },
    ],
    topProducts: [],
    topRootCauses: [{ label: 'Test root cause', count: 3 }],
    trends: [{ year: 2025, total: 10, upheld: 3, notUpheld: 6 }],
    boardNotes: { executiveSummaryNote: null, boardFocusNote: null, actionSummaryNote: null },
    appendix: { recentLetters: [], recentEvidence: [], recentActions: [], overdueComplaints: [], lateReferralText: '' },
    sections: [
      { key: 'operations', title: 'Operational complaints health', status: showOperations ? 'included' : 'excluded' },
      { key: 'comparison', title: 'Firm comparison', status: showOperations ? 'included' : 'excluded' },
      { key: 'root_causes', title: 'Root causes and precedents', status: showOperations ? 'included' : 'excluded' },
    ],
  };
}

test('PDF and PowerPoint honour the optional operational, comparison and root cause sections', async () => {
  for (const showOperations of [true, false]) {
    const data = report(showOperations);
    const [pdf, deck] = await Promise.all([buildBoardPackPdf(data), buildBoardPackPptx(data)]);
    const pdfText = (await parsePdf(Buffer.from(pdf), {})).text;
    const slideText = Object.entries(unzipSync(new Uint8Array(deck)))
      .filter(([filename]) => /^ppt\/slides\/slide\d+\.xml$/.test(filename))
      .map(([, text]) => strFromU8(text))
      .join('\n');
    for (const document of [pdfText, slideText]) {
      assert.ok(document.includes('Board pack test'));
      assert.equal(document.includes('Operational posture'), showOperations);
      assert.equal(document.includes('15,230'), showOperations);
      assert.equal(document.includes('15,229'), showOperations);
      assert.equal(document.includes('Two firms with the most published decisions'), showOperations);
      assert.equal(document.includes('Test root cause'), showOperations);
    }
  }
});

test('report dates are inclusive and compose with the other evidence filters', () => {
  const filters = {
    ...INITIAL_FILTERS,
    decisionDateFrom: '2025-06-04',
    decisionDateTo: '2025-06-04',
    firms: ['Test firm'],
  };
  const built = buildWhereClause(filters, 'd', 1);
  assert.ok(hasActiveScopeFilters({ ...filters, firms: [] }));
  assert.match(built.whereSql, /d\.decision_date >= \$1::DATE/);
  assert.match(built.whereSql, /d\.decision_date <= \$2::DATE/);
  assert.deepEqual(built.params, ['2025-06-04', '2025-06-04', ['Test firm']]);
});
