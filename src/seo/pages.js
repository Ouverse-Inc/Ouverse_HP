/* =====================================================================
   ページごとの title・description・canonical・OGP（値はここ 1 か所にまとめる）
   - src/components/SEO.tsx: JS が動いたあと、<head> の値を各ページのものにする（react-helmet-async）。
   - scripts/prerender-meta.mjs: ビルドのあと、ページごとの HTML（build/ai-future.html など）に同じ値を書き込む。
     JS を実行しないクローラー（Facebook・X・LINE など）は、この HTML の値を読む。
   Node（ビルドのスクリプト）でもそのまま読めるように、型を付けない JS で書く（型は pages.d.ts）。
   ページを足したら、ここと App.tsx のルートと public/_redirects と public/sitemap.xml を足す。
   ===================================================================== */

export const SITE = {
  name: '株式会社オウバース',
  url: 'https://ouverse.co.jp',
  title: '株式会社オウバース | AIという新たな戦力を、その現場に。',
  description: 'AIを活用したチャットボット開発や電話自動応答システムで、企業のDXを推進。業務効率化・自動化の導入支援から運用まで、株式会社オウバースがサポートします。',
  keywords: 'AI, DX, 業務自動化, チャットボット, 電話自動応答, 業務効率化, AI導入支援, DX推進, オウバース',
  ogImage: 'https://ouverse.co.jp/ogp.png',
};

/** パス → そのページの題（「| 株式会社オウバース」は付けない）と説明、検索に載せないページは robots。トップは SITE の値を使う */
export const PAGES = {
  '/': {},
  '/ai-future': {
    title: '地域産業の未来とAIという選択肢',
    description: '人手不足、後継者問題、デジタル化の遅れ。地域産業が直面する課題に、AIという新たな選択肢を。株式会社オウバースが提案する未来のカタチ。',
  },
  '/identity': {
    title: '企業理念・ビジョン',
    description: '株式会社オウバースの企業理念とビジョン。ミッション・ビジョン・バリューをご紹介します。',
  },
  '/privacy': {
    title: 'プライバシーポリシー',
    description: '株式会社オウバースのプライバシーポリシー。お客様の個人情報の取り扱いについて定めています。',
  },
  '/security': {
    title: '情報セキュリティ基本方針',
    description: '株式会社オウバースの情報セキュリティ基本方針。お客様の大切な情報資産を守るための取り組みについて説明しています。',
  },
  '/contact': {
    title: 'お問い合わせ',
    description: '株式会社オウバースへのお問い合わせ。ご相談やお見積もりなど、メールでお気軽にお問い合わせください。',
  },
  '/terms': {
    title: 'Ouverse SNS Studio 利用規約',
    description: 'SNS 運用の道具「Ouverse SNS Studio」を使うときの条件を定めています。',
  },
  '/sns-privacy': {
    title: 'Ouverse SNS Studio プライバシーポリシー',
    description: 'SNS 運用の道具「Ouverse SNS Studio」で扱う情報（利用者・運用先・Instagram・Canva の情報）の取り扱いについて定めています。',
  },
  // 仮の版の間は検索に載せない（robots）。public/sitemap.xml とナビにも足さない
  '/dx-map': {
    title: '中小企業DXマップ',
    description: '業種を選ぶと、業務ごとにどんなシステムで楽になるかを、触れる画面の例で見られます。費用と期間の目安も載せています。',
    robots: 'noindex',
  },
};

/** <head> に入れる値。title はタブの題（「題 | 株式会社オウバース」）、ogTitle は SNS のカードの題（題だけ） */
export function pageMeta(path) {
  const page = PAGES[path] || {};
  const url = path === '/' ? SITE.url : SITE.url + path;
  return {
    title: page.title ? `${page.title} | ${SITE.name}` : SITE.title,
    description: page.description || SITE.description,
    keywords: SITE.keywords,
    siteName: SITE.name,
    ogTitle: page.title || SITE.title,
    ogType: 'website',
    ogImage: SITE.ogImage,
    url,
    robots: page.robots ?? null,
  };
}
