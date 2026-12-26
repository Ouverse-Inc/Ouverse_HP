/* 簡単な画面の例（13 種類のひな形）に流し込むデータの型。データは ../cases/<業種 id>.json */

/** done: 済み / now: 進行中 / plan: 予定 / warn: 気を付ける */
export type Mark = 'done' | 'now' | 'plan' | 'warn';
export interface Field { label: string; value: string }

export interface MockData {
  /** 割り当て表。from は 0 始まりの列、span は列の数 */
  board: { unit: string; cols: string[]; rows: { name: string; bars: { from: number; span: number; label: string; state: Mark }[] }[] };
  /** 2 つの書類の突き合わせ。違う行が 1〜2 行ある */
  match: { left: string; right: string; rows: { item: string; left: string | number; right: string | number }[] };
  /** 写真・音声・手書きなどから自動で入力する。review は人が確かめる欄の label */
  capture: { source: '写真' | '音声' | '手書き' | 'FAX' | 'メール'; sourceText: string; fields: Field[]; review: string };
  /** 在庫・期限・発注の見込み。now < min の行が 1〜2 行ある */
  stock: { rows: { name: string; now: number; min: number; unit: string; out: string }[] };
  /** 点検・検査・見回り */
  inspect: { target: string; items: { name: string; value: string; result: '良' | '注意' | '不良' }[] };
  /** 予測と実績のグラフ */
  forecast: { unit: string; labels: string[]; actual: (number | null)[]; forecast: (number | null)[]; note: string };
  /** 場所と回る順番。x・y は 0〜100 */
  map: { route: boolean; points: { name: string; x: number; y: number; state: Mark; note: string }[] };
  /** 一覧と状態。stateCol は状態の列（0 始まり） */
  ledger: { cols: string[]; rows: string[][]; stateCol: number };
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
/** 相手のスマホに届く知らせ。to は 10 字、text は 40 字まで。button は相手が押すボタン、back は相手が押した後に元の画面に出る文（この 2 つは、まだ出していない） */
export interface Notice { to: string; text: string; button: string; back: string }
/** できた書類（まだ出していない） */
export interface Doc { title: string; lines: Field[] }
/** ボタンを押した後。say は下の帯の文（30 字まで）。中身が変わる（mock）・知らせが届く（notice）・書類ができる（doc）の、どれか 1 つ以上がある */
export type After<K extends MockKind> = { say: string; mock?: MockData[K]; notice?: Notice; doc?: Doc } & ({ mock: MockData[K] } | { notice: Notice } | { doc: Doc });

/** ひな形の種類と、その種類の中身の組。idle は押す前の帯の文（30 字まで） */
export type Mock = { [K in MockKind]: { kind: K; mock: MockData[K]; idle?: string; after?: After<K> } }[MockKind];

/** ひな形の部品が受け取るもの。touch は押すボタンの文字。after が無い画面は、押すと見せ場が動く */
export interface MockProps<K extends MockKind> { title: string; touch: string; mock: MockData[K]; idle?: string; after?: After<K> }
