/* 建設・工事業のために専用に作った 6 つの画面。
   費用と期間は、所有者が決めた目安（Issue #15）。社名・地名・お客様の声・効果の数字は書かない。 */

import type { JobText } from './cases/types';
import type { ScreenInfo } from './content';

export type BuiltId = 'bids' | 'schedule' | 'daily' | 'cost' | 'payables' | 'billing';
interface BuiltScreen extends ScreenInfo { /** 開く業務の名前 */ job: string }

const MONTHLY = '月 2.5〜3.5 万円';

export const BUILT: readonly BuiltScreen[] = [
  {
    id: 'bids', job: '営業・受注', title: '入札の分析', model: 'sales', body: { built: 'bids' },
    trouble: ['過去の結果を', '1 件ずつ調べ、', '入札額は', '勘で決めている'],
    change: ['似た案件の', '結果が並び、', '入札額の見当が', 'すぐ付く'],
    users: '営業・積算の担当',
    offer: { built: true, price: '1 枠 2 年で 50 万円' },
  },
  {
    id: 'schedule', job: '施工管理', title: '工程表', model: 'board', body: { built: 'schedule' },
    trouble: ['工程表が', '事務所の', 'ホワイトボードにあり、', '現場から', '見られない'],
    change: ['現場と事務所が、', '同じ工程表を', 'スマホと', 'パソコンで見る'],
    users: '現場監督・職人・事務',
    offer: { built: true, price: '初期 280〜500 万円', monthly: MONTHLY, period: '2.5〜4 か月' },
  },
  {
    id: 'daily', job: '施工管理', title: '日報・写真', model: 'capture', body: { built: 'daily' },
    trouble: ['現場から', '戻ってから、', '写真を整理して', '日報を書いている'],
    change: ['現場で', '写真を選ぶと、', '日報の下書きが', 'できている'],
    users: '現場監督・職人',
    offer: { built: false, price: '初期 320〜450 万円', monthly: MONTHLY, period: '2.5〜4 か月' },
  },
  {
    id: 'cost', job: '工事原価管理', title: '工事原価', model: 'cost', body: { built: 'cost' },
    trouble: ['赤字になりそうな', '現場に、', '工事が', '終わってから', '気付く'],
    change: ['請求書が', '届くたびに、', '現場ごとの', '利益の見込みが', '変わる'],
    users: '経営者・現場監督・経理',
    offer: { built: false, price: '初期 210〜300 万円', monthly: MONTHLY, period: '2〜3 か月' },
  },
  {
    id: 'payables', job: '支払', title: '請求書の照合と支払', model: 'match', body: { built: 'payables' },
    trouble: ['届いた請求書と', '発注書を、', '1 枚ずつ', '目で見比べている'],
    change: ['金額の合う', '請求書は', '自動で済み、', '違うものだけを', '確かめる'],
    users: '経理・現場監督',
    offer: { built: true, price: '初期 580〜890 万円', monthly: MONTHLY, period: '3〜4 か月' },
  },
  {
    id: 'billing', job: '請求・入金', title: '請求・入金', model: 'billing', body: { built: 'billing' },
    trouble: ['通帳と', '請求書の控えを', '見比べて、', '入金を', '確かめている'],
    change: ['入金の明細を', '取り込むと、', 'まだの相手だけが', '残る'],
    users: '経理・営業',
    offer: { built: true, price: '初期 250〜350 万円', monthly: MONTHLY, period: '2.5〜3.5 か月', demo: 'https://rental-demo.ouverse.workers.dev' },
  },
];

/** 建設の業務の名前。cases/construction.json が無い間に使う */
export const BUILT_FLOW: { flow: readonly JobText[]; core: JobText } = {
  flow: [
    { name: '営業・受注', sub: '顧客・案件、入札・契約' },
    { name: '積算・見積', sub: '数量拾い、見積作成' },
    { name: '着工準備', sub: '実行予算、資材・外注手配' },
    { name: '施工管理', sub: '工程・安全・品質、日報・写真' },
    { name: '引渡し・保守', sub: '完成検査、引渡し・修繕' },
  ],
  core: { name: '工事原価管理', sub: '' },
};
