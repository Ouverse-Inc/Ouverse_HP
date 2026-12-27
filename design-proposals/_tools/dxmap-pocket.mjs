// スマホ版の絵を、同じ 3D から撮る。球の材質・光・模型・盤を変えたら流す（流さないと、3D に替わる瞬間に色が変わる）。
// 使い方: node design-proposals/_tools/dxmap-pocket.mjs [balls jobs stage heroes empty]（既定は全部。約 20 秒）
//   balls: 遠くの業種の球（24 個）/ jobs: 業務の球（16 個）/ stage: 手前の球の無い盤 / heroes: 手前の球だけ（業種ごと）/ empty: 模型の入っていない手前の球（h/empty.webp。業種のリンクで来た人に、絵が届くまで出すので、小さくする）
// 先に node design-proposals/_tools/dxmap-models/pocket.mjs で模型を焼いておく（jobs は、その out/ の模型を使う）
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { createServer } from 'vite';
import { INDUSTRIES } from '../../src/pages/dxmap/data.ts';
import { JOB_BALLS } from '../../src/pages/dxmap/pocket/balls.ts';
import { browser } from './dxmap-tour.mjs';

const picked = process.argv.slice(2), does = (k) => !picked.length || picked.includes(k), root = fileURLToPath(new URL('../..', import.meta.url)), out = join(root, 'src/assets/dxmap/pocket');
mkdirSync(join(out, 'h'), { recursive: true });
const server = await createServer({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', server: { port: 0, strictPort: false, open: false, hmr: false }, cacheDir: join(root, 'node_modules/.vite-pocket'), optimizeDeps: { entries: ['design-proposals/_tools/dxmap-pocket.lab.ts'] } });
await server.listen();
const base = `http://localhost:${server.httpServer.address().port}`, page = await browser.newPage({ deviceScaleFactor: 2 });
page.on('pageerror', (e) => console.log('エラー', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
await page.route(`${base}/lab`, (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>lab</title>' }));
await page.goto(`${base}/lab`);
const ids = INDUSTRIES.map((x) => x.id), models = ids.map((id) => `/src/assets/dxmap/pocket/${id}.glbz`), kinds = JOB_BALLS.map((k) => `/design-proposals/_tools/dxmap-models/out/pocket/job-${k}.glbz`), balls = '/src/assets/dxmap/pocket/balls.webp';
const call = (name, args) => page.evaluate(async ([name, args]) => (await import('/design-proposals/_tools/dxmap-pocket.lab.ts'))[name](...args), [name, args]);
/** 2 倍で撮って、width まで縮める（stage と heroes は、3 倍の画面でもぼけないように縮めない。その分、質を 60・透け方の質を 75 に下げて、最初の絵が遅い回線で 2.5 秒を超えないようにする） */
const save = async (file, url, width, quality, alphaQuality = 75) => { const { size } = await sharp(Buffer.from(url.split(',')[1], 'base64')).resize(width).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(join(out, file)); return size; };
const kb = (n) => `${(n / 1024).toFixed(0)}KB`;
if (does('balls')) console.log('balls', kb(await save('balls.webp', await call('atlas', [models, 320, 17]), 1920, 76)));
if (does('jobs')) console.log('jobs', kb(await save('jobs.webp', await call('atlas', [kinds, 256, 24]), 1536, 84)));
// 絵の大きさと、球の置き場所。pocket.css の .pk-far・.pk-near の割合（R の 6.667 倍・3.1 倍）と同じ
if (does('stage')) { const [url] = await call('still', ['rest', [2], models, balls, 900, 760, { x: 450, foot: 600, R: 135 }]); console.log('stage', kb(await save('stage.webp', url, 1800, 60))); }
const R = 560 / 3.1, hero = (what, picks) => call('still', [what, picks, models, balls, 560, 600, { x: 280, foot: 2.68 * R, R }]);
if (does('empty')) { const [url] = await hero('empty', [2]); console.log('empty', kb(await save('h/empty.webp', url, 840, 50, 40))); }
if (does('heroes')) {
  const shots = await hero('hero', ids.map((_, i) => i)), sizes = await Promise.all(shots.map((url, i) => save(`h/${ids[i]}.webp`, url, 1120, 60)));
  console.log('heroes', kb(sizes.reduce((a, b) => a + b)), '最大', kb(Math.max(...sizes)));
}
await browser.close();
await server.close();
