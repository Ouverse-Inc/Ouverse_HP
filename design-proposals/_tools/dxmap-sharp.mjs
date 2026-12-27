// /dx-map の 3D の細かさと、動きの滑らかさを測る。使い方: node design-proposals/_tools/dxmap-sharp.mjs <url> <出力フォルダ> [1920x1080@1 2560x1440@2 390x844@3 …] [--slow=4]
//   細かさ = 3D を描く面の画素 ÷ CSS の px。面を作った時刻と、盤が最初に見えた時刻を並べて出す（見えた後に変わった回数も）
//   コマ = 待機・指で回す（スマホ）か一覧をなぞる（PC）・業種へ入る・画面を開く、の間の 1 秒あたりのコマ数と、一番長い間
//   --slow=<倍>: CPU をその倍だけ遅くする。写しは実寸（画面の画素のまま）で残すので、前の版と等倍で比べられる
// 数字は、ほかのブラウザを閉じ、1 つずつ順に測る。GPU の速さで変わるので、機種の名前と一緒に書く
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { asked, browser, out, url } from './dxmap-tour.mjs';

const slow = Number(process.argv.find((a) => a.startsWith('--slow='))?.slice(7) ?? 1);
mkdirSync(out, { recursive: true });

/** 描く面の大きさが決まるたびに記録する。PC の版は後処理の前の面、スマホの版は canvas そのもの */
const spy = () => {
  const log = window.faces = [], push = (w, h) => { if (w > innerWidth * 0.7 && log.at(-1)?.w !== w) log.push({ at: Math.round(performance.now()), w, h }); };
  const P = WebGL2RenderingContext.prototype, make = P.renderbufferStorageMultisample, view = P.viewport;
  P.renderbufferStorageMultisample = function (t, n, f, w, h) { if (n > 0 && w > 4) push(w, h); return make.call(this, t, n, f, w, h); };
  P.viewport = function (x, y, w, h) { if (document.querySelector('main.dxm-pocket')?.contains(this.canvas) && w === this.canvas.width) push(w, h); return view.call(this, x, y, w, h); };
  new MutationObserver(() => { if (!window.shownAt && document.querySelector('main[data-ready], main[data-live]')) window.shownAt = Math.round(performance.now()); }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-ready', 'data-live'] });
};
/** ms の間のコマ */
const pace = (page, ms) => page.evaluate((ms) => new Promise((done) => {
  const gaps = [], from = performance.now(); let last = from;
  const f = () => { const t = performance.now(); gaps.push(t - last); last = t; if (t - from < ms) requestAnimationFrame(f); else done(`${Math.round((gaps.length / (t - from)) * 1000)}（最長 ${Math.round(Math.max(...gaps.slice(1)))}ms）`); };
  requestAnimationFrame(f);
}), ms);

for (const one of asked.length ? asked : ['1920x1080@1', '2560x1440@2', '390x844@3']) {
  const [width, height, density] = one.split(/[x@]/).map(Number), small = width < 1240 || height < 700, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: density, isMobile: small, hasTouch: small }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
  await page.addInitScript(spy);
  const cdp = await page.context().newCDPSession(page);
  if (slow > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const shot = (name) => page.screenshot({ path: join(out, `${one}-${name}.png`) }), wait = (ms) => page.waitForTimeout(ms), log = {};
  await page.goto(url);
  await page.waitForSelector(small ? 'main[data-live]' : 'main[data-ready]', { timeout: 60000 });
  await wait(3500);
  await shot('入口');
  log.待機 = await pace(page, 1500);
  if (small) {
    const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: height * 0.45 }] }), run = pace(page, 1800);
    for (let k = 0; k < 2; k++) { await touch('touchStart', width * 0.8); for (let i = 1; i <= 16; i++) { await touch('touchMove', width * (0.8 - i * 0.035)); await wait(16); } await touch('touchEnd'); await wait(420); }
    log.指で回す = await run;
    await wait(1500);
  } else {
    const run = pace(page, 1800);
    for (let i = 0; i < 12; i++) { await page.locator('.dxm-rail button').nth(i).hover(); await wait(110); }
    log.一覧をなぞる = await run;
    await page.mouse.move(5, 5);
  }
  const row = page.locator(small ? '.pk-orb:not(#dxm-shell *)' : '.dxm-rail button').nth(2), enter = pace(page, 1800);
  await row.evaluate((e) => e.click());
  log.業種へ入る = await enter;
  await wait(2500);
  await shot('建設');
  const open = pace(page, 1500);
  await page.locator(small ? '.pk-row' : '.dxm-job').first().evaluate((e) => e.click());
  log.画面を開く = await open;
  await wait(1500);
  await shot('画面');
  const { faces, shownAt } = await page.evaluate(() => ({ faces: window.faces, shownAt: window.shownAt })), times = (f) => (f ? `${(f.w / width).toFixed(2)}（${f.w}×${f.h}）` : 'なし');
  const first = faces.filter((f) => f.at <= shownAt).at(-1), after = faces.filter((f) => f.at > shownAt);
  console.log(`${one}${slow > 1 ? ` CPU ${slow} 倍の遅さ` : ''}\n  細かさ: 最初に見えるコマ ${times(first)} ${shownAt}ms / その後 ${after.length ? after.map((f) => `${f.at}ms ${times(f)}`).join(' → ') : '変わらない'}\n  コマ/秒: ${Object.entries(log).map(([k, v]) => `${k} ${v}`).join(' / ')}${errors.length ? `\n  ✗ ${[...new Set(errors)].join(' / ')}` : ''}`);
  await page.close();
}
await browser.close();
