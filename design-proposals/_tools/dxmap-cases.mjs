// 調べた事例のデータ（1 業種 1 ファイルの JSON）を、画面が読む形（src/pages/dxmap/cases/<業種 id>.json）に直す。
// 使い方: node design-proposals/_tools/dxmap-cases.mjs <事例の JSON のフォルダ> <validate.mjs> [業種 id…]
// 取り組んだ会社の名前・規模・効果の数字と、社内の対応表（covers）は、ここで落とす。残すのは、画面に要る欄と、出典の題・公開元・リンクだけ。
// 業種の全体の話（業態・打合せの問い・お金の流れなど）は、別の置き場（overview/<業種 id>.json）に分けて書く。問いの折り返しと入口の文（ask.text・ask.go）は手で決めたものなので、文が変わらない間は、いまの JSON から引き継ぐ。
// 先に validate.mjs を流し、エラーのある業種は書き出さない。
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INDUSTRIES } from '../../src/pages/dxmap/data.ts';
import { FORMAL } from '../../src/pages/dxmap/formal.ts';
import { withMarks, withStock } from './dxmap-marks.mjs';

const [from, validate, ...only] = process.argv.slice(2);
const place = (name) => { const dir = fileURLToPath(new URL(`../../src/pages/dxmap/${name}/`, import.meta.url)); mkdirSync(dir, { recursive: true }); return (id, data) => writeFileSync(join(dir, `${id}.json`), `${JSON.stringify(data, null, 1)}\n`); };
const writeCases = place('cases'), writeOverview = place('overview');
/** 問いを、いまの JSON の折り返しで分ける。文が変わったら 1 続きのまま書き、知らせる */
const askOf = (id, ask) => {
  const file = fileURLToPath(new URL(`../../src/pages/dxmap/overview/${id}.json`, import.meta.url)), old = existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).ask, same = old && old.text.join('') === ask.text;
  if (!same) console.log(`… ${id}: 問いの折り返す所（ask.text）を決める`);
  return { text: same ? old.text : [ask.text], job: ask.job, screen: ask.screen, ...(same && old.go && { go: old.go }) };
};
/** いまの JSON の画面（id → 画面） */
const keptScreens = (id) => { const file = fileURLToPath(new URL(`../../src/pages/dxmap/cases/${id}.json`, import.meta.url)); return new Map((existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).screens : []).map((s) => [s.id, s])); };
/** 書き出す欄。ここに無い欄は落とす */
const SCREEN = ['id', 'job', 'title', 'kind', 'trouble', 'change', 'users', 'touch', 'pain', 'pains', 'paper', 'idle', 'mock', 'result', 'after', 'next', 'rule'];
const OVERVIEW = ['purpose', 'styles', 'ask', 'measure', 'money', 'links', 'ai', 'also', 'terms'];
const pick = (from, keys) => Object.fromEntries(keys.filter((k) => from[k] !== undefined).map((k) => [k, from[k]]));
const ids = only.length ? only : readdirSync(from).filter((f) => /^[a-z]+\.json$/.test(f)).map((f) => f.slice(0, -5));
/** ひな形のある型（src/pages/dxmap/result/kinds） */
const KINDS = ['board', 'match', 'capture', 'stock', 'inspect', 'forecast', 'map', 'ledger', 'talk', 'sheet', 'sensor', 'timeline', 'margin'];
const NAMES = new Map(INDUSTRIES.map((d) => [d.id, d.name]));
let bad = 0;
// validate.mjs は、自分の隣のフォルダ（out・v2・v3 のどれか）と、iro/ の元の資料を調べる
const room = mkdtempSync(join(tmpdir(), 'dxmap-cases-'));
cpSync(validate, join(room, 'validate.mjs'));
for (const name of ['out', 'v2', 'v3']) cpSync(from, join(room, name), { recursive: true });
if (existsSync(join(dirname(validate), 'iro'))) cpSync(join(dirname(validate), 'iro'), join(room, 'iro'), { recursive: true });
for (const id of ids) {
  try {
    execFileSync(process.execPath, [join(room, 'validate.mjs'), id], { encoding: 'utf8' });
  } catch (e) {
    bad++;
    console.log(`✗ ${e.stdout || e.message}`);
    continue;
  }
  const d = JSON.parse(readFileSync(join(from, `${id}.json`), 'utf8')), cases = new Map(d.cases.map((c) => [c.id, c]));
  const text = (job) => pick(job, ['name', 'sub', 'pain']);
  const sources = (list) => {
    const seen = new Map(list.map((c) => cases.get(c)).map((c) => [c.url, { title: c.label ?? c.sourceTitle, publisher: c.publisher, url: c.url }]));
    return [...seen.values()];
  };
  // ひな形をまだ作っていない型の画面は、入れずに知らせる
  const later = d.screens.filter((s) => !KINDS.includes(s.kind));
  if (later.length) console.log(`… ${id}: ひな形がまだ無いので外した: ${later.map((s) => `${s.job}（${s.kind}）`).join('・')}`);
  // 見せ方の欄（印・地図の地・書類の様式）を足す。文が変わっていなければ、いまの JSON の欄を引き継ぐ
  const kept = keptScreens(id);
  const screens = d.screens.filter((s) => KINDS.includes(s.kind)).map((s) => ({ ...withStock(withMarks(pick(s, SCREEN), kept.get(s.id))), sources: sources(s.cases) }));
  if (id === 'common') writeCases(id, { id, screens });
  else {
    if (d.short && NAMES.get(id) !== d.short) console.log(`… ${id}: 短い名前が data.ts と違う: ${d.short}`);
    if ((FORMAL[id] ?? NAMES.get(id)) !== d.name) console.log(`… ${id}: 正式な名前が formal.ts と違う: ${d.name}`);
    writeCases(id, { id, page: d.page, flow: d.flow.map(text), core: text(d.core), screens, crafted: d.crafted?.map((s) => withStock(pick(s, SCREEN))) });
    if (d.purpose) writeOverview(id, { id, ...pick(d, OVERVIEW), ask: askOf(id, d.ask), ai: pick(d.ai, ['text', 'job', d.ai.screen ? 'screen' : '']) });
  }
  console.log(`✓ ${id}: 画面 ${screens.length}・出典 ${new Set(screens.flatMap((s) => s.sources.map((x) => x.url))).size}`);
}
rmSync(room, { recursive: true });
process.exit(bad ? 1 : 0);
