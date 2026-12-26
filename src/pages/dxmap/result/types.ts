/* 簡単な画面の例（13 種類のひな形）に流し込むデータの型。データは ../cases/<業種 id>.json。
   ground・marks・checked・state（match）・was・form・as は見せ方の欄で、初期値は design-proposals/_tools/dxmap-marks.mjs が入れる */

/** done: 済み / now: 進行中 / plan: 予定 / warn: 気を付ける */
export type Mark = 'done' | 'now' | 'plan' | 'warn';
/** 状態の印。ok: 済み（チェック）/ wait: 待ち（時計）/ ng: 注意（三角）/ bad: 不良（丸に ×）/ plan: これから（輪）/ now: 進行中（半分の丸） */
export type SignKind = 'ok' | 'wait' | 'ng' | 'bad' | 'plan' | 'now';
export interface Field { label: string; value: string }

export interface MockData {
  /** 割り当て表。from は 0 始まりの列、span は列の数。was は、押した後に名前の変わった棒の、前の名前 */
  board: { unit: string; cols: string[]; rows: { name: string; bars: { from: number; span: number; label: string; state: Mark; was?: string }[] }[] };
  /** 2 つの書類の突き合わせ。違う行が 1〜2 行ある。state は、違ったままの行の扱い（返事待ち / 片付いた） */
  match: { left: string; right: string; rows: { item: string; left: string | number; right: string | number; state?: 'wait' | 'ok' }[] };
  /** 写真・音声・手書きなどから自動で入力する。review は人が確かめる欄の label、checked はその欄の押した後（無ければ、まだ確かめる） */
  capture: { source: '写真' | '音声' | '手書き' | 'FAX' | 'メール'; sourceText: string; fields: Field[]; review: string; checked?: 'wait' | 'ok' };
  /** 在庫・期限・発注の見込み。now < min の行が 1〜2 行ある */
  stock: { rows: { name: string; now: number; min: number; unit: string; out: string }[] };
  /** 点検・検査・見回り */
  inspect: { target: string; items: { name: string; value: string; result: '良' | '注意' | '不良' }[] };
  /** 予測と実績のグラフ */
  forecast: { unit: string; labels: string[]; actual: (number | null)[]; forecast: (number | null)[]; note: string };
  /** 場所と回る順番。x・y は 0〜100。ground は地の絵（町 / 間取り / 採石場） */
  map: { route: boolean; ground: 'town' | 'floor' | 'pit'; points: { name: string; x: number; y: number; state: Mark; note: string }[] };
  /** 一覧と状態。stateCol は状態の列（0 始まり）、marks は行ごとの状態の印 */
  ledger: { cols: string[]; rows: string[][]; stateCol: number; marks: SignKind[] };
  /** 問い合わせへの返事の下書き */
  talk: { from: string; message: string; draft: string; refs: string[] };
  /** 書類の自動作成。金額のある書類は lines と total を持つ */
  sheet: { doc: string; fields: Field[]; lines?: { name: string; qty: number; price: number; amount: number }[]; total?: number };
  /** 機械・温度・水位の見守り */
  sensor: { gauges: { name: string; value: number; unit: string; low: number; high: number }[]; trend: number[]; alert: string };
  /** 1 人・1 台・1 件の記録の積み重ね */
  timeline: { subject: string; events: { date: string; title: string; detail: string }[] };
  /** 1 件ごとのもうけ。parts は費用の内訳 1〜3 個で、costs と同じ数。残り = sales − costs の合計 */
  margin: { unit: string; parts: string[]; rows: { name: string; sales: number; costs: number[]; note?: string }[] };
}
export type MockKind = keyof MockData;

/** 相手のスマホに届く知らせ。to は 10 字、text は 40 字まで。button は相手が押すボタン、back は相手が押した後に元の画面に出る文 */
export interface Notice { to: string; text: string; button: string; back: string }
/** 書類の様式。letter: 見積書・注文書・お願いの文 / report: 報告書・記録 / slip: 送り状・伝票 / tag: 預かり札 / draft: 原稿 / seal: 値引きの札 */
export type DocForm = 'letter' | 'report' | 'slip' | 'tag' | 'draft' | 'seal';
/** 行の役。to: 宛先 / sum: 金額 / main: 届け先 / no: 番号 / head: 見出し / check: 確かめる所 / off・was・now: 値引き・前の値段・後の値段 */
export type DocRole = 'to' | 'sum' | 'main' | 'no' | 'head' | 'check' | 'off' | 'was' | 'now';
/** できた書類 */
export interface Doc { title: string; form: DocForm; lines: (Field & { as?: DocRole })[] }
/** ボタンを押した後。say は上の帯の文（30 字まで）。中身が変わる（mock）・知らせが届く（notice）・書類ができる（doc）。replied は、相手の返事で中身がもう一度変わるとき */
export interface After<D = unknown> { say: string; mock?: D; notice?: Notice; doc?: Doc; replied?: D }

/** 押す前と後の文・ボタン・結果。作り込みの画面（built/）も同じ形で持つ */
export interface Act<D = unknown> {
  /** 押す前の帯の文（30 字まで） */
  idle: string;
  /** 押すボタンの文字 */
  touch: string;
  /** 押した結果。画面の中が変わる / 相手に届く / 書類ができる */
  result: 'screen' | 'notify' | 'paper';
  after: After<D>;
  /** この後に届く業務と、届くもの */
  next: { job: string; what: string };
}
/** ひな形の種類と、その種類の中身の組 */
export type Mock = { [K in MockKind]: { kind: K; mock: MockData[K] } & Act<MockData[K]> }[MockKind];

/** ひな形の部品が受け取るもの */
export interface KindProps<K extends MockKind> {
  /** 押す前と、押した後の中身 */
  b: MockData[K]; a: MockData[K];
  /** 押した後か */
  d: boolean;
  /** 狭い画面（縦に積む形）か */
  m: boolean;
  /** 中身の幅（px）と、1440×810 の 1px が何 px か */
  w: number; u: number;
  /** 相手に送る画面か */
  sent: boolean;
}
