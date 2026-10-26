// 全ページのスクリーンショットを撮る補助スクリプト（デザイン検討用。本番コードではない）
// 使い方: node design-proposals/_tools/shot.mjs <url> <出力フォルダ>
// 出力: desktop.png / desktop-01.png… (1440px幅) と mobile.png / mobile-01.png… (390px幅)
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

const [url, outDir] = process.argv.slice(2);
if (!url || !outDir) {
  console.error('usage: node shot.mjs <url> <outDir>');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const targets = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, scale: 1, slice: 1300 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, scale: 2, slice: 1000, mobile: true },
];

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
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => page.goto(url, { waitUntil: 'load' }));
  await page.evaluate(() => document.fonts && document.fonts.ready);
  // スクロールで出現する要素・遅延読み込み画像を表示させるため、一度最後までスクロールする
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += Math.floor(t.viewport.height * 0.6)) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(180);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const overflowX = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await page.screenshot({ path: join(outDir, `${t.name}.png`), fullPage: true });
  let i = 0;
  for (let y = 0; y < height; y += t.slice) {
    i += 1;
    const h = Math.min(t.slice, height - y);
    await page.screenshot({
      path: join(outDir, `${t.name}-${String(i).padStart(2, '0')}.png`),
      fullPage: true,
      clip: { x: 0, y, width: t.viewport.width, height: h },
    });
  }
  console.log(`${t.name}: ${t.viewport.width}x${height}px, ${i} slices, 横はみ出し=${overflowX}px, errors=${errors.length}`);
  for (const e of errors.slice(0, 5)) console.log('  error:', e.slice(0, 200));
  await ctx.close();
}
await browser.close();
