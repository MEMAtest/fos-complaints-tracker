export type ArticleCategory =
  | 'Claims Handling'
  | 'CMCs & Fees'
  | 'Banking & Fraud'
  | 'Motor & Lending'
  | 'Consumer Duty'
  | 'Board Governance';

export type ArticleFormat =
  | 'Lead Briefing'
  | 'Deep Dive'
  | 'Regulatory Guide'
  | 'Data Study'
  | 'Playbook';

export interface ArticleChartPoint {
  label: string;
  value: number;
  unit?: string;
}

export interface ArticleSection {
  heading: string;
  paragraphs: string[];
}

export interface ArticleWorkedExample {
  title: string;
  scenario: string;
  ombudsmanView: string;
  firmTakeaway: string;
}

export interface ArticleActionItem {
  owner: string;
  action: string;
  timeframe: string;
}

export interface EditorialArticle {
  slug: string;
  issueNumber: string;
  title: string;
  subtitle: string;
  excerpt: string;
  category: ArticleCategory;
  format: ArticleFormat;
  readMinutes: number;
  publishedAt: string;
  author: string;
  authorRole: string;
  coverImage: string;
  coverAlt: string;
  featured?: boolean;
  editorsPick?: boolean;
  caseQuery: string;
  rulesCited: string[];
  keyTakeaways: string[];
  chartTitle: string;
  chartSubtitle: string;
  chartUnit: string;
  chartData: ArticleChartPoint[];
  sections: ArticleSection[];
  workedExample: ArticleWorkedExample;
  actionChecklist: ArticleActionItem[];
  relatedRoute: {
    href: string;
    label: string;
    helper: string;
  };
}
