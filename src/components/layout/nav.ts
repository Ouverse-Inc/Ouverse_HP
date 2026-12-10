/* サイトの行き先（ヘッダー・スマホのメニュー・フッターで共通） */

/** トップページの章。ナビは "/#about" の形で書くので、下層ページからも動く */
export const SECTIONS = [
  { id: 'about', no: '01', label: '私たちについて' },
  { id: 'service', no: '02', label: 'サービス' },
  { id: 'approach', no: '03', label: '取り組み' },
  { id: 'company', no: '04', label: '会社概要' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

/** 読みもの。parts は label を折り返してよい所で分けたもの（つなげると label と同じ。フッターの狭い列で使う） */
export const READS = [
  { to: '/ai-future', label: '地域産業の未来とAIという選択肢', parts: ['地域産業の未来と', 'AIという選択肢'] },
  { to: '/identity', label: '企業理念・ビジョン', parts: ['企業理念・', 'ビジョン'] },
] as const;

/** お問い合わせの章（トップページ） */
export const CONTACT_PATH = '/#contact';

/** 問い合わせのページ（ハッシュの無い URL） */
export const CONTACT_PAGE_PATH = '/contact';

/** Ouverse SNS Studio のプライバシーポリシー（会社の /privacy とは別。外部サービスの審査の Privacy URL） */
export const SNS_PRIVACY_PATH = '/sns-privacy';

/** 問い合わせのメールアドレス（/contact に載せる） */
export const CONTACT_EMAIL = 'ueda.yuki@ouverse.co.jp';

/** お問い合わせフォーム（Google フォーム。新しいタブで開く） */
export const CONTACT_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSd3erCzkZg-d_FV6pXtqb8GDgDkOXLpLDdgyhUsOMhF84tvQA/viewform';
