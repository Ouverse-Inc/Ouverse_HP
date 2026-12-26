// モデルの画面の写しを撮る。使い方: node shots.mjs <vite dev の URL> <出力フォルダ> <id …>
//   先に build.mjs で out/ を作り、リポジトリの直下で npx vite --port <空いているポート> --no-open を動かしておく。
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const [base, out, ...ids] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
page.on('pageerror', (e) => console.error('ERR', e.message));
await page.goto(`${base}/design-proposals/_tools/dxmap-models/view.html`);
await page.waitForFunction(() => 'sheet' in window);
for (const id of ids) {
  await page.evaluate((i) => window.sheet(i, true), id);
  await page.screenshot({ path: join(out, `${id}.png`) });
  console.log(join(out, `${id}.png`));
}
await browser.close();
