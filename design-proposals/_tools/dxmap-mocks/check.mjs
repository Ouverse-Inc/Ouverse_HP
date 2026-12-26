// 画面の例のひな形（12 種類 × 2 組）の検査。使い方: node design-proposals/_tools/dxmap-mocks/check.mjs <view.html の URL> <出力フォルダ> [kind …]
// 1280x720・1920x1080・390 幅で、押す前と後の、はみ出し・切れ・重なり・語の途中の改行・最小の文字・文字と地の比・押せる高さを測り、写しを残す。
// 「視差効果を減らす」で、押した直後に結果が出ることも見る。問題があれば終了コード 1
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const [url, out, ...only] = process.argv.slice(2);
const KINDS = ['board', 'match', 'capture', 'stock', 'inspect', 'forecast', 'map', 'ledger', 'talk', 'sheet', 'sensor', 'timeline'].filter((k) => !only.length || only.includes(k));
const SIZES = [{ name: '1280', width: 1280, height: 720, min: 12 }, { name: '1920', width: 1920, height: 1080, min: 16 }, { name: '390', width: 390, height: 844, min: 12 }];
mkdirSync(out, { recursive: true });

/** ページの中で動く。見えている文字の箱を集めて測る */
function inspect({ min: minFont, width }) {
  const problems = [], boxes = [], scr = document.querySelector('.scr'), frame = scr.getBoundingClientRect(), phone = width <= 900;
  const words = new Intl.Segmenter('ja', { granularity: 'word' });
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const hidden = (el) => { for (let e = el; e && e !== scr; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.4) return true; } return !!el.closest('.sr-only') || (phone && !!el.closest('thead')); };
  const walker = document.createTreeWalker(scr, NodeFilter.SHOW_TEXT);
  let smallest = 99;
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement, text = node.textContent.trim();
    if (!text || hidden(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5), r = range.getBoundingClientRect(), css = getComputedStyle(el), size = parseFloat(css.fontSize);
    if (!rects.length) continue;
    smallest = Math.min(smallest, size);
    if (size < minFont) problems.push(`小さい ${size.toFixed(1)}px「${text}」`);
    if (r.left < frame.left - 1 || r.right > frame.right + 1 || r.top < frame.top - 1 || r.bottom > frame.bottom + 1) problems.push(`枠の外「${text}」`);
    for (let e = el; e && e !== scr.parentElement; e = e.parentElement) {
      if (getComputedStyle(e).overflow === 'visible') continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1) { problems.push(`切れ「${text}」`); break; }
    }
    // 部品の中身が、部品の箱（地の色か枠のある親）の外に出ていないか
    for (let e = el; e && e !== scr; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.position === 'absolute') break; // 点や線に添えた文字は、箱の外に置く
      if (s.display === 'inline' || (rgba(s.backgroundColor)[3] < 20 && s.borderTopWidth === '0px')) continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 2 || r.bottom > c.bottom + 2) problems.push(`箱の外「${text}」`);
      break;
    }
    // 語の途中の改行
    if (rects.length > 1) {
      for (const w of words.segment(node.textContent)) {
        range.setStart(node, w.index); range.setEnd(node, w.index + w.segment.length);
        const tops = new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top)));
        if (w.isWordLike && tops.size > 1) problems.push(`語の途中の改行「${w.segment}」`);
      }
    }
    // 文字と地の比（地は、一番近い塗りのある親）
    let ground = [255, 255, 255, 255];
    for (let e = el; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor), q = e.getBoundingClientRect(); if (c[3] > 250 && r.top >= q.top - 2 && r.bottom <= q.bottom + 2) { ground = c; break; } }
    const a = lum(rgba(css.color).slice(0, 3)), b = lum(ground.slice(0, 3)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5 && rgba(css.color)[3] > 20) problems.push(`薄い ${ratio.toFixed(1)}「${text}」`);
    if (Number(css.fontWeight) > 600) problems.push(`太さ ${css.fontWeight}「${text}」`);
    // 書体の箱は字より縦に大きいので、字の大きさの高さにして重なりを見る
    for (const q of rects) { const mid = (q.top + q.bottom) / 2; boxes.push({ text, r: { left: q.left, right: q.right, top: mid - size / 2, bottom: mid + size / 2 }, node }); }
  }
  // 状態の印も、文字と重ならないか見る
  for (const s of scr.querySelectorAll('.mk-sign')) if (!hidden(s)) boxes.push({ text: '印', r: s.getBoundingClientRect(), node: s });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.node === b.node) continue;
    if (a.r.left < b.r.right - 2 && a.r.right > b.r.left + 2 && a.r.top < b.r.bottom - 1 && a.r.bottom > b.r.top + 1) problems.push(`重なり「${a.text}」×「${b.text}」`);
  }
  for (const b of scr.querySelectorAll('button')) if (b.getBoundingClientRect().height < 43.5) problems.push(`低いボタン「${b.textContent}」`);
  // 中身の箱が、置き場所からあふれていないか
  const body = scr.querySelector('.mk');
  if (body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1) problems.push(`中身があふれる（${body.scrollWidth - body.clientWidth}, ${body.scrollHeight - body.clientHeight}）`);
  if (scr.scrollHeight > scr.clientHeight + 1) problems.push(`枠があふれる ${scr.scrollHeight - scr.clientHeight}px`);
  const wide = Math.max(document.documentElement.scrollWidth, Math.ceil(frame.right)) - width; // スマホの幅は、はみ出すと innerWidth も広がる
  if (wide > 0) problems.push(`横はみ出し ${wide}px`);
  return { smallest, height: Math.round(frame.height), problems: [...new Set(problems)] };
}

const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0, count = 0;
const lines = [], least = {}, heights = {};
const bad = (where, list) => { count++; if (list.length) { failed++; lines.push(`✗ ${where}: ${list.slice(0, 8).join(' / ')}${list.length > 8 ? ` ほか ${list.length - 8} 件` : ''}`); } };
const open = async (page, kind, data) => { await page.goto(`${url}?kind=${kind}&data=${data}`); await page.waitForSelector('.scr__bar button'); await page.evaluate(() => document.fonts.ready); };

async function one(ctx, size, kind, data) {
  const page = await ctx.newPage(), where = `${kind} ${data} ${size.name}`;
  page.on('pageerror', (e) => bad(where, [`エラー ${e.message}`]));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad(where, [`エラー ${m.text().slice(0, 200)}`]); });
  await open(page, kind, data);
  const button = page.locator('.scr__bar button'), look = async (when) => {
    const r = await page.evaluate(inspect, size);
    least[size.name] = Math.min(least[size.name] ?? 99, r.smallest); heights[size.name] = r.height;
    bad(`${where} ${when}`, r.problems);
    await page.screenshot({ path: join(out, `${kind}-${data}-${size.name}-${when === '前' ? 'a' : 'b'}.png`), fullPage: size.name === '390' });
  };
  await look('前');
  const before = await page.locator('.scr').innerText();
  await button.click();
  await page.waitForSelector('.scr__result:is([data-on], [data-warn])', { timeout: 5000 });
  await page.waitForTimeout(800);
  await look('後');
  bad(`${where} ボタンの文字`, (await button.innerText()) === '元に戻す' ? [] : ['「元に戻す」にならない']);
  await button.click(); await page.waitForTimeout(700);
  bad(`${where} 戻した後`, (await page.locator('.scr').innerText()) === before ? [] : ['最初の文字に戻らない']);
  await page.close();
}

const jobs = [];
// 検査の途中でほかのファイルが変わっても、開発サーバーの合図でページを読み直さないようにする
const quiet = async (ctx) => { await ctx.routeWebSocket(/.*/, () => {}); return ctx; };
for (const size of SIZES) {
  const ctx = await quiet(await browser.newContext({ viewport: { width: size.width, height: size.height }, ...(size.name === '390' && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }) }));
  for (const kind of KINDS) for (const data of ['plain', 'max']) jobs.push(() => one(ctx, size, kind, data));
}
const still = await quiet(await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }));
for (const kind of KINDS) jobs.push(async () => {
  const page = await still.newPage(); await open(page, kind, 'plain');
  await page.locator('.scr__bar button').click(); await page.waitForTimeout(60);
  const now = await page.screenshot(); await page.waitForTimeout(600);
  bad(`${kind} 視差効果を減らす`, [...(await page.locator('.scr__result:is([data-on], [data-warn])').count() ? [] : ['押した直後に結果が出ない']), ...(Buffer.compare(now, await page.screenshot()) ? ['押した後に動いている'] : [])]);
  await page.close();
});
await Promise.all(Array.from({ length: 8 }, async () => { while (jobs.length) { const job = jobs.shift(); await job().catch((e) => bad('検査', [e.message.slice(0, 300)])); } }));
await browser.close();
console.log([...lines.sort(), `検査 ${count} 件、問題 ${failed} 件。最小の文字 ${Object.entries(least).map(([k, v]) => `${k}: ${v.toFixed(1)}px`).join('、')}。画面の例の高さ ${Object.entries(heights).slice(0, 2).map(([k, v]) => `${k}: ${v}px`).join('、')}`].join('\n'));
process.exit(failed ? 1 : 0);
