// 動き（WebGL・アニメーション）を確認するための撮影ツール（デザイン検討用。本番コードではない）
// 使い方: node design-proposals/_tools/frames.mjs <url> <出力フォルダ> [desktop|mobile|both]
// 出力:
//   <name>-t1.png, -t2.png, -t3.png … 読み込み後 0.4s / 1.5s / 3.5s 時点の最初の画面
//   <name>-s00.png, -s01.png …        ページを上から順にスクロールしたときの画面（スクロール連動の演出を確認）
//   <name>-move.png                    マウスを動かした後の最初の画面（マウス連動の確認）
// 標準出力: WebGL の有無、フレームレート(fps)、横はみ出し、エラー
import { createRequire } from 'node:module';
import { readdirSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

function findPlaywright() {
  const base = join(homedir(), '.npm', '_npx');
  for (const d of readdirSync(base)) {
    const p = join(base, d, 'node_modules', 'playwright');
    if (existsSync(p)) return p;
  }
  throw new Error('playwright が見つかりません。先に `npx -y playwright@1.51.1 --version` を実行してください');
}
const require = createRequire(import.meta.url);
const { chromium } = require(findPlaywright());

const [url, outDir, which = 'both'] = process.argv.slice(2);
if (!url || !outDir) {
  console.error('usage: node frames.mjs <url> <outDir> [desktop|mobile|both]');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const all = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, scale: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, scale: 2, mobile: true },
];
const targets = which === 'both' ? all : all.filter((t) => t.name === which);

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
for (const t of targets) {
  const ctx = await browser.newContext({
    viewport: t.viewport,
    deviceScaleFactor: t.scale,
    isMobile: !!t.mobile,
    hasTouch: !!t.mobile,
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  const at = async (ms) => { const w = ms - (Date.now() - t0); if (w > 0) await page.waitForTimeout(w); };
  await at(400);
  await page.screenshot({ path: join(outDir, `${t.name}-t1.png`) });
  await at(1500);
  await page.screenshot({ path: join(outDir, `${t.name}-t2.png`) });
  await at(3500);
  await page.screenshot({ path: join(outDir, `${t.name}-t3.png`) });

  const info = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const canvases = [...document.querySelectorAll('canvas')].map((el) => `${el.width}x${el.height}`);
    let frames = 0;
    const start = performance.now();
    await new Promise((res) => {
      const tick = () => { frames++; if (performance.now() - start < 2000) requestAnimationFrame(tick); else res(); };
      requestAnimationFrame(tick);
    });
    return {
      webgl: !!gl,
      canvases,
      fps: Math.round(frames / ((performance.now() - start) / 1000)),
      height: document.documentElement.scrollHeight,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    };
  });

  if (!t.mobile) {
    await page.mouse.move(t.viewport.width * 0.2, t.viewport.height * 0.3);
    await page.waitForTimeout(300);
    await page.mouse.move(t.viewport.width * 0.85, t.viewport.height * 0.75, { steps: 12 });
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(outDir, `${t.name}-move.png`) });
  }

  // スクロールしながら撮る（1画面の 0.85 倍ずつ。最大 14 枚）
  const step = Math.floor(t.viewport.height * 0.85);
  const max = Math.min(14, Math.ceil(info.height / step));
  for (let i = 0; i < max; i++) {
    await page.mouse.wheel(0, i === 0 ? 0 : step);
    await page.evaluate((y) => window.scrollTo(0, y), i * step);
    await page.waitForTimeout(650);
    await page.screenshot({ path: join(outDir, `${t.name}-s${String(i).padStart(2, '0')}.png`) });
  }
  console.log(`${t.name}: webgl=${info.webgl} canvas=[${info.canvases.join(', ')}] fps(headless, software GL)=${info.fps} height=${info.height}px 横はみ出し=${info.overflowX}px scrollShots=${max} errors=${errors.length}`);
  for (const e of errors.slice(0, 6)) console.log('  error:', e.slice(0, 240));
  await ctx.close();
}
await browser.close();
