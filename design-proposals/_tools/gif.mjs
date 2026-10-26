// 動きをGIFにする補助スクリプト（デザイン検討用）
// 使い方: node design-proposals/_tools/gif.mjs <url> <出力gif> [幅] [高さ]
// 読み込み直後から約4秒の動き → マウス移動 → ゆっくりスクロール、の順にコマを撮ってGIFにする
import { createRequire } from 'node:module';
import { readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

function findPlaywright() {
  const base = join(homedir(), '.npm', '_npx');
  for (const d of readdirSync(base)) {
    const p = join(base, d, 'node_modules', 'playwright');
    if (existsSync(p)) return p;
  }
  throw new Error('playwright not found');
}
const require = createRequire(import.meta.url);
const { chromium } = require(findPlaywright());
const [url, out, w = '1280', h = '800'] = process.argv.slice(2);
const W = Number(w), H = Number(h);
const dir = join(tmpdir(), 'gif-frames-' + process.pid);
mkdirSync(dir, { recursive: true });

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(url, { waitUntil: 'domcontentloaded' });
let n = 0;
const snap = async () => { await page.screenshot({ path: join(dir, `f${String(n++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 80 }); };
// 読み込み直後の動き（約4.5秒）
const t0 = Date.now();
while (Date.now() - t0 < 4500) { await snap(); await page.waitForTimeout(120); }
// マウスを動かす
for (let i = 0; i <= 10; i++) { await page.mouse.move(W * (0.3 + 0.05 * i), H * (0.35 + 0.03 * i)); await page.waitForTimeout(60); await snap(); }
// ゆっくりスクロール
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const end = Math.min(total, H * 5);
for (let y = 0; y <= end; y += Math.round(H / 9)) { await page.mouse.wheel(0, Math.round(H / 9)); await page.waitForTimeout(140); await snap(); }
await browser.close();

const py = `
import glob,sys
from PIL import Image
fs=sorted(glob.glob(sys.argv[1]+'/f*.jpg'))
ims=[Image.open(f).convert('RGB').resize((int(sys.argv[3]),int(int(sys.argv[3])*${H}/${W}))) for f in fs]
ims=[im.quantize(colors=200,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE) for im in ims]
ims[0].save(sys.argv[2],save_all=True,append_images=ims[1:],duration=110,loop=0,optimize=True)
print(len(ims),'frames')
`;
console.log(execFileSync('python3', ['-c', py, dir, out, '880']).toString().trim());
rmSync(dir, { recursive: true, force: true });
