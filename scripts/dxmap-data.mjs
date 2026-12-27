// /dx-map の画面の例のデータ（src/pages/dxmap/cases/*.json）と、業種の全体の話（overview/*.json）を調べる。欄が欠けている・型に無い欄がある・数が合わないときは、ここで止める（npm run build が呼ぶ）。
// 画面の側は、欄がそろっている前提で書いてあり、欠けたときの守りは置かない。形は result/types.ts と cases/types.ts と同じ。選べる言葉は、その型から読む。
//   node scripts/dxmap-data.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMON_KEYS } from '../src/pages/dxmap/find/keys.ts';
import { SLOTS } from '../src/three/dxmap/placement.ts';
import TRIPS from '../src/three/dxmap/trips.json' with { type: 'json' };

const PAGE = fileURLToPath(new URL('../src/pages/dxmap/', import.meta.url)), DIR = join(PAGE, 'cases'), ABOUT = join(PAGE, 'overview');
const source = (file) => readFileSync(join(PAGE, file), 'utf8');
/** 型の「'a' | 'b'」と、配列の中の言葉を読む */
const words = (file, name) => {
  const list = source(file).match(new RegExp(`(?:type|const) ${name} = ([^;]+);`))?.[1].match(/'[^']+'/g);
  if (!list) throw new Error(`${file} に ${name} が無い`);
  return list.map((w) => w.slice(1, -1));
};
const TYPES = 'result/types.ts', COMMON = words('content.ts', 'COMMON');

// ---- 形。どれも (値, 場所) を受け取り、違う所を say に渡す
const problems = [], say = (at, text) => problems.push(`${at}: ${text}`);
const str = (v, at) => (typeof v === 'string' && v.trim() ? undefined : say(at, '文が無い'));
const num = (v, at) => (Number.isFinite(v) ? undefined : say(at, '数でない'));
const bool = (v, at) => (typeof v === 'boolean' ? undefined : say(at, 'true か false でない'));
const either = (...kinds) => (v, at) => (kinds.some((k) => { const n = problems.length; k(v, at); return problems.splice(n).length === 0; }) ? undefined : say(at, `使えない値 ${JSON.stringify(v)}`));
const nil = (v, at) => (v === null ? undefined : say(at, 'null でない'));
const one = (list) => (v, at) => (list.includes(v) ? undefined : say(at, `${JSON.stringify(v ?? null)} は、${list.join('・')} のどれでもない`));
const many = (of, least = 1) => (v, at) => { if (!Array.isArray(v) || v.length < least) say(at, `${least} 個以上要る`); else v.forEach((x, i) => of(x, `${at}[${i}]`)); };
const maybe = (of) => Object.assign((v, at) => (v === undefined ? undefined : of(v, at)), { maybe: true });
/** 決めた欄だけを持つ。余分な欄（公開しない社内の欄など）があっても止める */
const shape = (fields) => (v, at) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) { say(at, '欄が無い'); return; }
  for (const k of Object.keys(v)) if (!(k in fields)) say(at, `決めていない欄 ${k}`);
  for (const [k, of] of Object.entries(fields)) if (k in v || !of.maybe) of(v[k], `${at}.${k}`);
};

const field = { label: str, value: str }, state = one(words(TYPES, 'Mark')), sign = one(words(TYPES, 'SignKind'));
const MOCKS = {
  board: shape({ unit: str, cols: many(str), rows: many(shape({ name: str, bars: many(shape({ from: num, span: num, label: str, state, was: maybe(str) }), 0) })) }),
  match: shape({ left: str, right: str, rows: many(shape({ item: str, left: either(str, num), right: either(str, num), state: maybe(one(['wait', 'ok'])) })) }),
  capture: shape({ source: one(['写真', '音声', '手書き', 'FAX', 'メール']), sourceText: str, fields: many(shape(field)), review: str, checked: maybe(one(['wait', 'ok'])) }),
  stock: shape({ rows: many(shape({ name: str, now: num, min: num, unit: str, out: str })) }),
  inspect: shape({ target: str, items: many(shape({ name: str, value: str, result: one(['良', '注意', '不良']) })) }),
  forecast: shape({ unit: str, labels: many(str, 2), actual: many(either(num, nil), 2), forecast: many(either(num, nil), 2), note: str }),
  map: shape({ route: bool, ground: one(['town', 'floor', 'pit']), points: many(shape({ name: str, x: num, y: num, state, note: str })) }),
  ledger: shape({ cols: many(str, 2), rows: many(many(str, 2)), stateCol: num, marks: many(sign) }),
  talk: shape({ from: str, message: str, draft: str, refs: many(str) }),
  sheet: shape({ doc: str, fields: many(shape(field)), lines: maybe(many(shape({ name: str, qty: num, price: num, amount: num }))), total: maybe(num) }),
  sensor: shape({ gauges: many(shape({ name: str, value: num, unit: str, low: num, high: num })), trend: many(num, 2), alert: str }),
  timeline: shape({ subject: str, events: many(shape({ date: str, title: str, detail: str })) }),
  margin: shape({ unit: str, parts: many(str), rows: many(shape({ name: str, sales: num, costs: many(num), note: maybe(str) })) }),
};
const ACT = {
  idle: str, touch: str, result: one(['screen', 'notify', 'paper']), next: shape({ job: str, what: str }),
  after: shape({
    say: str, mock: maybe(() => {}), replied: maybe(() => {}), notice: maybe(shape({ to: str, text: str, button: str, back: str })),
    doc: maybe(shape({ title: str, form: one(words(TYPES, 'DocForm')), lines: many(shape({ ...field, as: maybe(one(words(TYPES, 'DocRole'))) })) })),
  }),
};
const HEAD = { id: str, job: str, title: str, kind: one(Object.keys(MOCKS)), paper: str, stock: one(words('paper/stock.ts', 'Stock')), pains: maybe(many(str)), rule: maybe(shape({ text: str, source: str, url: str })) };
const SCREEN = shape({ ...HEAD, ...ACT, trouble: many(str), change: many(str), users: str, pain: maybe(str), mock: (v, at) => (v ? undefined : say(at, '中身が無い')), sources: many(shape({ title: str, publisher: str, url: str })) });
const CRAFTED = shape({ ...HEAD, ...ACT, id: one(words('built.ts', 'BuiltId')) });
const JOB = { name: str, sub: str, pain: str };
const INDUSTRY = { id: str, name: maybe(str), page: shape({ title: str, desc: str, lead: str }), flow: many(shape(JOB), 5), core: shape(JOB), screens: many(SCREEN), crafted: maybe(many(CRAFTED)) };

const link = shape({ text: str, job: str });
const OVERVIEW = {
  purpose: str, ask: shape({ text: many(str), job: str, screen: str, go: maybe(str) }), ai: shape({ text: str, job: str, screen: maybe(str) }), links: many(str),
  styles: many(shape({ name: str, path: many(str, 2), jobs: many(str, 2), words: (v, at) => Object.entries(v ?? {}).forEach(([k, w]) => str(w, `${at}.${k}`)), first: str }), 2),
  measure: many(shape({ name: str, how: str, job: str })), money: shape(Object.fromEntries(SLOTS.map((k) => [k, link]))),
  also: maybe(shape({ when: str, to: str })), terms: maybe(shape({ label: str, url: str })),
};

// ---- 欄どうしの決まり
const need = (ok, at, text) => (ok ? undefined : say(at, text));
/** 気づきの文が名指ししている行。文に出てくる語（2 字以上・数だけは除く）を、いちばん多く含む */
const named = ({ rows, stateCol }, idle) => {
  const score = rows.map((r) => r.reduce((n, v, i) => (i === stateCol ? n : n + v.split(/[\s、・]+/).filter((w) => w.length > 1 && !/^[\d,.%円件年月日/]+$/.test(w) && idle.includes(w)).join('').length), 0)), top = Math.max(...score);
  return top ? rows.flatMap((_, i) => (score[i] === top ? [i] : [])) : [];
};
const RULES = {
  board: (m, at) => m.rows.forEach((r) => r.bars.forEach((b) => need(b.from >= 0 && b.span > 0 && b.from + b.span <= m.cols.length, at, `「${b.label}」が表の外に出る`))),
  capture: (m, at) => need(m.fields.some((f) => f.label === m.review), at, `確かめる欄「${m.review}」が無い`),
  forecast: (m, at) => need(m.actual.length === m.labels.length && m.forecast.length === m.labels.length, at, '実績か予測の数が、日付の数と違う'),
  ledger: (m, at) => {
    need(m.rows.every((r) => r.length === m.cols.length), at, '列の数が違う行がある');
    need(Number.isInteger(m.stateCol) && m.stateCol >= 0 && m.stateCol < m.cols.length, at, '状態の列が無い');
    need(m.marks.length === m.rows.length, at, '印の数が、行の数と違う');
  },
  sheet: (m, at) => need((m.lines === undefined) === (m.total === undefined), at, '明細と合計の、片方だけがある'),
  margin: (m, at) => need(m.rows.every((r) => r.costs.length === m.parts.length), at, '費用の数が、内訳の数と違う'),
};
/** 様式ごとに、無いと書類を組めない行 */
const ROLES = { tag: ['no'], draft: ['head'] };

function screen(s, at) {
  const { after } = s;
  if (s.result === 'notify') need(after.notice, at, '相手に届く画面なのに、知らせ（notice）が無い');
  if (s.result === 'paper') need(after.doc, at, '書類ができる画面なのに、書類（doc）が無い');
  if (after.replied) need(after.notice, at, '返事で変わる中身があるのに、知らせ（notice）が無い');
  for (const role of ROLES[after.doc?.form] ?? []) need(after.doc.lines.some((l) => l.as === role), at, `書類に ${role} の行が無い`);
  if (!('mock' in s)) return;
  if (s.result === 'screen') need(after.mock, at, '中身が変わる画面なのに、押した後の中身（after.mock）が無い');
  const parts = [['mock', s.mock], ['after.mock', after.mock], ['after.replied', after.replied]].filter(([, m]) => m !== undefined), count = problems.length;
  for (const [k, m] of parts) MOCKS[s.kind](m, `${at}.${k}`);
  if (problems.length > count) return;
  for (const [k, m] of parts) RULES[s.kind]?.(m, `${at}.${k}`);
  if (s.kind === 'ledger' && problems.length === count) red(s, at);
}
/** 一覧の赤い印。気づきの文が名指しした行に付き、同じ状態の行にはそろって付く。押した後は、直した行から消える */
function red({ mock: b, after, idle }, at) {
  const on = b.rows.filter((_, i) => b.marks[i] === 'ng'), states = new Set(on.map((r) => r[b.stateCol])), who = named(b, idle);
  need(on.length > 0 && on.length < b.rows.length, at, '赤い印が 1 つも無いか、全部の行に付いている');
  need(b.rows.every((r, i) => (b.marks[i] === 'ng') === states.has(r[b.stateCol])), at, '同じ状態なのに、赤い印の付く行と付かない行がある');
  need(!who.length || who.some((i) => b.marks[i] === 'ng'), at, `赤い印が、気づきの文「${idle}」の行に付いていない`);
  for (const a of [after.mock, after.replied]) if (a) need(a.rows.every((r, i) => (a.marks[i] === 'ng') === (states.has(r[a.stateCol]) && b.rows.some((x) => x.join('\n') === r.join('\n')))), at, '押した後の赤い印が、残った行と合わない');
}

/** 業種の全体の話が指す業務と画面が、その業種にある。jobs: 業務の名前 / list: 画面 */
function overview(o, at, jobs, list) {
  const known = (name, where) => need(jobs.includes(name), `${at}.${where}`, `業務「${name}」が無い`), screenOf = (id, where, job) => need(list.some((s) => s.id === id && (!job || s.job === job)), `${at}.${where}`, `画面「${id}」が${job ? `、業務「${job}」に` : ''}無い`);
  for (const s of o.styles) {
    s.jobs.forEach((n) => known(n, `styles「${s.name}」`));
    need(new Set(s.jobs).size === s.jobs.length, `${at}.styles「${s.name}」`, '同じ業務が 2 回ある');
    for (const n of Object.keys(s.words)) need(s.jobs.includes(n), `${at}.styles「${s.name}」`, `言い方を替える業務「${n}」が、関わる業務に無い`);
    screenOf(s.first, `styles「${s.name}」`);
  }
  for (const k of ['ask', 'ai']) { known(o[k].job, k); if (o[k].screen) screenOf(o[k].screen, k, o[k].job); }
  o.measure.forEach((m) => known(m.job, 'measure'));
  const five = SLOTS.map((k) => o.money[k].job), key = five.map((n) => jobs.indexOf(n)).join('-');
  SLOTS.forEach((k) => known(o.money[k].job, `money.${k}`));
  need(new Set(five).size === 5, `${at}.money`, '同じ業務が 2 回ある');
  need(key in TRIPS, `${at}.money`, `球の渡り方（trips.json）に ${key} が無い。node design-proposals/_tools/dxmap-trips.mjs を流す`);
  if (o.also) need(o.also.to in industries && o.also.to !== at.split('/')[1], `${at}.also`, `業種「${o.also.to}」が無い`);
}

const readAll = (dir) => Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), JSON.parse(readFileSync(join(dir, f), 'utf8'))]));
const all = readAll(DIR), abouts = readAll(ABOUT);
const { common, ...industries } = all;
shape({ id: one(['common']), screens: many(SCREEN) })(common, 'common');
for (const [id, d] of Object.entries(industries)) { shape({ ...INDUSTRY, id: one([id]) })(d, id); need(d.flow?.length === 5, id, '流れの業務が 5 つでない'); shape({ ...OVERVIEW, id: one([id]) })(abouts[id], `overview/${id}`); }
for (const id of Object.keys(abouts)) need(id in industries, `overview/${id}`, '画面の例の無い業種');
if (!problems.length) {
  const ids = new Set();
  for (const d of Object.values(all)) for (const s of [...d.screens, ...(d.crafted ?? [])]) { need(!ids.has(s.id), `${d.id}/${s.id}`, '同じ id の画面が、ほかにもある'); ids.add(s.id); screen(s, `${d.id}/${s.id}`); }
  for (const d of Object.values(industries)) {
    // 業種に入ったときの 17 の業務（content.ts の compose と同じ組み方）。どの業務にも画面があり、「この後」の行き先にも画面がある
    const own = [...d.screens, ...(d.crafted ?? [])], made = new Set((d.crafted ?? []).map((s) => s.job)), names = [...d.flow.map((f) => f.name), d.core.name], jobs = [...names, '会計', ...COMMON];
    const list = [...own, ...common.screens.filter((s) => s.job === '会計' || !made.has(s.job))];
    // 番地（find/keys.ts）は <業種>.<鍵>。鍵が重なると、リンクが別の画面を開く
    const keys = list.map((s) => (common.screens.includes(s) ? COMMON_KEYS[s.job] : d.screens.includes(s) ? s.kind : s.id));
    for (const k of new Set(keys)) need(keys.filter((x) => x === k).length === 1, d.id, `番地の鍵 ${k} が、2 つ以上の画面にある`);
    for (const s of own) need(jobs.includes(s.job), `${d.id}/${s.id}`, `業務「${s.job}」が無い`);
    for (const name of jobs) need(list.some((s) => s.job === name), d.id, `業務「${name}」の画面が無い`);
    for (const s of list) need(s.next.job !== s.job && list.some((x) => x.job === s.next.job), `${d.id}/${s.id}`, `この後の業務「${s.next.job}」の画面が無い`);
    overview(abouts[d.id], `overview/${d.id}`, jobs, list);
  }
}
if (problems.length) { console.error(`画面の例のデータに、直す所が ${problems.length} 件あります\n  ${problems.join('\n  ')}`); process.exit(1); }
const count = Object.values(all).reduce((n, d) => n + d.screens.length + (d.crafted?.length ?? 0), 0);
console.log(`画面の例のデータ: ${Object.keys(industries).length} 業種・${count} 画面と、業態 ${Object.values(abouts).reduce((n, o) => n + o.styles.length, 0)}。欠けた欄は無し`);
