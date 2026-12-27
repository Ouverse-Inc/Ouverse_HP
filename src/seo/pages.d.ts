/* pages.js の型（pages.js は Node のスクリプトからも読むので、型を付けない JS で書いている） */

export declare const SITE: {
  name: string;
  url: string;
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
};

export type PagePath = '/' | '/ai-future' | '/identity' | '/privacy' | '/security' | '/contact' | '/terms' | '/sns-privacy' | '/dx-map';

export declare const PAGES: Record<PagePath, { title?: string; description?: string; robots?: string }>;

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
  /** robots の meta の値（"noindex" など）。無いページは null で、meta を出さない */
  robots: string | null;
}

export declare function pageMeta(path: PagePath): PageMeta;
