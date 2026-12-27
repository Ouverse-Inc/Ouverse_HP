// /dx-map の検査。使い方: node design-proposals/_tools/dxmap-check.mjs <url> <出力フォルダ> [1280x720 1440x900 1920x1080 modes sky:1440x810 jobs:1440x810 …]
// sky:<大きさ> は入口の、jobs:<大きさ> は 24 業種すべての業務の、置き方だけを速く測る。画面の例（押す前・押した後）は dxmap-results.mjs で測る
// 測るもの: 文字の重なり・切れ・最小の大きさ・押せる高さ・fps・横はみ出し・エラー・開閉の途中に何も無い画面が無いか。
// 問題があれば終了コード 1。画面の写しを出力フォルダに残す。
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);
const sharp = createRequire(import.meta.url)('sharp');

const [url, out, ...only] = process.argv.slice(2);
const sizes = only.length ? only : ['1280x720', '1440x900', '1920x1080', 'modes'];
mkdirSync(out, { recursive: true });
const SCREENS = [['営業・受注'], ['施工管理'], ['施工管理', '日報・写真'], ['工事原価管理'], ['支払'], ['請求・入金']];

/** ページの中で動く。見えている文字の箱を集めて、重なり・切れ・小ささを返す */
function inspect(minFont) {
  const problems = [], boxes = [];
  const seen = (el) => { for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.4) return false; if (e.classList.contains('dxm')) break; } return true; };
  const panel = document.querySelector('[data-view="screen"] > .dxm-panel'), wall = panel ? panel.getBoundingClientRect().left : innerWidth;
  const rail = document.querySelector('[data-view="sky"] .dxm-rail')?.getBoundingClientRect().right ?? 0;
  const walker = document.createTreeWalker(document.querySelector('.dxm'), NodeFilter.SHOW_TEXT);
  let smallest = 99;
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement, text = node.textContent.trim();
    if (!text || el.closest('.sr-only, thead') && innerWidth <= 900 || el.closest('.sr-only, .sr') || !seen(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const r = range.getBoundingClientRect(), size = parseFloat(getComputedStyle(el).fontSize);
    if (!r.width) continue;
    smallest = Math.min(smallest, size);
    // 業種の印の言葉は、ほかの字より 1px 小さい 15px（1920×1080）と決めてある
    if (size < minFont - (el.closest('.dxm-tag') ? 1 : 0)) problems.push(`小さい ${size.toFixed(1)}px「${text}」`);
    const label = el.closest('.dxm-label');
    const left = label ? rail : 0, right = label ? wall : innerWidth, bottom = document.querySelector('.dxm-stage') ? innerHeight : Infinity;
    if (r.left < left - 1 || r.right > right + 1 || r.top < -1 && bottom !== Infinity || r.bottom > bottom + 1) problems.push(`画面の外「${text}」`);
    for (let e = el; e && !e.classList.contains('dxm'); e = e.parentElement) {
      if (getComputedStyle(e).overflow === 'visible') continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 2 || r.bottom > c.bottom + 2) { problems.push(`切れ「${text}」`); break; }
    }
    // 画面の下に隠れている星の名前は数えない
    // 折り返した文は、行ごとの箱にする
    // 出典の板は、紙の上に地ごと重ねて出すもの。板の中と外は比べない
    const over = !!el.closest('.dxm-sources__list');
    for (const line of range.getClientRects()) boxes.push({ text, over, r: line, group: label ?? el.closest('button, a, dd, dt, td, h1, h2, p, li') ?? el });
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.group === b.group || a.group.contains(b.group) || b.group.contains(a.group) || a.over !== b.over) continue;
    if (a.r.left < b.r.right - 3 && a.r.right > b.r.left + 3 && a.r.top < b.r.bottom - 4 && a.r.bottom > b.r.top + 4) problems.push(`重なり「${a.text}」×「${b.text}」`);
  }
  for (const b of document.querySelectorAll('.dxm button, .dxm a')) {
    if (!seen(b) || b.closest('.dxm-rail, .dxm-label')) continue;
    if (b.matches('.dxm-label')) continue;
    if (b.getBoundingClientRect().height < (innerWidth > 900 && b.matches('.dxm-more') ? 24 : 43.5)) problems.push(`低いボタン ${b.getBoundingClientRect().height.toFixed(0)}px「${b.textContent}」`);
  }
  for (const p of document.querySelectorAll('.dxm-stage .dxm-facts section:nth-child(-n+2) p')) { const lines = Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)); if (lines > 3) problems.push(`盤の下の文が ${lines} 行「${p.textContent}」`); }
  const slab = document.querySelector('.dxm-stage[data-view="screen"] .dxm-screen')?.getBoundingClientRect().bottom;
  if (slab) for (const e of document.querySelectorAll('.dxm-facts :is(p, dd, a, small)')) if (e.getBoundingClientRect().bottom > slab - 12 * innerHeight / 810) problems.push(`盤の下の縁にかかる「${e.textContent}」`);
  // 盤の上の帯と左上。文字の無いボタン（止める・音）も見たいので、箱どうしで調べる
  const bar = [['題', '[data-view="screen"] .dxm-screen__head h2'], ['開発実績あり', '[data-view="screen"] .dxm-badge'], ['タブ', '[data-view="screen"] .dxm-tabs'],
    ['閉じる', '[data-view="screen"] .dxm-close'], ['止める', '[data-view="screen"] > .dxm-tools > .dxm-round:first-child'], ['音', '[data-view="screen"] > .dxm-tools > .dxm-round:nth-child(2)'],
    ['ロゴ', '[data-view="screen"] .dxm-logo'], ['全業種に戻る', '[data-view="screen"] .dxm-back'], ['業種名', '[data-view="screen"] .dxm-name']]
    .map(([name, q]) => [name, document.querySelector(q)]).filter(([, el]) => el && seen(el)).map(([name, el]) => [name, el.getBoundingClientRect()]);
  for (let i = 0; i < bar.length; i++) for (let j = i + 1; j < bar.length; j++) {
    const [an, a] = bar[i], [bn, b] = bar[j];
    if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) problems.push(`上の帯の重なり「${an}」×「${bn}」`);
  }
  // 出典の板は、開いても盤の中に収まる
  const list = document.querySelector('.dxm-sources__list'), plate = document.querySelector('[data-view="screen"] > .dxm-panel');
  if (list && plate) {
    const a = list.getBoundingClientRect(), b = plate.getBoundingClientRect();
    if (a.top < b.top + 1 || a.left < b.left + 1 || a.right > b.right - 1) problems.push(`出典の板が盤からはみ出す（上 ${Math.round(a.top - b.top)}px・左 ${Math.round(a.left - b.left)}px）`);
  }
  const wide = document.documentElement.scrollWidth - innerWidth;
  if (wide > 0) problems.push(`横はみ出し ${wide}px`);
  return { smallest, problems };
}

/** 入口の球と名前の重なり。名前とほかの球の間は、6px（1440×810 のとき）より空ける。位置はエンジンが計算して返す */
function inspectSky() {
  const stage = document.querySelector('.dxm-stage'), problems = [], unit = Math.min(innerWidth / 1440, innerHeight / 810), box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const gap = (b, c) => Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[2]), Math.max(b[1] - c.y, 0, c.y - b[3])) - c.r;
  const fixed = [['題', '.dxm-title'], ['説明', '.dxm-head p[data-in~="sky"]'], ['探す欄', '.dxm-seek'], ['一覧', '.dxm-rail'], ['凡例', '.dxm-legend'], ['右上のボタン', '.dxm-tools']].map(([name, q]) => [name, box(document.querySelector(q))]);
  const detail = {};
  stage.dispatchEvent(new CustomEvent('dxmap:measure', { detail }));
  const name = (i) => `${String(i + 1).padStart(2, '0')}`;
  detail.balls.forEach((a, i) => {
    if (a.x - a.r < 0 || a.x + a.r > innerWidth || a.y - a.r < 0 || a.y + a.r > innerHeight) problems.push(`球 ${name(i)} が画面の外`);
    for (const [what, b] of fixed) if (gap(b, a) < 0) problems.push(`球 ${name(i)} × ${what}`);
    detail.balls.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.93) problems.push(`球 ${name(i)} × 球 ${name(j)}`); });
    if (!a.label) return;
    const l = a.label.box;
    if (l[0] < 0 || l[1] < 0 || l[2] > innerWidth || l[3] > innerHeight) problems.push(`名前 ${name(i)} が画面の外`);
    detail.balls.forEach((b, j) => { if (gap(l, b) < (j === i ? 0 : 6 * unit)) problems.push(`名前 ${name(i)} × 球 ${name(j)}`); });
    for (const [what, b] of [...fixed, ...detail.balls.flatMap((b, j) => (j > i && b.label ? [[`名前 ${name(j)}`, b.label.box]] : []))]) if (l[0] < b[2] && l[2] > b[0] && l[1] < b[3] && l[3] > b[1]) problems.push(`名前 ${name(i)} × ${what}`);
  });
  // 業種の印（開発案件のある業種）。凡例の数と同じ数だけ出て、ほかの球・名前・左の列と重ならない
  const marks = [...document.querySelectorAll('.dxm-labels > .dxm-mark')].filter((el) => getComputedStyle(el).visibility === 'visible').map((el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; }), told = [...document.querySelectorAll('.dxm-rail button')].flatMap((el, i) => (/開発案件あり/.test(el.getAttribute('aria-label')) ? [i] : []));
  const own = marks.map((m) => detail.balls.findIndex((b) => Math.abs(Math.hypot(b.x - m.x, b.y - m.y) - b.r) < 2.5 && m.x > b.x && m.y > b.y));
  if (own.join() !== told.join() || told.length !== 9) problems.push(`印の付いた球 ${own.map(name)} と、読み上げに「開発案件あり」のある業種 ${told.map(name)} が違う`);
  marks.forEach((m, i) => {
    if (m.r < 10.9) problems.push(`印 ${name(own[i])} が小さい ${(m.r * 2).toFixed(1)}px`);
    detail.balls.forEach((b, j) => { if (j !== own[i] && Math.hypot(b.x - m.x, b.y - m.y) < b.r + m.r + 1) problems.push(`印 ${name(own[i])} × 球 ${name(j)}`); if (b.label && gap(b.label.box, m) < 2) problems.push(`印 ${name(own[i])} × 名前 ${name(j)}`); });
    for (const [what, b] of fixed) if (gap(b, m) < 2) problems.push(`印 ${name(own[i])} × ${what}`);
  });
  // 小さい球に触れたときに出る名前
  for (const el of document.querySelectorAll('.dxm-label[data-small]')) {
    const was = el.hasAttribute('data-hot');
    el.setAttribute('data-hot', '');
    const l = box(el.querySelector('span'));
    if (l[0] < 0 || l[1] < 0 || l[2] > innerWidth || l[3] > innerHeight) problems.push(`触れたときの名前「${el.textContent}」が画面の外`);
    if (!was) el.removeAttribute('data-hot');
  }
  return problems;
}

/** 業種の場面: 球と名前と文字の重なり。位置はエンジンが計算して返す（最後の 1 つは中央の惑星）。名前の下の困りごとの行は、dxmap-find.mjs の industry が行ごとに測る */
function inspectJobs() {
  const detail = {}, problems = [], unit = Math.min(innerWidth / 1440, innerHeight / 810), box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  document.querySelector('.dxm-stage').dispatchEvent(new CustomEvent('dxmap:measure', { detail }));
  const gap = (b, c) => Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[2]), Math.max(b[1] - c.y, 0, c.y - b[3])) - c.r, apart = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]);
  const spans = [...document.querySelectorAll('.dxm-job')].map((el) => el.querySelector(':scope > span')), names = spans.map((e) => e.textContent), /** 名前と番号の箱を、エンジンが置く位置に合わせて返す（困りごとの行は dxmap-find の industry が測る） */ place = (inner) => spans.map((e, i) => {
    const l = detail.balls[i]?.label?.box, el = e.parentElement, down = parseFloat(getComputedStyle(el).marginTop), range = document.createRange(), node = inner(el);
    if (!l || !node) return null;
    range.selectNodeContents(node);
    const o = el.getBoundingClientRect(), r = range.getBoundingClientRect(), x = l[0] - o.left, y = l[1] + down - o.top;
    return [r.left + x, r.top + y, r.right + x, r.bottom + y];
  }), boxes = place((el) => el.querySelector(':scope > span')), digits = place((el) => el.querySelector(':scope > i')), name = (i) => names[i] ?? '中央の惑星';
  const fixed = [['題', '.dxm-name'], ...(document.querySelector('.dxm-name > .dxm-tag') ? [['開発案件あり', '.dxm-name > .dxm-tag']] : []), ['問い', '.dxm-ask'], ['業態', '.dxm-types'], ['左下のボタン', '.dxm-ways'], ['戻るボタン', '.dxm-back'], ['右上のボタン', '.dxm-tools'], ['下の目盛り', '.dxm-scale']].map(([n, q]) => [n, box(document.querySelector(q))]);
  detail.balls.forEach((a, i) => {
    if (a.x - a.r < 4 || a.x + a.r > innerWidth - 4) problems.push(`球「${name(i)}」が画面の外`);
    for (const [what, b] of fixed) if (gap(b, a) < 4 * unit) problems.push(`球「${name(i)}」× ${what}`);
    detail.balls.forEach((b, j) => { if (j > i && Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r < 5 * unit) problems.push(`球「${name(i)}」× 球「${name(j)}」`); });
    const l = boxes[i];
    if (!a.label || !l) return;
    if (l[0] < 8 || l[2] > innerWidth - 8) problems.push(`名前「${name(i)}」が画面の外`);
    detail.balls.forEach((b, j) => { if (gap(l, b) < 5 * unit) problems.push(`名前「${name(i)}」× 球「${name(j)}」`); });
    detail.balls.forEach((b, j) => { if (digits[i] && gap(digits[i], b) < 2 * unit) problems.push(`番号「${name(i)}」× 球「${name(j)}」`); });
    for (const [what, b] of [...fixed, ...boxes.flatMap((b, j) => (j > i && b ? [[`名前「${name(j)}」`, b]] : []))]) if (apart(l, b) < 4 * unit) problems.push(`名前「${name(i)}」× ${what}`);
  });
  return problems;
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let failed = false;

/** 開閉の途中を連続で撮り、惑星と文字の側（左 3 割。全業種に戻るときは全体）が空になった時間を測る */
async function emptiness(page, act, region) {
  const cdp = await page.context().newCDPSession(page), frames = [];
  cdp.on('Page.screencastFrame', (f) => { frames.push({ at: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 640, maxHeight: 400 });
  await act();
  await page.waitForTimeout(1300);
  await cdp.send('Page.stopScreencast');
  let empty = 0, lowest = 1;
  for (let i = 0; i < frames.length; i++) {
    const img = sharp(Buffer.from(frames[i].data, 'base64')), { width, height } = await img.metadata();
    const top = Math.round(height * 0.12);
    const { data } = await img.extract({ left: 0, top, width: Math.round(width * region), height: height - top }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const lit = data.reduce((n, v) => n + (v > 60), 0) / data.length;
    lowest = Math.min(lowest, lit);
    if (lit < 0.004 && i + 1 < frames.length) empty += frames[i + 1].at - frames[i].at;
  }
  return { ms: Math.round(empty * 1000), lowest, count: frames.length };
}

const exact = (name) => new RegExp(`^${name}$`);
/** 主ボタンを押し、読めるようになるまで待つ */
async function use(page) {
  await page.locator('.res .main').click();
  await page.waitForTimeout(1600);
}

/** 入口の印がすべて出て、動かなくなるまで待つ。重いときは、決まった時間では出る途中を測ってしまう。止まらなければ、そのまま測って落とす */
const settled = (page) => page.waitForFunction(() => {
  const marks = [...document.querySelectorAll('.dxm-labels > .dxm-mark')], now = marks.map((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width].map((v) => v.toFixed(1)).join(); }).join(' ');
  const same = window.dxmMarks === now; window.dxmMarks = now; return same && marks.every((el) => el.style.visibility === 'visible' && el.style.opacity === '1.000');
}, null, { polling: 300, timeout: 8000 }).catch(() => {});

async function desktop(size) {
  const [width, height] = size.split('x').map(Number), minFont = height >= 1080 ? 16 : 12;
  const page = await browser.newPage({ viewport: { width, height } }), log = [];
  const note = (where, r) => { if (r.problems.length) failed = true; log.push(`  ${where}: ${r.problems.length ? '✗ ' + [...new Set(r.problems)].join(' / ') : 'OK'}（最小 ${r.smallest.toFixed(1)}px）`); };
  const shot = (name) => page.screenshot({ path: join(out, `${size}-${name}.png`) });
  page.on('pageerror', (e) => { failed = true; log.push(`  エラー ${e.message}`); });
  page.on('console', (m) => { if (m.type() === 'error') { failed = true; log.push(`  エラー ${m.text().slice(0, 200)}`); } });
  await page.goto(url);
  await page.waitForSelector('[data-ready]', { timeout: 30000 });
  await page.waitForTimeout(2200); await settled(page);
  note('入口', await page.evaluate(inspect, minFont)); await shot('1-sky');
  const crowded = await page.evaluate(inspectSky);
  if (crowded.length) failed = true;
  log.push(`  入口の球と名前: ${crowded.length ? `✗ ${crowded.join(' / ')}` : 'OK'}`);
  await page.locator('.dxm-rail button', { hasText: '建設・工事業' }).click();
  await page.waitForTimeout(450); await shot('2-wave');
  await page.waitForTimeout(1500); note("建設", await page.evaluate(inspect, minFont)); await shot('3-industry');
  const opened = await emptiness(page, () => page.locator('.dxm-job > span', { hasText: exact(SCREENS[0][0]) }).click(), 0.3);
  for (const [n, [job, tab]] of SCREENS.entries()) {
    if (n) await page.locator('.dxm-jobs button', { hasText: exact(job) }).click();
    if (tab) await page.locator('.dxm-tabs button', { hasText: tab }).click();
    await page.waitForTimeout(700);
    const name = tab ?? job;
    note(name, await page.evaluate(inspect, minFont)); await shot(`4-${n + 1}a`);
    await use(page); await shot(`4-${n + 1}b`);
  }
  const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 2000) requestAnimationFrame(f); else done(n / ((t - t0) / 1000)); }; requestAnimationFrame(f); }));
  await page.keyboard.press('Escape'); await page.waitForTimeout(1100);
  const homeward = await emptiness(page, () => page.keyboard.press('Escape'), 1);
  await page.waitForTimeout(900);
  note('戻った入口', await page.evaluate(inspect, minFont));
  const fpsSky = await page.evaluate(() => new Promise((done) => { let n = 0; const t0 = performance.now(); const f = (t) => { n++; if (t - t0 < 2000) requestAnimationFrame(f); else done(n / ((t - t0) / 1000)); }; requestAnimationFrame(f); }));
  log.push(`  fps: 入口 ${fpsSky.toFixed(0)} / 画面 ${fps.toFixed(0)}`);
  log.push(`  何も無い時間: 画面を開く ${opened.ms}ms（一番少ない明るい面 ${(opened.lowest * 100).toFixed(2)}%・${opened.count} コマ） / 全業種に戻る ${homeward.ms}ms（${(homeward.lowest * 100).toFixed(2)}%・${homeward.count} コマ）`);
  if (opened.ms > 0 || homeward.ms > 0) failed = true;
  await page.close();
  return `${size}\n${log.join('\n')}`;
}

async function skyOnly(size) {
  const [width, height] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url);
  await page.waitForSelector('[data-ready]', { timeout: 30000 });
  await page.waitForTimeout(900); await settled(page);
  const { smallest, problems } = await page.evaluate(inspect, height >= 1080 ? 16 : 12);
  problems.push(...await page.evaluate(inspectSky));
  const biggest = await page.evaluate(() => { const detail = {}; document.querySelector('.dxm-stage').dispatchEvent(new CustomEvent('dxmap:measure', { detail })); return detail.balls.map((b) => b.r).sort((a, b) => b - a); });
  await page.screenshot({ path: join(out, `${size}-sky.png`) });
  await page.close();
  if (problems.length) failed = true;
  return `入口 ${size}: ${problems.length ? `✗ ${[...new Set(problems)].join(' / ')}` : 'OK'}（最小の文字 ${smallest.toFixed(1)}px・球の半径 ${biggest[0].toFixed(0)}〜${biggest.at(-1).toFixed(0)}px）`;
}

/** 24 業種を下の目盛りで続けて替えながら、業務の置き方を測る */
async function jobsOnly(size) {
  const [width, height] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width, height } }), problems = [], /** 問題 → それが出た業種 */ found = new Map();
  page.on('pageerror', (e) => problems.push(`エラー ${e.message}`));
  await page.goto(url);
  await page.waitForSelector('[data-ready]', { timeout: 30000 });
  await page.locator('.dxm-rail button').first().click();
  await page.waitForSelector('[data-view="industry"] .dxm-scale');
  for (let i = 0; i < 24; i++) {
    const button = page.locator('.dxm-scale button').nth(i), name = await button.locator('span').textContent();
    await button.click();
    await page.waitForFunction((n) => document.querySelector('.dxm-scale [aria-current]')?.textContent.endsWith(n), name);
    await page.waitForTimeout(120);
    for (const t of await page.evaluate(inspectJobs)) found.set(t, [...(found.get(t) ?? []), name]);
    const lit = await page.locator('.dxm-job[data-lit]').count();
    if (lit < 16) problems.push(`${name}: 画面のある業務が ${lit}`);
  }
  await page.waitForTimeout(1500);
  const r = await page.evaluate(inspect, height >= 1080 ? 16 : 12);
  problems.push(...r.problems, ...[...found].map(([t, names]) => `${t}（${names.length > 3 ? `${names.length} 業種` : names.join('・')}）`));
  await page.close();
  if (problems.length) failed = true;
  return `業務 ${size}（24 業種）: ${problems.length ? `✗ ${[...new Set(problems)].join(' / ')}` : 'OK'}（最小の文字 ${r.smallest.toFixed(1)}px）`;
}

/** WebGL なし・「視差効果を減らす」・キーボードだけ・直接開いたときの head */
async function modes() {
  const log = [], expect = (what, ok) => { if (!ok) failed = true; log.push(`  ${ok ? 'OK' : '✗'} ${what}`); };
  const plain = await chromium.launch({ channel: 'chrome', args: ['--disable-webgl', '--disable-3d-apis'] });
  const flat = await plain.newPage({ viewport: { width: 1440, height: 900 } });
  await flat.goto(url);
  expect('WebGL なしでは、惑星儀を絵で見せる版になる', await flat.waitForSelector('.dxm-pocket:not([data-live]) .pk-orb:not(#dxm-shell *)', { timeout: 5000 }).then(() => true, () => false));
  await flat.screenshot({ path: join(out, 'no-webgl.png') });
  await plain.close();

  const still = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
  await still.goto(url); await still.waitForSelector('[data-ready]'); await still.waitForTimeout(600);
  // 球の縁は、止まっていても描くたびに 1px 未満だけ揺れる（GPU の丸め）。半分に縮めて、目に見える差だけを数える
  const small = async () => sharp(await still.screenshot()).resize(640).removeAlpha().raw().toBuffer();
  const same = async () => { const a = await small(); await still.waitForTimeout(900); const b = await small(); return a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 24), 0) < 20; };
  expect('「視差効果を減らす」では入口が動かない', await same());
  await still.locator('.dxm-rail button', { hasText: '建設・工事業' }).click(); await still.waitForTimeout(900);
  expect('「視差効果を減らす」では業種の中も動かない', await same());
  await still.close();

  const keys = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await keys.goto(url); await keys.waitForSelector('[data-ready]');
  const focused = () => keys.evaluate(() => (document.activeElement?.matches('button, a, [tabindex]') ? document.activeElement.textContent : ''));
  const tabTo = async (text) => { for (let i = 0; i < 60; i++) { if ((await focused()).includes(text)) return true; await keys.keyboard.press('Tab'); } return false; };
  const at = () => keys.locator('.dxm').getAttribute('data-view');
  expect('Tab で業種の一覧の「建設・工事業」に届く', await tabTo('建設・工事業'));
  await keys.keyboard.press('Enter'); await keys.waitForTimeout(1700);
  expect('Enter で業種に入る', await at() === 'industry');
  expect('Tab で「施工管理」に届く', await tabTo('施工管理'));
  await keys.keyboard.press('Enter'); await keys.waitForTimeout(1200);
  expect('Enter で画面が開く', await at() === 'screen');
  expect('Tab で画面の中のボタンに届く', await tabTo('雨で1日のばす'));
  await keys.keyboard.press('Escape'); await keys.waitForTimeout(1000);
  expect('Esc で業種に戻り、元の業務にフォーカスが返る', await at() === 'industry' && (await focused()).includes('施工管理'));
  await keys.keyboard.press('Escape'); await keys.waitForTimeout(1000); // 一覧が現れてから返る
  expect('Esc で全業種に戻り、一覧にフォーカスが返る', await at() === 'sky' && await (await focused()).endsWith('建設・工事業'));
  await keys.close();

  const html = await (await fetch(url.replace(/\/$/, ''))).text();
  expect(`直接開いた HTML に題と noindex がある`, /<title>中小企業DXマップ/.test(html) && /name="robots" content="noindex"/.test(html));
  return `いろいろな端末\n${log.join('\n')}`;
}

// fps を正しく測るため、画面サイズごとに順に流す（同時に描くと GPU を取り合う）。スマホ・タブレットの版は dxmap-small.mjs
const results = [];
for (const s of sizes.filter((x) => /^\d+x/.test(x))) results.push(await desktop(s).catch((e) => { failed = true; return `${s}\n  ✗ ${e.message.slice(0, 400)}`; }));
results.push(...await Promise.all(sizes.filter((x) => x.startsWith('sky:')).map((x) => skyOnly(x.slice(4)).catch((e) => { failed = true; return `入口 ${x}\n  ✗ ${e.message.slice(0, 400)}`; }))));
results.push(...await Promise.all(sizes.filter((x) => x.startsWith('jobs:')).map((x) => jobsOnly(x.slice(5)).catch((e) => { failed = true; return `業務 ${x}\n  ✗ ${e.message.slice(0, 400)}`; }))));
if (sizes.includes('modes')) results.push(await modes().catch((e) => { failed = true; return `いろいろな端末\n  ✗ ${e.message.slice(0, 400)}`; }));
console.log(results.join('\n'));
await browser.close();
process.exit(failed ? 1 : 0);
