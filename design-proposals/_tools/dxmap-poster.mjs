// 3D が描けるまで敷く入口の絵（src/assets/dxmap/sky.webp）を撮り直す。球の配置・模型・光を変えたら動かす。
// 使い方: node design-proposals/_tools/dxmap-poster.mjs <開発サーバーの /dx-map の URL>
// 「視差効果を減らす」で開くと、動き出す前（行き来 0・波なし）の入口になる。16:10 で撮ると、16:9 から 16:10 の画面を端まで覆える
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.routeWebSocket(/.*/, () => {});
await page.goto(process.argv[2]);
await page.waitForSelector('[data-ready]', { timeout: 30000 });
await page.addStyleTag({ content: '.dxm-stage > :not(canvas) { display: none !important; } .dxm-stage::before { display: none !important; }' });
await page.waitForTimeout(2500);
const out = fileURLToPath(new URL('../../src/assets/dxmap/sky.webp', import.meta.url));
const shot = await page.screenshot();
// 絵が届くまでのぼかし。4KB より小さいので、Vite が CSS に埋め込む
await sharp(shot).resize(48).blur(1.2).webp({ quality: 40 }).toFile(out.replace('sky.webp', 'sky.tiny.webp'));
const { size } = await sharp(shot).resize(1920).webp({ quality: 62, effort: 6, smartSubsample: true }).toFile(out);
console.log(`${out}  ${(size / 1024).toFixed(0)} KB`);
await browser.close();
