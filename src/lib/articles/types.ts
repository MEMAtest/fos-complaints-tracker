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
  keyTakeaways: string[];
  chartTitle: string;
  chartSubtitle: string;
  chartUnit: string;
  chartData: ArticleChartPoint[];
  sections: ArticleSection[];
  relatedRoute: {
    href: string;
    label: string;
    helper: string;
  };
}
