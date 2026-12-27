// /dx-map を開いた直後（読み込みの輪・波・開き方ごとの始まり方）を確かめる。使い方: node design-proposals/_tools/dxmap-gate.mjs build <出力フォルダ> [frames align ways direct broken]（既定は全部。約 4 分。分けて同時に流すと、時間の数字が悪くなる）
//   先に npx vite build && node scripts/prerender-meta.mjs。build/ を、本番と同じに圧縮して配りながら開く
//   frames: 15Mbps・4G 相当（1.6Mbps）・手元の速さの 3 つで、PC とスマホの 0〜8 秒のコマを撮って 1 枚に並べる。字と盤が出るまでの時間・字の欠け・位置のずれ・輪が戻らないこと
//   align:  HTML の輪と 3D の輪のずれ（ring.css の式と、three/dxmap/view.ts の fitSky が合っているか）。12 の大きさ
//   ways:   読み直し・戻る・トップから来る・業種のリンク・画面の例の読み直し・動きを減らす設定・3D の無い端末・JS が来る前に一覧を押す
//   direct: 24 業種・業態・画面の一覧のリンクと、画面の例の読み直し。見出しと「戻る」が 1 秒以内に最終の位置へ出る・入口の物と違う業種の球を 1 コマも出さない
//   broken: JS や絵が届かない・遅れて届く・ほかのページへ移った後
// 問題があれば終了コード 1。数字は GPU と CPU の速さで変わるので、機種の名前と一緒に書く
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import sharp from 'sharp';
import { JOB, asked, browser, fail, isBad, isSmall, out, url as build } from './dxmap-tour.mjs';

mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' }, small = new Map();
const server = createServer(async (q, r) => {
  const path = new URL(q.url, 'http://x').pathname, file = path === '/' ? '/index.html' : extname(path) ? path : `${path}.html`;
  try {
    let body = await readFile(join(build, file));
    const head = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/assets/') ? 'public,max-age=31536000,immutable' : 'public,max-age=0,must-revalidate' };
    if (/\.(html|js|css|svg|json)$/.test(file)) { if (!small.has(file)) small.set(file, brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })); body = small.get(file); head['content-encoding'] = 'br'; }
    r.writeHead(200, { ...head, 'content-length': body.length }).end(body);
  } catch { r.writeHead(404).end(); }
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = `http://127.0.0.1:${server.address().port}`, url = `${base}/dx-map`;

function sheet(title) { const log = []; return { ok(what, good, more = '') { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good || !more ? '' : `｜${more}`}`); }, end() { console.log(`${title}\n${log.join('\n')}`); } }; }
/** 開いた直後に起きたことを、ページの中で書き留める */
const spy = () => {
  const seen = window.seen = { ring: [], lit: [], shift: 0, from: [], type: 0, live: 0 }, now = () => Math.round(performance.now());
  new MutationObserver(() => {
    const root = document.documentElement, gate = root.dataset.gate ?? '', main = document.querySelector('main.dxm'), lit = Number(root.style.getPropertyValue('--lit') || 0);
    if (gate !== (seen.ring.at(-1)?.[1] ?? '')) seen.ring.push([now(), gate]);
    if (gate && lit !== seen.lit.at(-1)?.[1]) seen.lit.push([now(), lit]);
    if (!seen.type && main && window.typed && !root.dataset.type) seen.type = now();
    window.typed ||= !!root.dataset.type;
    if (!seen.live && main?.matches('[data-ready], [data-live]')) seen.live = now();
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-gate', 'data-type', 'style', 'data-ready', 'data-live'] });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.sources.some((s) => s.node)) continue; /* 盤を暗くする幕（::after）だけなら、目に見えない */ seen.shift += e.value; seen.from.push(`${Math.round(e.startTime)}ms ${e.sources.map((s) => s.node?.className || s.node?.nodeName).join('+')}`); } }).observe({ type: 'layout-shift', buffered: true });
};
const NETS = { '15Mbps': [15000, 40], '4G 相当': [1600, 150], 手元: null };
const throttle = (cdp, [kbps, latency]) => cdp.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: kbps * 125, uploadThroughput: kbps * 60 });
async function visit(size, { net, calm = false, webgl = true, dpr } = {}) {
  const [width, height] = size.split('x').map(Number), phone = isSmall(size), context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr ?? (phone ? 3 : 1), isMobile: phone, hasTouch: phone, reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await context.newPage(), cdp = await context.newCDPSession(page), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 160)); });
  await page.addInitScript(spy);
  if (!webgl) await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...more) { return /webgl/.test(kind) ? null : get.call(this, kind, ...more); }; });
  await cdp.send('Network.enable');
  if (net) await throttle(cdp, net);
  return { page, cdp, errors, phone, context, live: () => page.waitForSelector('main:is([data-ready], [data-live])', { timeout: 30000 }), seen: () => page.evaluate(() => window.seen) };
}

/* ---- コマ ---- */
const LIMITS = { '15Mbps': { type: 1000, pc: 3500, sp: 3000 }, '4G 相当': { type: 1000, pc: 7000, sp: 7000 }, 手元: { type: 1000, pc: 1700, sp: 1700 } }, AT = [150, 400, 700, 1000, 1300, 1500, 1700, 1900, 2300, 3000, 4000, 5000, 6200, 6500, 7000, 7900];
async function frames(size, name) {
  const { ok, end } = sheet(`コマ ${size} ${name}`), { page, cdp, errors, phone, seen, context } = await visit(size, { net: NETS[name] }), shots = [], [w, h] = size.split('x').map(Number);
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  cdp.on('Page.screencastFrame', (e) => { shots.push([e.metadata.timestamp * 1000, e.data]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: w, maxHeight: h });
  await page.goto(url, { waitUntil: 'commit' });
  const from = await page.evaluate(() => performance.timeOrigin);
  await page.waitForTimeout(8100);
  await cdp.send('Page.stopScreencast');
  const s = await seen(), limit = LIMITS[name], lit = s.lit.map((x) => x[1]), on = s.ring.find((x) => x[1] === 'on')?.[0], full = s.ring.find((x) => x[1] === 'full')?.[0], wide = phone ? 180 : 420, tall = Math.round((h / w) * wide) + 20, columns = phone ? 8 : 4;
  ok(`題と一覧 ${s.type}ms（${limit.type}ms まで）`, s.type > 0 && s.type <= limit.type);
  ok(`盤 ${s.live}ms（${limit[phone ? 'sp' : 'pc']}ms まで）・送った量 ${Math.round(bytes / 1024)}KB`, s.live > 0 && s.live <= limit[phone ? 'sp' : 'pc']);
  ok(`輪は ${on}〜${full}ms の 1 回だけ。出したら 800ms は見せる`, s.ring.map((x) => x[1]).join() === 'wait,on,full,' && full - on >= 780, JSON.stringify(s.ring));
  ok(`灯った目は戻らない（${lit.length} 段で 24 まで）`, lit.every((x, i) => !i || x >= lit[i - 1]) && lit.at(-1) === 24, lit.join());
  ok(`位置のずれ ${s.shift.toFixed(4)}・エラー ${errors.length}`, s.shift < 0.001 && !errors.length, [...s.from, ...errors].join(' / '));
  const tiles = await Promise.all(AT.map(async (t, i) => {
    const [when, data] = shots.filter((x) => x[0] - from <= t).at(-1) ?? shots[0];
    return { input: await sharp({ create: { width: wide, height: tall, channels: 3, background: '#fff' } }).composite([{ input: await sharp(Buffer.from(data, 'base64')).resize(wide, tall - 20, { fit: 'fill' }).toBuffer(), left: 0, top: 20 }, { input: Buffer.from(`<svg width="${wide}" height="20"><text x="4" y="15" font-size="13" font-family="Hiragino Sans">${t}ms（${Math.max(0, Math.round(when - from))}）</text></svg>`), left: 0, top: 0 }]).png().toBuffer(), left: (i % columns) * (wide + 6), top: Math.floor(i / columns) * (tall + 6) };
  }));
  await sharp({ create: { width: columns * (wide + 6), height: Math.ceil(AT.length / columns) * (tall + 6), channels: 3, background: '#888' } }).composite(tiles).jpeg({ quality: 88 }).toFile(join(out, `frames-${phone ? 'sp' : 'pc'}-${{ '15Mbps': '15m', '4G 相当': '4g', 手元: 'local' }[name]}.jpg`));
  await context.close();
  end();
}

/* ---- 輪のずれ ---- */
async function align() {
  const { ok, end } = sheet('HTML の輪と 3D の輪のずれ（1.5px まで）'), run = async (size) => {
    const [wh, dpr] = size.split('@'), { page, context } = await visit(wh, { dpr: Number(dpr), net: NETS['15Mbps'] }); // 手元の速さでは、輪を見せる 0.4 秒より先に 3D がそろうことがある
    // 満ちてから波が出るまでの 200ms で止める
    await page.addInitScript(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => (ms === 200 && document.documentElement.dataset.gate === 'full' ? ((window.held = true), 0) : real(f, ms, ...a)); });
    await page.goto(url, { waitUntil: 'commit' }); await page.waitForFunction(() => window.held, null, { timeout: 20000 }); await page.waitForTimeout(400);
    const clip = await page.evaluate(() => { const r = document.querySelector('.dxm-gate svg').getBoundingClientRect(); return { x: r.x - 10, y: r.y - 10, width: r.width + 20, height: r.height + 20 }; });
    const shot = async (css) => { const s = await page.addStyleTag({ content: `.pk-stage::after, .pk-stage::before { display: none !important; } ${css}` }); await page.waitForTimeout(350); const image = await page.screenshot({ clip }); await s.evaluate((e) => e.remove()); const { data, info: { width: w, height: h } } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true }), gold = new Float32Array(w * h); for (let i = 0; i < gold.length; i++) gold[i] = Math.min(200, Math.max(0, data[i * 3] - data[i * 3 + 2] * 0.75 - 30)); return { gold, w, h }; };
    const solid = await shot('.dxm-gate svg { visibility: hidden !important; }'), flat = await shot('canvas { opacity: 0 !important; } .dxm-gate svg { filter: none !important; }'), { w, h } = flat, n = Math.round(4 * Number(dpr));
    let best = [-1, 0, 0];
    for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) { let sum = 0; for (let y = n; y < h - n; y++) for (let x = n; x < w - n; x++) { const g = flat.gold[y * w + x]; if (g) sum += g * solid.gold[(y + dy) * w + x + dx]; } if (sum > best[0]) best = [sum, dx, dy]; }
    const [, x, y] = best.map((v) => v / Number(dpr));
    ok(`${size}: 横 ${x.toFixed(2)}・縦 ${y.toFixed(2)}`, best[0] > 0 && Math.hypot(x, y) <= 1.5);
    await context.close();
  }, sizes = ['1440x810@1', '1920x1080@1', '2560x1440@1', '1280x720@2', '1240x700@1', '1512x860@2', '390x844@3', '360x640@3', '844x390@3', '768x1024@2', '1180x820@2', '1366x625@1'];
  for (let i = 0; i < sizes.length; i += 4) await Promise.all(sizes.slice(i, i + 4).map(run));
  end();
}

/* ---- 開き方 ---- */
const never = (s) => !s.ring.some((x) => x[1] === 'on');
async function ways(size) {
  const { ok, end } = sheet(`開き方 ${size}`), wait = (page, ms) => page.waitForTimeout(ms), phone = isSmall(size), shot = (page, name) => page.screenshot({ path: join(out, `ways-${phone ? 'sp' : 'pc'}-${name}.png`) }), at = (page) => page.locator('main.dxm').getAttribute('data-view');
  await Promise.all([
    async () => { // 読み直し・ほかのページから戻る
      const v = await visit(size, { net: NETS['15Mbps'] });
      await v.page.goto(url); await v.live(); await wait(v.page, 1800);
      await v.page.reload({ waitUntil: 'commit' }); await wait(v.page, 250); await shot(v.page, 'reload-250'); await v.live(); await wait(v.page, 500);
      ok('読み直しでは、輪を出さない', never(await v.seen()), JSON.stringify(await v.seen()));
      await v.page.goto(`${base}/privacy`); await wait(v.page, 800); await v.page.goBack({ waitUntil: 'commit' }); await v.live(); await wait(v.page, 500);
      ok('ほかのページから戻っても、輪を出さない', never(await v.seen()), JSON.stringify(await v.seen()));
      ok(`読み直しと戻るで、エラーは ${v.errors.length}`, !v.errors.length, v.errors.join(' / ')); await v.context.close();
    },
    ...['#construction', '#construction/1'].map((hash, k) => async () => { // 業種と業態のリンク
      const v = await visit(size, { net: NETS['15Mbps'] }), read = () => v.page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\.glbz/.test(e.name) && e.startTime < window.seen.live - 30).map((e) => e.name.split('/').pop()).filter((x) => !/^(construction|job)/.test(x)));
      await v.page.goto(url + hash, { waitUntil: 'commit' });
      for (const ms of [400, 800]) { await wait(v.page, 400); await shot(v.page, `link${k}-${ms}`); }
      await v.live(); await wait(v.page, 1500); await shot(v.page, `link${k}-end`);
      const s = await v.seen(), before = await read();
      ok(`${hash}: 輪を出さず、業種で始まる（盤 ${s.live}ms・ずれ ${s.shift.toFixed(3)}）`, never(s) && (await at(v.page)) === 'industry' && s.shift < 0.02, `${JSON.stringify(s.ring)} ${await at(v.page)} ${s.from.join(' / ')}`);
      ok(`${hash}: 見え始めるまでに、ほかの業種の模型を読まない`, !before.length, before.join()); ok(`${hash}: エラーは ${v.errors.length}`, !v.errors.length, v.errors.join(' / ')); await v.context.close();
    }),
    async () => { // 画面の例を開いたまま読み直す
      const v = await visit(size, { net: NETS['15Mbps'] });
      await v.page.goto(`${url}#construction`); await v.live(); await wait(v.page, 1500); await v.page.locator(JOB(phone)).first().evaluate((e) => e.click()); await v.page.waitForSelector('[data-view="screen"] .res'); await wait(v.page, 1500);
      await v.page.reload({ waitUntil: 'commit' }); await wait(v.page, 450); await shot(v.page, 'screen-450'); await v.page.waitForSelector('[data-view="screen"] .res'); await wait(v.page, 200); await shot(v.page, 'screen-open'); await wait(v.page, 2500); await shot(v.page, 'screen-end');
      const s = await v.seen(); ok(`画面の例を読み直しても、輪を出さず同じ画面で始まる（ずれ ${s.shift.toFixed(3)}）`, never(s) && s.shift < 0.02, `${JSON.stringify(s.ring)} ${s.from.join(' / ')}`); ok(`画面の例の読み直しで、エラーは ${v.errors.length}`, !v.errors.length, v.errors.join(' / ')); await v.context.close();
    },
    async () => { // 動きを減らす
      const v = await visit(size, { net: NETS['15Mbps'], calm: true });
      await v.page.goto(url); await v.live(); await wait(v.page, 60); await shot(v.page, 'calm-60'); await wait(v.page, 340); await shot(v.page, 'calm-400');
      const s = await v.seen(), end = s.ring.at(-1);
      ok(`動きを減らす設定では、波を待たずに替える（輪が消えて ${Math.abs(end?.[0] - s.live)}ms）`, end?.[1] === '' && Math.abs(end[0] - s.live) < 60, JSON.stringify(s.ring)); ok(`動きを減らす設定で、エラーは ${v.errors.length}`, !v.errors.length, v.errors.join(' / ')); await v.context.close();
    },
    async () => { // 3D の無い端末
      const v = await visit(size, { net: NETS['15Mbps'], webgl: false }), read = [];
      v.page.on('request', (r) => { if (/\.glbz|glass-/.test(r.url())) read.push(r.url().split('/').pop()); });
      await v.page.goto(url); await v.page.waitForSelector('.pk-near', { state: 'attached' }); await wait(v.page, 1500); await shot(v.page, 'flat');
      const s = await v.seen(); ok('3D の無い端末では、輪を出さず絵で始まる。3D を読まない', never(s) && !read.length && /url/.test(await v.page.evaluate(() => getComputedStyle(document.querySelector('.pk-near')).backgroundImage)), `${JSON.stringify(s.ring)} ${read.join()}`); await v.context.close();
    },
    async () => { // JS が来る前に、一覧を押す
      const v = await visit(size, { net: NETS['4G 相当'] });
      await v.page.goto(url, { waitUntil: 'commit' });
      const row = v.page.locator('#dxm-shell :is(.dxm-rail button, .pk-orb)').nth(3); await row.waitFor({ state: 'attached', timeout: 5000 }); await v.page.waitForFunction(() => window.seen.type, null, { timeout: 5000 });
      const pressed = await v.page.evaluate(() => { const early = !!document.getElementById('dxm-shell'); document.querySelectorAll('#dxm-shell .dxm-rail button, #dxm-shell .pk-orb')[3].click(); return early && Math.round(performance.now()); });
      await v.page.waitForFunction(() => document.querySelector('main.dxm')?.dataset.view === 'industry' && !document.getElementById('dxm-shell'), null, { timeout: 15000 }); const when = await v.page.evaluate(() => Math.round(performance.now())); await wait(v.page, 5000); await shot(v.page, 'early');
      ok(`JS が来る前（${pressed}ms）に押した業種へ入る（${when}ms）`, (await v.page.evaluate(() => location.hash)) === '#manufacturing', await v.page.evaluate(() => location.hash)); ok(`先に押しても、エラーは ${v.errors.length}`, !v.errors.length, v.errors.join(' / ')); await v.context.close();
    },
    async () => { // トップのページから来る
      const v = await visit(size, { net: NETS['15Mbps'] });
      await v.page.goto(`${base}/`); await wait(v.page, 1500);
      await v.page.evaluate(() => { history.pushState(null, '', '/dx-map'); dispatchEvent(new PopStateEvent('popstate')); });
      await v.live(); await wait(v.page, 1500); await shot(v.page, 'inside'); const s = await v.seen();
      ok('サイトの中から移ってきても、輪か盤が出る', s.live > 0 && s.ring.filter((x) => x[1] === 'on').length <= 1, JSON.stringify(s.ring)); await v.context.close();
    },
  ].map((run) => run().catch((e) => ok('最後まで流れる', false, e.message.slice(0, 300)))));
  end();
}

/* ---- 業種や画面のリンクで直に来る ---- */
/** コマごとに、見えている見出し・「戻る」・手前の球の絵・入口の物を書き留める */
const watchHead = () => {
  const log = window.heads = [], see = (e) => !!e && document.documentElement.dataset.type !== 'wait' && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), spot = (e) => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)].join(); };
  let was = '';
  const look = () => {
    requestAnimationFrame(look);
    const main = document.querySelector('main.dxm');
    if (!main) return;
    const one = (q) => [...main.querySelectorAll(q)].find(see), head = one('.pk-head h1 > span, .pk-job small, .dxm-name, .dxm-lists h1'), back = one('.pk-back, .dxm-back'), near = one('.pk-near'), near2 = near && /(\w+)-[\w-]+\.webp/.exec(getComputedStyle(near).backgroundImage)?.[1];
    const now = { name: head?.textContent ?? '', at: head ? spot(head) : '', back: back ? spot(back) : '', ball: near2 ?? '', entry: [...main.querySelectorAll('.dxm-title, .dxm-rail, .pk-ttl, .pk-who, .pk-all')].filter(see).map((e) => e.className).join() }, key = JSON.stringify(now);
    if (key !== was) { was = key; log.push({ ms: Math.round(performance.now()), ...now }); }
  };
  requestAnimationFrame(look);
};
async function direct(name) {
  const { ok, end } = sheet(`直に来る ${name}`), ids = [...(await readFile(new URL('../../src/pages/dxmap/data.ts', import.meta.url), 'utf8')).matchAll(/\bid: '(\w+)'/g)].map((m) => m[1]), times = [];
  const run = async (size, tail, id) => {
    const reload = tail === 'screen', v = await visit(size, { net: reload ? null : NETS[name] }), sp = v.phone;
    await v.page.addInitScript(watchHead);
    if (reload) { // 画面の例を開いたまま、何も読んでいない端末で読み直す。前のページが読み終えてから回線を絞る（読みかけの分が、次のページの帯域を取る）
      await v.page.goto(`${url}#${id}`); await v.live(); await v.page.waitForTimeout(1200); await v.page.locator(JOB(sp)).first().evaluate((e) => e.click()); await v.page.waitForSelector('[data-view="screen"] .res'); await v.page.waitForTimeout(1500);
      await v.cdp.send('Network.clearBrowserCache'); await throttle(v.cdp, NETS[name]); await v.page.reload({ waitUntil: 'commit' });
    } else await v.page.goto(url + tail, { waitUntil: 'commit' });
    await v.page.waitForFunction((deep) => document.querySelector(deep ? '[data-view="screen"] .res' : 'main:is([data-ready], [data-live])') && !document.getElementById('dxm-shell'), sp && reload, { timeout: 30000 }).catch(() => {}); await v.page.waitForTimeout(400);
    const heads = await v.page.evaluate(() => window.heads), s = await v.seen(), first = heads.find((h) => h.name && h.back), named = heads.filter((h) => h.name), balls = [...new Set(heads.map((h) => h.ball).filter(Boolean))], list = tail.startsWith('?go');
    times.push(first?.ms ?? 1e9);
    const bad = [first?.ms <= 1000 ? '' : `見出し ${first?.ms}ms`, new Set(named.map((h) => h.at)).size === 1 ? '' : `見出しが動く ${named.map((h) => `${h.ms}:${h.at}`)}`, new Set(heads.filter((h) => h.back).map((h) => h.back)).size === 1 ? '' : '「戻る」が動く', new Set(named.map((h) => h.name)).size === 1 ? '' : `名前が替わる ${[...new Set(named.map((h) => h.name))]}`,
      heads.some((h) => h.entry) ? `入口が見える ${JSON.stringify(heads.find((h) => h.entry))}` : '', sp && !list && (balls.some((b) => b !== 'empty' && b !== id) || (!reload && balls.join() !== `empty,${id}`)) ? `球 ${balls}` : '', v.errors.join()].filter(Boolean);
    ok(`${sp ? 'スマホ' : 'PC'} ${reload ? `${id} の画面の例の読み直し` : tail}: ${first?.name}（${first?.ms}ms）${sp && !list && !reload ? `・球 ${balls.join(' → ')}` : ''}`, !bad.length && s.live !== undefined, bad.join(' / '));
    await v.context.close();
  };
  const all = [...ids.map((id) => ['390x844', `#${id}`, id]), ...[['#food/2', 'food'], ['#logistics/1', 'logistics'], ['?go=care.sheet,food.board', 'care'], ['screen', 'care']].map(([tail, id]) => ['390x844', tail, id]), ...[['#care', 'care'], ['#facility', 'facility'], ['#food/2', 'food'], ['?go=care.sheet,food.board', 'care'], ['screen', 'care']].map(([tail, id]) => ['1440x810', tail, id])];
  // 時間を測るので、同時に開くのは 4 つまで
  await Promise.all(Array.from({ length: 4 }, async () => { while (all.length) { const next = all.shift(); await run(...next).catch((e) => ok(next.join(' '), false, e.message.slice(0, 200))); } }));
  ok(`24 業種すべて（${ids.length}）。見出しが出るのは ${Math.min(...times)}〜${Math.max(...times)}ms`, ids.length === 24);
  end();
}

/* ---- 届かない部品 ---- */
async function broken(size) {
  const { ok, end } = sheet(`届かない部品 ${size}`), phone = isSmall(size), entry = (await readFile(join(build, 'dx-map.html'), 'utf8')).match(/index-[\w-]+\.js/)[0];
  const state = () => { const r = document.documentElement, q = (s) => document.querySelector(s), g = (s, k) => (q(s) ? getComputedStyle(q(s))[k] : ''); return { gate: r.dataset.gate ?? '', enter: r.dataset.enter, live: !!q('main:is([data-ready], [data-live])'), ring: g('.dxm-gate svg', 'opacity'), who: q('.pk-who h2')?.textContent, near: g('.pk-near', 'opacity') + g('.pk-near', 'backgroundImage').replace(/.*\//, '') }; };
  await Promise.all([
    ...[['ページの JS', new RegExp(entry)], ['版を選ぶ JS', /DxMapPage-[^/]*\.js/], ['版の JS', phone ? /\/Pocket-[^/]*\.js/ : /\/SkyMap-[^/]*\.js/]].map(([what, re]) => async () => {
      const v = await visit(size); await v.page.route(re, (r) => r.fulfill({ status: 404, body: '' })); await v.page.goto(url, { waitUntil: 'commit' }); await v.page.waitForTimeout(2500);
      const s = await v.page.evaluate(state); ok(`${what}が 404 なら、輪をやめて、書き込んだ絵と一覧を残す`, !s.gate && s.ring === '0' && (!phone || /^1construction/.test(s.near)), JSON.stringify(s)); await v.context.close();
    }),
    async () => { // 6 秒より遅れて届く。その間に業種を押しておく
      const v = await visit(size); await v.page.route(new RegExp(entry), async (r) => { await new Promise((done) => setTimeout(done, 7500)); await r.continue().catch(() => {}); }); await v.page.goto(url, { waitUntil: 'commit' }); await v.page.waitForTimeout(6600);
      const s = await v.page.evaluate(state); await v.page.locator('#dxm-shell :is(.dxm-rail button, .pk-orb)').nth(4).evaluate((e) => e.click()); await v.page.waitForFunction(() => location.hash === '#utilities', null, { timeout: 9000 }).catch(() => {}); await v.live(); const rings = (await v.seen()).ring.filter((x) => x[1] === 'on').length;
      ok('ページの JS が 7.5 秒かかっても、輪は 6 秒でやめ、二度出さず、先に押した業種へ入る', !s.gate && rings === 1 && (await v.page.evaluate(() => location.hash)) === '#utilities', `${JSON.stringify(s)} 輪 ${rings}`); await v.context.close();
    },
    async () => { // ほかのページへ移った後
      const v = await visit(size); await v.page.goto(url); await v.live(); await v.page.waitForTimeout(300); await v.page.evaluate(() => { history.pushState(null, '', '/privacy'); dispatchEvent(new PopStateEvent('popstate')); }); await v.page.waitForTimeout(1500);
      const [lit, fonts] = await v.page.evaluate(async () => { document.documentElement.style.setProperty('--lit', '999'); await fetch('/favicon.png?probe'); await new Promise((done) => setTimeout(done, 300)); return [document.documentElement.style.getPropertyValue('--lit'), document.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis"]').length]; });
      ok('離れた後は、読んだ量を数えない。ほかのページの書体は 1 回だけ読む', lit === '999' && fonts === 1, `${lit} ${fonts}`); await v.context.close();
    },
    ...(phone ? [async () => { // 遠くの球の絵
      const v = await visit(size); await v.page.route(/balls-[^/]*\.webp/, (r) => r.fulfill({ status: 404, body: '' })); await v.page.goto(url, { waitUntil: 'commit' }); await v.page.waitForTimeout(3500); const a = await v.page.evaluate(state); await v.page.locator('.pk-step[data-to="next"]').click(); await v.page.waitForTimeout(700);
      const b = await v.page.evaluate(state), frames = await v.page.evaluate(() => new Promise((done) => { let n = 0; const real = requestAnimationFrame; window.requestAnimationFrame = (f) => { n++; return real(f); }; setTimeout(() => done(n), 600); }));
      ok('遠くの球の絵が 404 なら、3D をやめて絵で送れる', a.enter === 'flat' && !a.live && a.near.startsWith('1') && b.who === '製造業' && !frames, `${JSON.stringify([a, b])} ${frames}`); await v.context.close();
    }] : []),
  ].map((run) => run().catch((e) => ok('最後まで流れる', false, e.message.slice(0, 300)))));
  end();
}

const does = (k) => !asked.length || asked.includes(k), SIZES = ['1440x810', '390x844'];
if (does('frames')) { for (const name of ['手元', '15Mbps']) for (const size of SIZES) await frames(size, name); await Promise.all(SIZES.map((size) => frames(size, '4G 相当'))); }
if (does('align')) await align();
if (does('ways')) for (const size of SIZES) await ways(size);
if (does('direct')) for (const name of ['15Mbps', '4G 相当']) await direct(name);
if (does('broken')) await Promise.all(SIZES.map(broken));
await browser.close();
server.close();
process.exitCode = isBad() ? 1 : 0;
