// 同じタブで戻ってきたときに、3D が描けるまで敷く入口の絵（src/assets/dxmap/sky.webp）を撮り直す。球の配置・模型・光を変えたら動かす。
// 使い方: node design-proposals/_tools/dxmap-poster.mjs <開発サーバーの /dx-map の URL>
// 「視差効果を減らす」で開くと、動き出す前（波なし）の入口になる。縦に長めに撮り、16:9 から 4:3 近くまでの画面を端まで覆う。
// 敷く位置と大きさは、エンジンの画面合わせ（view.ts の fitSky）と同じになるように計算して、sky.css に書く
import { createRequire } from 'node:module';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.routeWebSocket(/.*/, () => {});
await page.goto(process.argv[2]);
await page.waitForSelector('[data-ready]', { timeout: 30000 });
// 入口の拡大と中心を、よくある画面で測る。--u を単位にすると、画面の大きさによらずほぼ同じになる
const fitAt = async (width, height) => {
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(400);
  const f = await page.evaluate(() => { const detail = {}; document.querySelector('.dxm-stage').dispatchEvent(new CustomEvent('dxmap:measure', { detail })); return detail.fit; });
  const u = Math.min(width / 1440, height / 810);
  return { scale: f.scale / u, x: (f.left - width / 2) / u, y: (f.top - height / 2) / u };
};
// 名前の文字は a px + b × --u で決めるので、中心の横の位置も 2 つの画面から a と b を出す
const large = await fitAt(1920, 1080), usual = await fitAt(1440, 810), px = (usual.x - large.x) * 4, shotAt = await fitAt(1440, 1000), k = usual.scale / shotAt.scale;
await page.addStyleTag({ content: '.dxm-stage > :not(canvas) { display: none !important; } .dxm-stage::before { display: none !important; }' });
await page.waitForTimeout(2500);
const out = fileURLToPath(new URL('../../src/assets/dxmap/sky.webp', import.meta.url));
const shot = await page.screenshot();
// 絵が届くまでのぼかし。4KB より小さいので、Vite が CSS に埋め込む
await sharp(shot).resize(48).blur(1.2).webp({ quality: 40 }).toFile(out.replace('sky.webp', 'sky.tiny.webp'));
const { size } = await sharp(shot).webp({ quality: 58, effort: 6, smartSubsample: true }).toFile(out);
/** grow: 絵より少し大きく敷く割合 */
const at = (grow) => {
  const w = 1440 * k * grow, h = 1000 * k * grow, x = usual.x - px - shotAt.x * k - w / 2, y = usual.y - shotAt.y * k - h / 2;
  return `calc(50vw + ${px.toFixed(1)}px + ${x.toFixed(1)} * var(--u)) calc(50vh + ${y.toFixed(1)} * var(--u)) / calc(var(--u) * ${w.toFixed(1)}) calc(var(--u) * ${h.toFixed(1)}) no-repeat`;
};
// ぼかした絵は少し大きく敷いて、絵の端と画面の端のすき間を埋める
const layers = `url(./sky.webp) ${at(1)}, url(./sky.tiny.webp) ${at(1.06)} #061021`;
writeFileSync(out.replace('sky.webp', 'sky.css'), `/* 自動で作ったファイル（design-proposals/_tools/dxmap-poster.mjs）。手で直さない。同じタブで戻ってきたときに、3D が描けるまで敷く入口の絵 */
html[data-enter='quiet'] .dxm.dxm-stage { background: ${layers}; }
/* 横に長い画面では、絵の左右の端を空の色になじませる */
@media (min-aspect-ratio: 18/10) { html[data-enter='quiet'] .dxm.dxm-stage { background: linear-gradient(90deg, #061021 1%, transparent 14%, transparent 86%, #061021 99%) ${at(1.06)}, ${layers}; } }
`);
console.log(`${out}  ${(size / 1024).toFixed(0)} KB`);
await browser.close();
