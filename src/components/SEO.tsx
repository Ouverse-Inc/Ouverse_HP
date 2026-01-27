import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  ogType?: string;
  twitterCard?: 'summary' | 'summary_large_image';
  canonical?: string;
}

const defaultMeta = {
  siteName: '株式会社オウバース',
  title: '株式会社オウバース | AIという新たな戦力を、その現場に。',
  description: 'AIを活用したチャットボット開発や電話自動応答システムで、企業のDXを推進。業務効率化・自動化の導入支援から運用まで、株式会社オウバースがサポートします。',
  keywords: 'AI, DX, 業務自動化, チャットボット, 電話自動応答, 業務効率化, AI導入支援, DX推進, オウバース',
  ogImage: 'https://ouverse.co.jp/ogp.png',
  siteUrl: 'https://ouverse.co.jp',
};

export default function SEO({
  title,
  description = defaultMeta.description,
  keywords = defaultMeta.keywords,
  ogTitle,
  ogDescription,
  ogImage = defaultMeta.ogImage,
  ogUrl,
  ogType = 'website',
  twitterCard = 'summary_large_image',
  canonical,
}: SEOProps) {
  const pageTitle = title
    ? `${title} | ${defaultMeta.siteName}`
    : defaultMeta.title;

  const finalOgTitle = ogTitle || title || defaultMeta.title;
  const finalOgDescription = ogDescription || description;
  const finalOgUrl = ogUrl || canonical || defaultMeta.siteUrl;
  const finalCanonical = canonical || defaultMeta.siteUrl;

  return (
    <Helmet>
      {/* 基本メタタグ */}
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />

      {/* Canonical URL */}
      <link rel="canonical" href={finalCanonical} />

      {/* OGP */}
      <meta property="og:site_name" content={defaultMeta.siteName} />
      <meta property="og:title" content={finalOgTitle} />
      <meta property="og:description" content={finalOgDescription} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={finalOgUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:locale" content="ja_JP" />

      {/* Twitter Cards */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={finalOgTitle} />
      <meta name="twitter:description" content={finalOgDescription} />
      <meta name="twitter:image" content={ogImage} />

      {/* その他 */}
      <meta name="theme-color" content="#42ea95" />
    </Helmet>
  );
}
