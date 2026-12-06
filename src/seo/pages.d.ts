/* pages.js の型（pages.js は Node のスクリプトからも読むので、型を付けない JS で書いている） */

export declare const SITE: {
  name: string;
  url: string;
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
};

export type PagePath = '/' | '/ai-future' | '/identity' | '/privacy' | '/security' | '/contact' | '/terms';

export declare const PAGES: Record<PagePath, { title?: string; description?: string }>;

export interface PageMeta {
  title: string;
  description: string;
  keywords: string;
  siteName: string;
  ogTitle: string;
  ogType: string;
  ogImage: string;
  /** canonical と og:url */
  url: string;
}

export declare function pageMeta(path: PagePath): PageMeta;
