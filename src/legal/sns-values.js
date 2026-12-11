/* =====================================================================
   Ouverse SNS Studio の利用規約（/terms）とプライバシーポリシー（/sns-privacy）に入れる値
   規約の本文の元には値が入っていないので、ここに書いて両ページに出す。
   - 値が無い（null）ときは、画面に <公開する日> のような印で出る。
   - 値の無いものが 1 つでも残っていると、Netlify の本番のビルドは止まる（scripts/check-sns-legal.mjs）。
   - このリポジトリは公開なので、値を push した時点で誰でも読める。公開してよくなってから入れる。
   Node（ビルドのスクリプト）でもそのまま読めるように、型を付けない JS で書く（型は sns-values.d.ts）。
   ===================================================================== */

export const SNS_LEGAL_VALUES = {
  /** 個人情報の取り扱いの責任者（/sns-privacy の 10 節） */
  privacyOfficer: '上田 侑来',
  /** 公開する日（両ページの制定日）。'2026-12-31' の形 */
  effectiveDate: '2026-12-11',
};

/** 値が決まるまで画面に出す印 */
const MARKS = {
  privacyOfficer: '<個人情報の責任者の役職と氏名>',
  effectiveDate: '<公開する日>',
};

/** まだ決まっていない値の印 */
export const SNS_LEGAL_MISSING = Object.keys(MARKS).filter((k) => !SNS_LEGAL_VALUES[k]).map((k) => MARKS[k]);

/** 画面に出す値（決まっていなければ印） */
export const SNS_LEGAL = Object.fromEntries(Object.keys(MARKS).map((k) => [k, SNS_LEGAL_VALUES[k] || MARKS[k]]));
