// /dx-map の書体。使う字だけを切り出した woff2 と fonts.css を src/assets/dxmap/fonts/ に置いて、自前で配る。
//   node scripts/dxmap-fonts.mjs          … 画面の文に、切り出していない字が無いかを調べる（npm run build が呼ぶ）。あれば止める
//   node scripts/dxmap-fonts.mjs --make   … 切り出し直す。元の書体を Google Fonts の GitHub から読み、uv で fonttools を動かす（uv が要る）
// 入口に出る字（core）と、画面の例にだけ出る字（rest）を別のファイルに分ける。ブラウザは unicode-range を見て、要る方だけを読む。
// 紙の手書き（fonts/hand/<業種>.woff2）は、業種ごとに 1 本。紙を出すときに、その業種の 1 本だけを読む（src/pages/dxmap/paper/load.ts）。入れた字は hand.json に書く。
// 元: IBM Plex Sans JP・Archivo・Klee One（どれも SIL OFL 1.1。OFL の文は fonts/ に置いてある）
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url)), PAGE = join(ROOT, 'src/pages/dxmap'), OUT = join(ROOT, 'src/assets/dxmap/fonts');
/** 入口に出る文のあるファイル */
const CORE = ['data.ts', 'Mark.tsx', 'SkyMap.tsx', 'Ring.tsx', 'ConsultLink.tsx', 'find/Field.tsx', 'pocket/Top.tsx', 'pocket/Bar.tsx'];
const TITLE = '中小企業DXマップ';
/** 業種や画面のリンクで来た人に、最初に見せる見出し（業種の名前と「うちもこれ」）の字。その人だけが読む */
const HEADS = [...['data.ts', 'formal.ts'].flatMap((f) => readFileSync(join(PAGE, f), 'utf8').match(/(?<=')[^']+業(?=')/g)), 'うちもこれ'].join('');
const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
/** データを替えたときによく出る記号。いつも入れておく */
const MARKS = '、。・ー〜「」『』（）％：／＋－×÷→←↑↓○●△▲■□◎…¥㎡℃々〇①②③④⑤';

/** 文字列の中の字。説明の文（コメント）は画面に出ないので除く */
const lettersOf = (file) => {
  const text = readFileSync(file, 'utf8');
  return file.endsWith('.json') ? text : text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
};
/** 相談のページに足す区画（go/Consult.tsx）は、サイトの書体で出すので数えない */
const files = readdirSync(PAGE, { recursive: true }).filter((f) => /\.(tsx?|json)$/.test(f) && !['go/Consult.tsx', 'find/plain.ts', 'find/ways.json'].includes(f));
const japanese = (list) => new Set([...list.map((f) => lettersOf(join(PAGE, f))).join('')].filter((c) => c.codePointAt(0) > 0x7e && c.trim() && c !== '\ufeff'));
const core = japanese(CORE), all = new Set([...japanese(files), ...MARKS]), rest = [...all].filter((c) => !core.has(c));

/** 紙に手で書く字。紙はいつも押す前なので、業種のデータの題・気づき・押す前の中身だけを見る。紙だけにある字と、専用の画面（建設）のコードにある字を足す */
const caseFiles = files.filter((f) => /^cases\/[a-z]+\.json$/.test(f)), built = files.filter((f) => /^result\/built\//.test(f)), PAPER = '？！良注意不足りない過ぎている範囲円';
const handOf = (f) => {
  const { screens, crafted = [] } = JSON.parse(readFileSync(join(PAGE, f), 'utf8')), own = JSON.stringify([...screens, ...crafted].map(({ title, idle, mock }) => [title, idle, mock]));
  return [...new Set([...own].filter((c) => c.codePointAt(0) > 0x7e && c.trim()).concat(crafted.length ? [...japanese(built)] : [], [...MARKS, ...PAPER]))].sort();
};
const nameOf = (f) => f.slice(6, -5);

const hex = (c) => c.codePointAt(0).toString(16).toUpperCase();
function ranges(text) {
  const points = [...new Set(text)].map((c) => c.codePointAt(0)).sort((a, b) => a - b), out = [];
  for (const p of points) { const last = out.at(-1); if (last && last[1] === p - 1) last[1] = p; else out.push([p, p]); }
  return out.map(([a, b]) => `U+${a.toString(16).toUpperCase()}${b > a ? `-${b.toString(16).toUpperCase()}` : ''}`).join(',');
}

if (process.argv.includes('--make')) {
  const cache = join(ROOT, 'node_modules/.cache/dxmap-fonts');
  mkdirSync(cache, { recursive: true });
  const from = 'https://raw.githubusercontent.com/google/fonts/main/ofl/';
  await Promise.all([...['Regular', 'Medium', 'SemiBold'].map((w) => [`IBMPlexSansJP-${w}.ttf`, `ibmplexsansjp/IBMPlexSansJP-${w}.ttf`]), ['Archivo.ttf', 'archivo/Archivo%5Bwdth%2Cwght%5D.ttf'], ['KleeOne-Regular.ttf', 'kleeone/KleeOne-Regular.ttf']].map(async ([name, path]) => {
    if (existsSync(join(cache, name))) return;
    const res = await fetch(from + path);
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    writeFileSync(join(cache, name), Buffer.from(await res.arrayBuffer()));
  }));
  const coreText = ASCII + [...core].join(''), restText = rest.join(''), heads = [...new Set(HEADS)].filter((c) => !(ASCII + TITLE).includes(c)).join(''), boldRest = [...new Set(ASCII + [...all].join(''))].filter((c) => !(TITLE + heads).includes(c)).join('');
  const plan = [
    { name: 'ov-sans-jp-400-core', weight: 'Regular', css: 400, text: coreText },
    { name: 'ov-sans-jp-400-rest', weight: 'Regular', css: 400, text: restText },
    { name: 'ov-sans-jp-500-core', weight: 'Medium', css: 500, text: coreText },
    { name: 'ov-sans-jp-500-rest', weight: 'Medium', css: 500, text: restText },
    { name: 'ov-sans-jp-600-title', weight: 'SemiBold', css: 600, text: TITLE, block: true },
    { name: 'ov-sans-jp-600-heads', weight: 'SemiBold', css: 600, text: heads, block: true },
    { name: 'ov-sans-jp-600-rest', weight: 'SemiBold', css: 600, text: boldRest },
    { name: 'ov-archivo', weight: null, text: `${ASCII}¥–`, block: true },
  ];
  const hand = caseFiles.map((f) => ({ name: `hand/${nameOf(f)}`, hand: true, text: ASCII + handOf(f).join('') }));
  mkdirSync(join(OUT, 'hand'), { recursive: true });
  writeFileSync(join(cache, 'plan.json'), JSON.stringify({ files: [...plan, ...hand] }));
  console.log(execFileSync('uvx', ['--from', 'fonttools[woff]', '--with', 'brotli', 'python', join(ROOT, 'scripts/dxmap-fonts.py'), cache, OUT, join(cache, 'plan.json')], { encoding: 'utf8' }));
  writeFileSync(join(OUT, 'fonts.css'), `/* scripts/dxmap-fonts.mjs --make が作る。手で直さない */\n${plan.map((f) => f.weight === null
    ? `@font-face { font-family: "OV Archivo"; src: url(./${f.name}.woff2) format("woff2"); font-weight: 400 600; font-stretch: 112% 125%; font-display: block; }`
    : `@font-face { font-family: "OV Sans JP"; src: url(./${f.name}.woff2) format("woff2"); font-weight: ${f.css}; font-display: ${f.block ? 'block' : 'swap'}; unicode-range: ${ranges(f.text)}; }`).join('\n')}\n`);
}

if (process.argv.includes('--make')) writeFileSync(join(OUT, 'hand/hand.json'), `${JSON.stringify(Object.fromEntries(caseFiles.map((f) => [nameOf(f), handOf(f).join('')])), null, 1)}\n`);

const css = readFileSync(join(OUT, 'fonts.css'), 'utf8');
/** 太さ → 切り出してある字 */
const has = (weight) => {
  const set = new Set();
  for (const [, range] of css.matchAll(new RegExp(`font-weight: ${weight};[^}]*unicode-range: ([^;]+);`, 'g'))) for (const r of range.split(',')) { const [a, b = a] = r.slice(2).split('-').map((x) => parseInt(x, 16)); for (let p = a; p <= b; p++) set.add(p); }
  return set;
};
let bad = false;
for (const w of [400, 500, 600]) {
  const set = has(w), missing = [...all].filter((c) => !set.has(c.codePointAt(0)));
  if (missing.length) { bad = true; console.error(`dxmap-fonts: 太さ ${w} に無い字 ${missing.length} 個: ${missing.slice(0, 40).map((c) => `${c}(${hex(c)})`).join(' ')}`); }
}
const hands = JSON.parse(readFileSync(join(OUT, 'hand/hand.json'), 'utf8'));
for (const f of caseFiles) {
  const missing = handOf(f).filter((c) => !hands[nameOf(f)]?.includes(c));
  if (missing.length) { bad = true; console.error(`dxmap-fonts: 手書きの ${nameOf(f)} に無い字 ${missing.length} 個: ${missing.slice(0, 40).join(' ')}`); }
}
if (bad) { console.error('node scripts/dxmap-fonts.mjs --make で切り出し直してください'); process.exit(1); }
console.log(`dxmap-fonts: ${all.size} 字すべて切り出し済み`);
