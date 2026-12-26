// 調べた事例のデータ（1 業種 1 ファイルの JSON）を、画面が読む形（src/pages/dxmap/cases/<業種 id>.json）に直す。
// 使い方: node design-proposals/_tools/dxmap-cases.mjs <事例の JSON のフォルダ> <validate.mjs> [業種 id…]
// 取り組んだ会社の名前・規模・効果の数字は、ここで落とす。残すのは、画面に要る欄と、出典の題・公開元・リンクだけ。
// 先に validate.mjs を流し、エラーのある業種は書き出さない。
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [from, validate, ...only] = process.argv.slice(2);
const to = fileURLToPath(new URL('../../src/pages/dxmap/cases/', import.meta.url));
mkdirSync(to, { recursive: true });
const ids = only.length ? only : readdirSync(from).filter((f) => /^[a-z]+\.json$/.test(f)).map((f) => f.slice(0, -5));
/** ひな形のある型（src/pages/dxmap/mocks/MockScreen.tsx） */
const KINDS = ['board', 'match', 'capture', 'stock', 'inspect', 'forecast', 'map', 'ledger', 'talk', 'sheet', 'sensor', 'timeline', 'margin'];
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
  const text = ({ name, sub }) => ({ name, sub });
  const sources = (list) => {
    const seen = new Map(list.map((c) => cases.get(c)).map((c) => [c.url, { title: c.label ?? c.sourceTitle, publisher: c.publisher, url: c.url }]));
    return [...seen.values()];
  };
  // ひな形をまだ作っていない型の画面は、入れずに知らせる
  const later = d.screens.filter((s) => !KINDS.includes(s.kind));
  if (later.length) console.log(`… ${id}: ひな形がまだ無いので外した: ${later.map((s) => `${s.job}（${s.kind}）`).join('・')}`);
  const screens = d.screens.filter((s) => KINDS.includes(s.kind)).map(({ id, job, title, kind, trouble, change, users, touch, mock, idle, after, cases }) => ({ id, job, title, kind, trouble, change, users, touch, mock, idle, after, sources: sources(cases) }));
  const out = id === 'common' ? { id, screens } : { id, ...(d.short && { name: d.name }), flow: d.flow.map(text), core: text(d.core), screens };
  writeFileSync(join(to, `${id}.json`), `${JSON.stringify(out, null, 1)}\n`);
  console.log(`✓ ${id}: 画面 ${screens.length}・出典 ${new Set(screens.flatMap((s) => s.sources.map((x) => x.url))).size}`);
}
rmSync(room, { recursive: true });
process.exit(bad ? 1 : 0);
