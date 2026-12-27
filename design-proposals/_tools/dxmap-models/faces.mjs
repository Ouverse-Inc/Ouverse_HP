// 裏向きの面が見えている所を、機械で調べる。使い方: node faces.mjs <出力フォルダ> [--site=<src/assets/dxmap の代わりのフォルダ>] [id …]（id を省くと 24 業種と 16 の業務）
//   業種は、サイトが読む 3 種類（細かい版・軽い版・スマホ用）、業務は軽い版を、 21 の向きから描き、裏の面が手前に来た画素が、模型の画素の何 % あるかを出す。
//   LIMIT を超えた物があれば 1 で終わる。写し（裏の所をピンクに塗った物）を <出力フォルダ>/faces-<種類>.png に置く
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

/** 許す量（%）。細い手すりの継ぎ目のような、1 画素ずつの点だけなら 0.2 前後。いちばん多いのは、花びらの裏が点々と残る life の細かい版 */
const LIMIT = 0.6;
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), args = process.argv.slice(2);
const site = args.find((a) => a.startsWith('--site='))?.slice(7) ?? join(ROOT, 'src/assets/dxmap'), [out, ...named] = args.filter((a) => !a.startsWith('--'));
const ids = named.length ? named : ['industries', 'jobs'].flatMap((d) => readdirSync(new URL(`./${d}/`, import.meta.url)).filter((f) => f.endsWith('.py')).map((f) => f.slice(0, -3)));
const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

mkdirSync(out, { recursive: true });
const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 0, open: false, fs: { strict: false } } });
await server.listen();
const base = `http://localhost:${server.httpServer.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error('ERR', e.message));
await page.goto(`${base}/design-proposals/_tools/dxmap-models/faces.html`);
await page.waitForFunction(() => 'count' in window);
const KINDS = { full: (id) => `${id}.full.glbz`, lite: (id) => `${id}.lite.glbz`, pocket: (id) => `pocket/${id}.glbz` }, rows = {};
let bad = 0;
for (const [kind, file] of Object.entries(KINDS)) {
  const pngs = [], mine = ids.filter((id) => kind === 'lite' || !id.startsWith('job-'));
  if (!mine.length) continue;
  for (const id of mine) {
    const r = await page.evaluate((u) => window.count(u), `${base}/@fs${encodeURI(join(site, file(id)))}`);
    pngs.push(r.png);
    (rows[id] ??= {})[kind] = r;
  }
  const url = await page.evaluate(async ({ pngs, ids }) => {
    const COL = Math.min(4, pngs.length), W = 512, H = 280, s = document.createElement('canvas'), c = s.getContext('2d');
    s.width = COL * W; s.height = Math.ceil(pngs.length / COL) * H; c.fillStyle = '#0a1424'; c.fillRect(0, 0, s.width, s.height); c.font = '18px sans-serif'; c.fillStyle = '#fff';
    for (const [i, png] of pngs.entries()) { const im = new Image(); im.src = png; await im.decode(); c.drawImage(im, (i % COL) * W, Math.floor(i / COL) * H + 24); c.fillText(ids[i], (i % COL) * W + 8, Math.floor(i / COL) * H + 18); }
    return s.toDataURL('image/png');
  }, { pngs, ids: mine });
  writeFileSync(join(out, `faces-${kind}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
await server.close();
const pct = (x) => (x * 100).toFixed(2).padStart(6);
console.log(`${'平均 % / いちばん多い向き %'.padEnd(10)}  細かい版 | 軽い版 | スマホ用`);
for (const [id, r] of Object.entries(rows)) {
  const cells = Object.keys(KINDS).map((k) => {
    const x = r[k];
    if (!x) return ' '.repeat(31);
    const over = x.share * 100 > LIMIT; bad += over; const top = Object.entries(x.by).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n]) => n).join('・'); return `${pct(x.share)}/${pct(x.worst)}${over ? '✗' : ' '} ${x.share > 0.001 ? top.padEnd(16) : ''.padEnd(16)}`; });
  console.log(`${id.padEnd(14)} ${cells.join(' | ')}`);
}
console.log(bad ? `✗ ${LIMIT}% を超えた物 ${bad}` : `✓ すべて ${LIMIT}% 以下`);
process.exit(bad ? 1 : 0);
