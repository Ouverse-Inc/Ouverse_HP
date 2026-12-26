/* 専用に作った 6 画面（result/built/）を、紙に載せる図の形にそろえたもの。数は画面と同じ所から取る。専用の画面を紙に載せるときだけ読む */
import type { BuiltId } from '../built';
import { ROWS } from '../result/built/Bids';
import { INVOICES, READ } from '../result/built/Billing';
import { SITES_AFTER } from '../result/built/Cost';
import { PICKED } from '../result/built/Daily';
import { LINES } from '../result/built/Payables';
import { DAYS, DRY, TASKS } from '../result/built/Schedule';
import { num } from '../result/text';
import type { Drawn } from './Figure';

const yen = (n: number) => `${num(n)}円`;
/** 照合の図に載せる請求: 入金済みの 3 件・手数料の分だけ違う 1 件・まだの 1 件 */
const CHECKED = ['2101', '2102', '2103', '2104', '2098'];

export const CRAFTED: Record<BuiltId, Drawn> = {
  bids: { kind: 'ledger', numbers: [2, 3, 4], unit: '万円', mock: { cols: ['時期', '工事', '予定価格', '落札額', '落札率'], stateCol: -1, marks: [], rows: ROWS.slice(0, 5).map((r) => [r.opened, r.name, num(r.planned), num(r.won), `${r.rate.toFixed(1)}%`]) } },
  schedule: { kind: 'board', mock: { unit: '日', cols: Array.from({ length: DAYS }, (_, d) => String(d + 1)), rows: TASKS.map((t, i) => ({ name: t.name, bars: [{ from: DRY[i].from, span: DRY[i].to - DRY[i].from + 1, label: '', state: t.done === 100 ? 'done' : t.done ? 'now' : 'plan' }] })) } },
  daily: { kind: 'capture', mock: { source: '写真', sourceText: '', review: '', fields: PICKED.map((p) => ({ label: p.time, value: p.line! })) } },
  cost: { kind: 'margin', sales: '請負', mock: { unit: '万円', parts: ['使った原価', 'これからの見込み'], rows: SITES_AFTER.slice(0, 6).map((s) => ({ name: s.name, sales: s.price, costs: [s.used, s.rest] })) } },
  payables: { kind: 'match', mock: { left: '発注書', right: '請求書', rows: LINES.map((l) => ({ item: l.name, left: `${l.ordered}${l.unit} × ${yen(l.price)}`, right: `${l.billed}${l.unit} × ${yen(l.price)}` })) } },
  billing: { kind: 'match', mock: { left: '通帳の入金', right: '請求書の控え', rows: CHECKED.map((no) => { const at = INVOICES.findIndex((v) => v.no === no), paid = READ.find((r) => r.to === at); return { item: INVOICES[at].name, left: paid ? yen(paid.amount) : 'まだ', right: yen(INVOICES[at].amount) }; }) } },
};
