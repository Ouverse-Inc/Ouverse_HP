/* DX マップの中身（業種・業務・画面の例の文）。3D の版と一覧の版で同じものを使う。
   費用と期間は、所有者が決めた目安（Issue #15）。社名・地名・お客様の声・効果の数字は書かない。 */

export const GROUPS = ['つくる・建てる', '運ぶ・売る', '情報・専門サービス', '暮らし・人'] as const;

export interface Industry {
  /** モデルのファイル名（src/assets/dxmap/<id>.lite.glb）と同じ */
  id: string;
  name: string;
  /** 明るい星 */
  lit: boolean;
}

/** 1 まとまり 6 業種 = 1 軌道（GROUPS の順） */
export const INDUSTRIES: readonly Industry[] = [
  { id: 'agriculture', name: '農林水産業', lit: false },
  { id: 'mining', name: '鉱業・採石業', lit: false },
  { id: 'construction', name: '建設・工事業', lit: true },
  { id: 'manufacturing', name: '製造業', lit: true },
  { id: 'utilities', name: '電気・ガス・水道業', lit: false },
  { id: 'recycling', name: '廃棄物・リサイクル業', lit: false },

  { id: 'logistics', name: '運輸・交通・物流業', lit: true },
  { id: 'wholesale', name: '卸売業', lit: true },
  { id: 'retail', name: '小売業', lit: true },
  { id: 'automotive', name: '自動車販売・整備業', lit: true },
  { id: 'realestate', name: '不動産業', lit: false },
  { id: 'rental', name: 'リース・レンタル業', lit: true },

  { id: 'it', name: '情報通信・IT業', lit: false },
  { id: 'media', name: '広告・制作・メディア業', lit: true },
  { id: 'finance', name: '金融・保険業', lit: false },
  { id: 'professional', name: '士業・専門サービス業', lit: false },
  { id: 'staffing', name: '人材・業務受託業', lit: false },
  { id: 'facility', name: '施設管理・警備業', lit: false },

  { id: 'food', name: '飲食・給食業', lit: false },
  { id: 'hotel', name: '宿泊・観光・レジャー業', lit: false },
  { id: 'medical', name: '医療・薬局業', lit: false },
  { id: 'care', name: '介護・福祉・保育業', lit: false },
  { id: 'education', name: '教育・学習支援業', lit: false },
  { id: 'life', name: '生活関連・冠婚葬祭業', lit: true },
];
export const PER_GROUP = 6;

/** 業務の中身がある業種。仮の版は建設だけ */
export const OPEN_INDUSTRY = 'construction';
export const canEnter = (i: Industry) => i.id === OPEN_INDUSTRY;

export type ScreenId = 'bids' | 'schedule' | 'daily' | 'cost' | 'payables' | 'billing';

export interface ScreenInfo {
  title: string;
  /** 開発実績あり */
  built: boolean;
  /** 折り返してよい所で分けた文（つなげると 1 文） */
  trouble: readonly string[];
  change: readonly string[];
  users: string;
  price: string;
  /** 費用に添える 2 つ目の文（月額） */
  monthly?: string;
  /** 期間の目安。決まっていない画面は書かない */
  period?: string;
  /** 実際のデモ。先方の名前が出ないことを確かめたものだけ */
  demo?: string;
}

const MONTHLY = '月 2.5〜3.5 万円';

export const SCREENS: Record<ScreenId, ScreenInfo> = {
  bids: {
    title: '入札の分析', built: true,
    trouble: ['過去の結果を', '1 件ずつ調べ、', '入札額は', '勘で決めている'],
    change: ['似た案件の', '結果が並び、', '入札額の見当が', 'すぐ付く'],
    users: '営業・積算の担当',
    price: '1 枠 2 年で 50 万円',
    demo: 'https://bid-shiga-demo.ouverse.workers.dev',
  },
  schedule: {
    title: '工程表', built: true,
    trouble: ['工程表が', '事務所の', 'ホワイトボードにあり、', '現場から', '見られない'],
    change: ['現場と事務所が、', '同じ工程表を', 'スマホと', 'パソコンで見る'],
    users: '現場監督・職人・事務',
    price: '初期 280〜500 万円', monthly: MONTHLY, period: '2.5〜4 か月',
  },
  daily: {
    title: '日報・写真', built: false,
    trouble: ['現場から', '戻ってから、', '写真を整理して', '日報を書いている'],
    change: ['現場で', '写真を選ぶと、', '日報の下書きが', 'できている'],
    users: '現場監督・職人',
    price: '初期 320〜450 万円', monthly: MONTHLY, period: '2.5〜4 か月',
  },
  cost: {
    title: '工事原価', built: false,
    trouble: ['赤字になりそうな', '現場に、', '工事が', '終わってから', '気付く'],
    change: ['請求書が', '届くたびに、', '現場ごとの', '利益の見込みが', '変わる'],
    users: '経営者・現場監督・経理',
    price: '初期 210〜300 万円', monthly: MONTHLY, period: '2〜3 か月',
  },
  payables: {
    title: '請求書の照合と支払', built: true,
    trouble: ['届いた請求書と', '発注書を、', '1 枚ずつ', '目で見比べている'],
    change: ['金額の合う', '請求書は', '自動で済み、', '違うものだけを', '確かめる'],
    users: '経理・現場監督',
    price: '初期 580〜890 万円', monthly: MONTHLY, period: '3〜4 か月',
  },
  billing: {
    title: '請求・入金', built: true,
    trouble: ['通帳と', '請求書の控えを', '見比べて、', '入金を', '確かめている'],
    change: ['入金の明細を', '取り込むと、', 'まだの相手だけが', '残る'],
    users: '経理・営業',
    price: '初期 250〜350 万円', monthly: MONTHLY, period: '2.5〜3.5 か月',
    demo: 'https://rental-demo.ouverse.workers.dev',
  },
};

export interface Job {
  name: string;
  /** 名前の下の小さな説明 */
  sub?: string;
  /** step: 工程 / cost: 工事原価管理（金の輪の上）/ core: 会計（中心）/ common: 業種共通 */
  kind: 'step' | 'cost' | 'core' | 'common';
  /** 開く画面。2 つあるときは切り替えられる。空なら相談の案内を出す */
  screens: readonly ScreenId[];
}

/** 建設・工事業の業務。この順に、画面を開いたときの左の並びになる */
export const JOBS: readonly Job[] = [
  { name: '営業・受注', sub: '顧客・案件、入札・契約', kind: 'step', screens: ['bids'] },
  { name: '積算・見積', sub: '数量拾い、見積作成', kind: 'step', screens: [] },
  { name: '着工準備', sub: '実行予算、資材・外注手配', kind: 'step', screens: [] },
  { name: '施工管理', sub: '工程・安全・品質、日報・写真', kind: 'step', screens: ['schedule', 'daily'] },
  { name: '引渡し・保守', sub: '完成検査、引渡し・修繕', kind: 'step', screens: [] },
  { name: '工事原価管理', kind: 'cost', screens: ['cost'] },
  { name: '会計', kind: 'core', screens: [] },
  { name: '請求・入金', kind: 'common', screens: ['billing'] },
  { name: '支払', kind: 'common', screens: ['payables'] },
  { name: '勤怠', kind: 'common', screens: [] },
  { name: '給与', kind: 'common', screens: [] },
  { name: '人事・労務', kind: 'common', screens: [] },
  { name: '総務', kind: 'common', screens: [] },
  { name: '経営管理', kind: 'common', screens: [] },
  { name: '情報共有', kind: 'common', screens: [] },
  { name: '文書管理', kind: 'common', screens: [] },
  { name: 'セキュリティ', kind: 'common', screens: [] },
];
