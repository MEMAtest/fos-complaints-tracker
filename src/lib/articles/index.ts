import { ARTICLES_PART_1 } from './articles-part1';
import { ARTICLES_PART_2 } from './articles-part2';
import type { ArticleCategory, EditorialArticle } from './types';

export type { ArticleCategory, ArticleFormat, ArticleChartPoint, ArticleSection, EditorialArticle } from './types';

export const ALL_ARTICLES: EditorialArticle[] = [...ARTICLES_PART_1, ...ARTICLES_PART_2];

export const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'Claims Handling',
  'CMCs & Fees',
  'Banking & Fraud',
  'Motor & Lending',
  'Consumer Duty',
  'Board Governance',
];

export function getArticleBySlug(slug: string): EditorialArticle | undefined {
  return ALL_ARTICLES.find((article) => article.slug === slug);
}

export function getRelatedArticles(article: EditorialArticle, limit = 3): EditorialArticle[] {
  const sameCategory = ALL_ARTICLES.filter((a) => a.slug !== article.slug && a.category === article.category);
  const others = ALL_ARTICLES.filter((a) => a.slug !== article.slug && a.category !== article.category);
  return [...sameCategory, ...others].slice(0, limit);
}
