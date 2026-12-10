/* =====================================================================
   Ouverse SNS Studio の利用規約（/terms）とプライバシーポリシー（/sns-privacy）に入れる値
   値が決まったら、書き換えるのはこのファイルの SNS_LEGAL_VALUES だけ（null を文字列にする）。
   - null の値は、画面に <提供会社の名前> のような印で出る。
   - null が 1 つでも残っていると、Netlify の本番のビルドは止まる（scripts/check-sns-legal.mjs）。
   - このリポジトリは公開なので、値を push した時点で誰でも読める。公開してよくなってから入れる。
   Node（ビルドのスクリプト）でもそのまま読めるように、型を付けない JS で書く（型は sns-values.d.ts）。
   ===================================================================== */

export const SNS_LEGAL_VALUES = {
  /** 提供会社の名前（/terms の前文・13 節、/sns-privacy の前文・10 節） */
  providerName: null,
  /** 提供会社の住所（郵便番号から。/terms の 13 節、/sns-privacy の 10 節） */
  providerAddress: null,
  /** 提供会社の、個人情報の取り扱いの責任者の役職と氏名（/sns-privacy の 10 節） */
  providerPrivacyOfficer: null,
  /** 公開する日（両ページの制定日）。'2026-12-31' の形 */
  effectiveDate: null,
};

/** 値が決まるまで画面に出す印 */
const MARKS = {
  providerName: '<提供会社の名前>',
  providerAddress: '<提供会社の住所>',
  providerPrivacyOfficer: '<提供会社の責任者の役職と氏名>',
  effectiveDate: '<公開する日>',
};

/** まだ決まっていない値の印 */
export const SNS_LEGAL_MISSING = Object.keys(MARKS).filter((k) => !SNS_LEGAL_VALUES[k]).map((k) => MARKS[k]);

/** 画面に出す値（決まっていなければ印） */
export const SNS_LEGAL = Object.fromEntries(Object.keys(MARKS).map((k) => [k, SNS_LEGAL_VALUES[k] || MARKS[k]]));
