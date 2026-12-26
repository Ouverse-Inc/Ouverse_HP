// 画面の例のデータ（src/pages/dxmap/cases/*.json）に、見せ方の欄を足す。画面は言葉から推し量らず、この欄だけを見る。
//   map: ground（地の絵） / ledger: marks（行ごとの状態の印） / capture: checked（確かめる欄の、押した後の印） / match: 行の state（違いの扱い） / board: 棒の was（前の棒の名前） / doc: form（書類の様式）と行の as（役） / 全部: stock（いまの紙の見た目。src/pages/dxmap/paper/stock.ts）
// 使い方: node design-proposals/_tools/dxmap-marks.mjs … まだ欄の無い画面に初期値を入れる。ある欄は変えない。初期値が合わないときは JSON を手で直す
// dxmap-cases.mjs も、元のデータから書き出すときに withMarks を呼ぶ。文が変わっていない画面では、いまの JSON の欄をそのまま引き継ぐ。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CARE = /遅|切れ|切迫|超|不足|不良|不備|漏|止|至急|期限|期日|注意|異常|違う|二重|未定|未連絡|未入力|なし$|が未|まだ|声をかける/;
const WAIT = /待ち|待つ|確認中|お願い|依頼|催促|検討|返事|未|予定|準備/;
const DONE = /済|ずみ|完了|送った|送信|了承|確定|取り消し|案内|声をかけた|印刷|面談|更新案|合意|受け|届いた|順調|書あり/;
/** これからの事と、まだの事。「案内」「届いた」などの済みの言葉より先に見る */
const AHEAD = /これから|期日前|まだ早い|もうすぐ/, YET = /未案内|がまだ|足りない|届いていない|差し戻し|の差$|なし \d/;
const tone = (t) => (AHEAD.test(t) ? 'plan' : YET.test(t) ? 'ng' : DONE.test(t) ? 'ok' : CARE.test(t) ? 'ng' : WAIT.test(t) ? 'wait' : 'plan');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** 一覧の印。三角（赤）を付けるのは、押すと変わる行と、それと同じ状態の行。押した後は、直した行の三角が消え、同じ状態で残った行だけに残る。ほかの行の三角は、時計に弱める */
function ledger(b, a) {
  const first = b.cols.findIndex((_, i) => i !== b.stateCol), find = (L, r) => L.find((x) => x[first] === r[first]), state = (r) => r[b.stateCol];
  const calm = (r) => { const t = tone(state(r)); return t === 'ng' ? 'wait' : t; };
  const red = new Set(b.rows.filter((r) => { const n = find(a.rows, r); return n && !same(n, r); }).map(state));
  b.marks ??= b.rows.map((r) => (red.has(state(r)) ? 'ng' : calm(r)));
  if (a !== b) a.marks ??= a.rows.map((r) => { const p = find(b.rows, r); return p && same(p, r) ? (red.has(state(r)) ? 'ng' : calm(r)) : DONE.test(r[a.stateCol]) ? 'ok' : 'wait'; });
}
function capture(b, a) {
  const at = (m) => m.fields.find((f) => f.label === b.review)?.value, now = at(a);
  if (a !== b && now !== at(b)) a.checked ??= /確認中|待ち|？/.test(now) ? 'wait' : 'ok';
}
function match(b, a) {
  if (a === b) return;
  for (const r of a.rows) if (String(r.left) !== String(r.right) && !same(b.rows.find((x) => x.item === r.item), r)) r.state ??= /中|待ち/.test(String(r.right)) ? 'wait' : 'ok';
}
function map(b, a) {
  const names = b.points.map((p) => p.name).join(), ground = /廊下|用具室/.test(names) ? 'floor' : /残壁|切羽/.test(names) ? 'pit' : 'town';
  b.ground ??= ground;
  a.ground ??= ground;
}
/** 名前に同じ語（2 字以上の続き）があるか。「工具 未定」と「高橋 工具」を同じ荷と見る */
const kin = (a, b) => [...a].some((_, i) => { const w = a.slice(i, i + 2); return w.length === 2 && !/\s|\d/.test(w) && b.includes(w); });
/** 名前の変わった棒が、前のどの棒か。同じ名前の棒どうしは、画面の側で結ぶ */
function board(b, a) {
  if (a === b) return;
  const flat = (m) => m.rows.flatMap((r) => r.bars.map((bar) => ({ bar, row: r.name }))), free = new Set(flat(b)), left = new Set(flat(a));
  const rules = [(p, q) => p.row === q.row && p.bar.label === q.bar.label, (p, q) => p.bar.label === q.bar.label, (p, q) => kin(p.bar.label, q.bar.label) && (p.row === q.row || p.bar.span === q.bar.span), (p, q) => p.row === q.row && p.bar.from < q.bar.from + q.bar.span && q.bar.from < p.bar.from + p.bar.span];
  rules.forEach((rule, i) => { for (const q of left) { const p = [...free].find((x) => rule(x, q)); if (!p) continue; free.delete(p); left.delete(q); if (i > 1) q.bar.was ??= p.bar.label; } });
}

const FORMS = [['seal', /シール/], ['tag', /タグ/], ['slip', /送り状|伝票|引受書/], ['draft', /記事|原稿/], ['letter', /見積|注文書|お願い|改定案|契約書/]];
const YEN = /[\d,]+\s?万?円/;
const ROLES = {
  letter: [['to', (l) => /^宛|^お客様|注文先|排出元|^案件/.test(l.label)], ['sum', (l) => /合計|金額|請求額|見積の額|お願い単価|改定の案|工賃/.test(l.label) && YEN.test(l.value)]],
  slip: [['main', (l) => /届け先|納入先/.test(l.label)]],
  tag: [['no', (l) => /番号|No|札/.test(l.label)]],
  seal: [['off', (l) => /半額|割|%/.test(l.value) && !YEN.test(l.value)], ['was', (l) => YEN.test(l.value) && /元|もと|前|通常|定価|本体/.test(l.label)], ['now', (l) => YEN.test(l.value)]],
  draft: [['head', (l) => /題|見出し|タイトル/.test(l.label)], ['check', (l) => /確|未|要/.test(l.label + l.value)]],
};
function doc(d) {
  if (d.form) return;
  d.form = FORMS.find(([, re]) => re.test(d.title))?.[0] ?? 'report';
  for (const [as, is] of ROLES[d.form] ?? []) { const line = d.lines.find((l) => !l.as && is(l)); if (line) line.as = as; }
}

/** いまの紙（paper の文）の見た目の初期値。上から見て、初めに合ったもの */
const STOCKS = {
  board: [['magnet', /磁石/], ['wb', /ボード/], ['note', /台帳|ノート|コマ表/]], match: [['docs', /./]], timeline: [['file', /./]], map: [['map', /./]],
  capture: [['carbon', /複写|つづり/], ['note', /ノート/], ['clip', /バインダー/], ['pair', /./]], talk: [['slip', /受付|受電|メール/], ['memo', /./]],
  stock: [['note', /ノート|帳|札/]], inspect: [['carbon', /納品書/], ['form', /記録簿|点呼簿|パソコン|印刷した/], ['clip', /./]], sensor: [['note', /ノート/], ['clip', /./]],
  forecast: [['cal', /カレンダー|月間予定表/], ['note', /手帳/]], ledger: [['note', /ノート|台帳|カルテ|出席簿/]], sheet: [['carbon', /複写|伝票|受付票/]], margin: [['note', /ノート|帳/]],
};
/** 建設の専用の 6 画面 */
const BUILT_STOCKS = { bids: 'note', schedule: 'wb', daily: 'form', cost: 'note', payables: 'docs', billing: 'docs' };
export const withStock = (s) => ({ ...s, stock: s.stock ?? BUILT_STOCKS[s.id] ?? STOCKS[s.kind]?.find(([, re]) => re.test(s.paper))?.[0] ?? 'form' });

const KINDS = { ledger, capture, match, map, board };
/** 足した欄を除いた中身。文が変わっていないかを比べるのに使う */
const bare = (x) => JSON.stringify(x, (k, v) => (['ground', 'marks', 'checked', 'state', 'was', 'form', 'as', 'replied'].includes(k) && !(k === 'state' && ['done', 'now', 'plan', 'warn'].includes(v)) ? undefined : v));
/** s: 画面のデータ / kept: いまの JSON の同じ画面 */
export function withMarks(s, kept) {
  if (kept && bare([s.mock, s.after]) === bare([kept.mock, kept.after])) return { ...s, mock: kept.mock, after: kept.after, stock: kept.stock };
  if (s.mock) KINDS[s.kind]?.(s.mock, s.after.mock ?? s.mock);
  if (s.after?.doc) doc(s.after.doc);
  return s;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../../src/pages/dxmap/cases/', import.meta.url));
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    d.screens = d.screens.map((s) => withStock(withMarks(s)));
    d.crafted &&= d.crafted.map(withStock);
    writeFileSync(join(dir, f), `${JSON.stringify(d, null, 1)}\n`);
  }
}
