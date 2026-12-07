import { Helmet } from 'react-helmet-async';
import { pageMeta, type PagePath } from '../seo/pages.js';

/**
 * ページの title・description・canonical・OGP。値は src/seo/pages.js にまとめてある。
 * ビルドのあとに scripts/prerender-meta.mjs が同じ値をページごとの HTML に書き込む（JS を実行しないクローラー向け）。
 * ここは JS が動いたあと（ページを移動したときなど）に <head> を同じ値にする。
 */
export default function SEO({ path }: { path: PagePath }) {
  const m = pageMeta(path);
  return (
    <Helmet>
      {/* 基本メタタグ */}
      <title>{m.title}</title>
      <meta name="description" content={m.description} />
      <meta name="keywords" content={m.keywords} />
      {m.robots && <meta name="robots" content={m.robots} />}

      {/* Canonical URL */}
      <link rel="canonical" href={m.url} />

      {/* OGP */}
      <meta property="og:site_name" content={m.siteName} />
      <meta property="og:title" content={m.ogTitle} />
      <meta property="og:description" content={m.description} />
      <meta property="og:type" content={m.ogType} />
      <meta property="og:url" content={m.url} />
      <meta property="og:image" content={m.ogImage} />
      <meta property="og:locale" content="ja_JP" />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={m.ogTitle} />
      <meta name="twitter:description" content={m.description} />
      <meta name="twitter:image" content={m.ogImage} />
    </Helmet>
  );
}
