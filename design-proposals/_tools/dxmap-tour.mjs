// /dx-map の画面の例を確かめる道具（dxmap-results.mjs・dxmap-paper.mjs・dxmap-find.mjs）が一緒に使う部分。ブラウザを開く・全部の画面を回る・画面と紙の字を測る・問題をまとめて出す・明るさの比を測る
import { createRequire } from 'node:module';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const args = process.argv.slice(2);
export const only = args.find((a) => a.startsWith('--only='))?.slice(7) ?? '';
/** url と出力フォルダと、流す検査 */
export const [url, out, ...asked] = args.filter((a) => !a.startsWith('--'));
export const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const PAGES = 4;
let failed = false;
/** 1 つでも問題があったか */
export const isBad = () => failed;
export const fail = () => { failed = true; };

/** スマホ・タブレットの版で開く大きさか（src/pages/dxmap/page.ts の ORRERY と同じ境目） */
export const isSmall = (size) => { const [w, h] = size.split('x').map(Number); return w < 1240 || h < 700; };
/** 最初の絵と操作がそろった印・業種の行・業務の行（どちらの版か） */
export const READY = (small) => (small ? '.pk-orb:not(#dxm-shell *)' : '[data-ready]'), INDUSTRY = (small) => (small ? '.pk-orb' : '.dxm-rail button'), JOB = (small) => (small ? '.pk-row' : '.dxm-job');
/** 押す。スマホの版では、送らないと見えない行や、知らせの帯の下にあるボタンもある */
export const tapOn = (at) => at.evaluate((e) => e.click());
export async function open(size, calm) {
  const [width, height] = size.split('x').map(Number), small = isSmall(size), page = await browser.newPage({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: small, hasTouch: small });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`エラー ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()} ${m.text().slice(0, 160)}`); });
  await page.goto(url);
  await page.waitForSelector(READY(small), { timeout: 30000, state: 'attached' });
  return { page, small, errors };
}
/** 業務の名前で探す。名前の下の困りごとに同じ言葉があっても、そちらには当てない */
export const named = (job) => new RegExp(`^\\s*\\d?\\s*${job}`);
/** 紙か画面かを替えて、替わり終わるまで待つ。飛んでくる動きの途中なら、残りは飛ばされる */
export async function show(page, side) {
  await page.locator('.dxm-swap button').nth(side === 'paper' ? 0 : 1).evaluate((e) => e.click());
  await page.waitForFunction((to) => { const e = document.querySelector('.dxm-lever'); return e?.dataset.end === (to === 'paper' ? 'l' : 'r') && (to !== 'paper' || document.querySelector('.dxm-paper .obj')); }, side, { timeout: 8000 });
}
/** 全部の業種の全部の画面を 1 回ずつ開いて、side（紙か画面）にして fn を呼ぶ。業種共通の業務は、最初の業種と、専用の画面のある建設だけで見る */
export async function tour(size, calm, fn, side = 'screen') {
  const screens = [];
  await Promise.all(Array.from({ length: PAGES }, async (_, k) => {
    const { page, small, errors } = await open(size, calm);
    for (let i = 0; i < 24; i++) {
      if (i % PAGES !== k) continue;
      const row = page.locator(INDUSTRY(small)).nth(i), industry = (await row.textContent()).replace(/\s+|→/g, '');
      if (only && !industry.includes(only)) continue;
      await tapOn(row);
      await page.waitForSelector(small ? '[data-at="industry"] .pk-row' : '.dxm-job[data-lit]');
      if (!calm) await page.waitForTimeout(1200);
      const lit = small ? Array(await page.locator('.pk-row').count()).fill(true) : await page.locator('.dxm-job').evaluateAll((all) => all.map((e) => e.hasAttribute('data-lit')));
      for (const [n, on] of lit.entries()) {
        if (!on || (n > 5 && ![0, 2].includes(i))) continue;
        await tapOn(page.locator(small ? `.pk-row[data-job-at='${n}']` : `.dxm-job >> nth=${n}`));
        await page.waitForSelector('[data-view="screen"] .res');
        const tabs = await page.locator('.dxm-tabs button').count();
        for (let t = 0; t < Math.max(1, tabs); t++) {
          if (t) await page.locator('.dxm-tabs button').nth(t).evaluate((e) => e.click()); // スマホでは、知らせの帯の下に隠れていることがある
          await show(page, side);
          await page.waitForTimeout(calm ? 60 : 900);
          const name = `${industry}｜${await page.locator('.dxm-screen__head h2').textContent()}`;
          screens.push(name);
          await fn(page, name, `${String(i + 1).padStart(2, '0')}-${String(n + 1).padStart(2, '0')}-${t + 1}`, errors).catch((e) => report(name, [`例外 ${e.message.slice(0, 160)}`]));
          report(name, errors.splice(0));
        }
        await tapOn(page.locator(small ? '.pk-back' : '.dxm-close'));
        await page.waitForSelector('[data-view="industry"]');
        if (!calm) await page.waitForTimeout(900);
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('[data-view="sky"]');
      if (!calm) await page.waitForTimeout(1200);
    }
    await page.close();
  }));
  return screens.length;
}
let bad = new Map();
export const report = (where, list) => { if (list.length) { failed = true; bad.set(where, [...new Set([...(bad.get(where) ?? []), ...list])]); } };
export const flush = (title) => { console.log(`${title}: ${bad.size ? `✗ ${bad.size} か所` : 'OK'}`); for (const [k, v] of bad) console.log(`    ${k}｜${v.slice(0, 6).join(' / ')}`); bad = new Map(); };

/** root の中の文ごとに、字と地の明るさの比を測る。full が無ければ、見えている範囲だけ（画面に貼り付く帯は、全長の写しでは場所がずれる）。文字を消して撮り、地の明るい所と暗い所のうち悪い方で比べる */
export async function ratios(page, root = '.dxm', full = true) {
  await page.evaluate(([q, full]) => {
    const list = [], small = !!document.querySelector('.dxm-pocket'), w = document.createTreeWalker(document.querySelector(q), NodeFilter.SHOW_TEXT);
    // 小さい版は、上の帯・下の書類の縁に半分だけ隠れる行がある。上下左右の端まで見え、書類の影（上へ 12px）と、相手のスマホの影（脇と、下へ 48px）も掛からない字だけを測る（残りは、次に送った所で測る）
    const sheet = small && document.querySelector('.pslot:not([data-shut]) .paper'), top = sheet ? sheet.getBoundingClientRect().top : 1e9, phone = small && document.querySelector('.phone'), foot = phone ? phone.getBoundingClientRect().bottom : -1e9;
    const shown = (r, e) => (r.bottom < top - 12 || r.top > top || sheet.contains(e)) && (r.top > foot + 48 || phone.contains(e) || !!e.closest('.pk-bar')) && (small ? [[0.5, 0.05], [0.5, 0.95], [0.03, 0.5], [0.97, 0.5]] : [[0.5, 0.5]]).every(([x, y]) => { const hit = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); return e.contains(hit) || (small && hit && !!e.closest('.dxm-paper') && !hit.closest('.pk-bar, .dxm-said')); }); // 紙は押す物ではないので、下の物が返る
    while (w.nextNode()) {
      const n = w.currentNode, t = n.data.trim(), e = n.parentElement;
      if (!t || e.closest('.sr, .sr-only')) continue;
      let o = 1, hidden = false;
      for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); o *= +c.opacity; if (c.display === 'none' || c.visibility === 'hidden') hidden = true; }
      if (hidden || o < 0.05) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) {
        if (r.width <= 2 || (!full && (r.top < 0 || r.bottom > innerHeight || !shown(r, e)))) continue;
        const over = [...document.querySelectorAll('.pslot:not([data-shut]) .paper, .phone')].find((x) => !x.contains(e)), b = over?.getBoundingClientRect();
        let right = r.right;
        if (b && b.top < r.bottom && b.bottom > r.top && b.left < r.right && b.right > r.left) { if (document.querySelector('.dxm-pocket')) continue; right = Math.min(right, b.left - 3); if (right - r.left < 6) continue; }
        list.push({ t: t.slice(0, 16), c: getComputedStyle(e).color, o, x: r.left + (full && scrollX), y: r.top + (full && scrollY) + r.height * 0.2, w: right - r.left, h: r.height * 0.6 });
      }
    }
    window.texts = list;
    const s = document.createElement('style');
    s.id = 'no-text';
    s.textContent = `${q} *, ` + '.dxm.dxm *, .dxm.dxm *::before, .dxm.dxm *::after { color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; transition: none !important; } .dxm s *::after, .dxm s::after { opacity: 0 !important; }';
    document.head.append(s);
  }, [root, full]);
  await page.waitForTimeout(40);
  const png = (await page.screenshot({ fullPage: full })).toString('base64');
  return page.evaluate(async (data) => {
    document.getElementById('no-text').remove();
    const i = new Image(); i.src = `data:image/png;base64,${data}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
    const x = c.getContext('2d', { willReadFrequently: true }), k = i.width / innerWidth;
    x.drawImage(i, 0, 0);
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, lum = (r, g, b) => 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    return window.texts.map((o) => {
      const m = o.c.match(/[\d.]+/g).map(Number), al = (m[3] ?? 1) * o.o, q = x.getImageData(o.x * k | 0, o.y * k | 0, Math.max(1, o.w * k | 0), Math.max(1, o.h * k | 0)).data, a = [];
      for (let j = 0; j < q.length; j += 4) a.push([lum(q[j], q[j + 1], q[j + 2]), q[j], q[j + 1], q[j + 2]]);
      a.sort((u, v) => u[0] - v[0]);
      const ratio = (b) => { const l = lum(...[0, 1, 2].map((z) => m[z] * al + b[z + 1] * (1 - al))), [u, z] = l > b[0] ? [b[0], l] : [l, b[0]]; return (z + 0.05) / (u + 0.05); };
      return [o.t, Math.min(ratio(a[a.length * 0.1 | 0]), ratio(a[a.length * 0.9 | 0]))];
    });
  }, png);
}

/** 1 画面ずつ送りながら fn を呼ぶ。上の帯の分だけ重ねて送る */
export async function views(page, fn) {
  const [n, step] = await page.evaluate(() => [Math.ceil((document.documentElement.scrollHeight - innerHeight) / (innerHeight - 80)), innerHeight - 80]);
  for (let i = 0; i <= n; i++) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), i * step); await page.waitForTimeout(60); await fn(); }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
}

/** ページの中で動く。root の中の、見えている文を 1 つずつ測る */
export function measureScreen(root = '.dxm') {
  const out = [], W = innerWidth, H = innerHeight, small = !!document.querySelector('.dxm-pocket'), min = small ? 12 : H >= 1080 ? 16 : 12;
  const all = (q, e = document) => [...e.querySelectorAll(q)], box = (e) => e.getBoundingClientRect(), words = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], g = document.createRange();
  const seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  const BOXES = [['.k-board .b', '棒'], ['.row', '行'], ['.k-sen .g', '計器'], ['.k-talk .out', '返事'], ['.k-talk .q', '問い'], ['.k-cap .src', '元'], ['.daily__photos > div', '写真'], ['.bill__in', '左'], ['.bill__out', '右'], ['.pay__page', '紙'], ['.cost__low > section', '下'], ['.body', '中身'], ['.msg', '知らせ'], ['.paper .ce', '欄'], ['.paper .tbl > *', '欄'], ['.paper', '書類'], ['.tx', '文'], ['.strip', '下の帯'], ['.dxm-facts > *', '説明'], ['.dxm-screen__head', '見出し'], ['td', '升']];
  const walk = document.createTreeWalker(document.querySelector(root), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, t = n.data.trim(), e = n.parentElement;
    if (!t || e.closest('.sr, .sr-only, .old, [aria-hidden] .dxm-label, .pk-types') || !seen(e)) continue;
    const size = parseFloat(getComputedStyle(e).fontSize);
    g.selectNodeContents(n);
    const lines = [...g.getClientRects()].filter((r) => r.width > 0.5);
    if (!lines.length) continue;
    if (size < min - 0.05) out.push(`字が小さい ${size.toFixed(1)}「${t.slice(0, 10)}」`);
    for (const r of lines) {
      if (r.left < -0.5 || r.right > W + 0.5 || (!small && (r.top < 0 || r.bottom > H))) out.push(`画面の外「${t.slice(0, 12)}」`);
      const pad = (r.height - size * 0.92) / 2;
      texts.push({ t: t.slice(0, 14), e, l: r.left, r: r.right, a: r.top + pad, b: r.bottom - pad });
    }
    if (new Set(lines.map((r) => Math.round(r.top))).size > 1) {
      const starts = new Set([...words.segment(n.data)].map((x) => x.index));
      let y = null;
      for (let i = 0; i < n.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = box(g); if (!r.width) continue; if (y !== null && r.top > y + r.height * 0.5 && !starts.has(i)) out.push(`語の途中で改行「${n.data.slice(Math.max(0, i - 4), i)}/${n.data.slice(i, i + 4)}」`); y = r.top; }
    }
    for (const [q, name] of BOXES) {
      const k = e.closest(q);
      if (!k || (small && k.scrollHeight > k.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(k).overflowY))) continue; // 低い窓の書類は、中で送って読む
      const b = box(k), y = k.matches('td') ? 9 : 1.2;
      if (lines.some((r) => { const p = (r.height - size) / 2; return r.left < b.left - 1.2 || r.right > b.right + 1.2 || r.top + p < b.top - y || r.bottom - p > b.bottom + y; })) out.push(`${name}からはみ出す「${t.slice(0, 14)}」`);
      if (q !== '.paper' && q !== '.msg') break;
    }
  }
  // 折り返しの所（<br> で決めた所は除く）: 熟語（漢字の続き 6 字まで）・カタカナの語（9 字まで）の中で折れていないか。行の頭に助詞や「、」「・」が来ていないか。困りごと・こう変わるは、データの文節の切れ目で折るので除く
  const HAN = /[一-龠々]/, KANA = /[ァ-ヶー]/, run = (t, k, re) => { let a = k, b = k; while (a && re.test(t[a - 1])) a--; while (b < t.length && re.test(t[b])) b++; return b - a; };
  for (const e of all('.dxm-screen :is(p, .v, blockquote, h3, .cv, .nm, .msg .t span, .next > span, .k-board .lb > span, small, h2, h4)')) {
    if (!seen(e) || e.closest('.sr, .old, .dxm-facts section:nth-child(-n+2)') || e.querySelector('p, blockquote')) continue;
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), chars = [];
    while (w.nextNode()) {
      const n = w.currentNode;
      if (n.parentElement.closest('.sr, s, svg') || !seen(n.parentElement)) continue;
      const base = e.matches('.next > span') ? 0 : n.parentElement;
      for (let i = 0; i < n.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = box(g); if (r.width) chars.push({ c: n.data[i], y: r.top + r.height / 2, h: r.height, base, sp: /\s/.test(n.data[i - 1] ?? '') || (!i && n.previousSibling?.nodeName === 'BR') }); }
    }
    const t = chars.map((x) => x.c).join('');
    chars.forEach((x, i) => {
      const p = chars[i - 1];
      if (!p || x.sp || x.base !== p.base || x.y < p.y + x.h * 0.6) return;
      const wrong = (HAN.test(p.c) && HAN.test(x.c) && run(t, i, HAN) < 7 && !/[様前日月化]/.test(p.c)) || (KANA.test(p.c) && KANA.test(x.c) && run(t, i, KANA) < 10) || /[・、。）」ーゃゅょっ]/.test(x.c)
        || (/[をがはにのでと]/.test(x.c) && !/[、。 」]/.test(p.c) && !/^(でき|とら|はが|はか|はる|とき|とこ|との|のこ|のば|にお)/.test(t.slice(i, i + 2))) || (/[中済待分]/.test(x.c) && HAN.test(p.c));
      if (wrong) out.push(`折り返しが悪い「${t.slice(Math.max(0, i - 7), i)}/${t.slice(i, i + 6)}」`);
    });
  }
  // 前の値（打ち消し線の字）が、行の線や棒にかからないか
  for (const e of all('.res .body s').filter(seen)) {
    const s = e.querySelector('span') ?? e, r = box(s), size = parseFloat(getComputedStyle(s).fontSize), top = r.top + (r.height - size) / 2, bottom = r.bottom - (r.height - size) / 2, k = e.closest('.row, .cap, .al, li, td, tr');
    if (!r.width) continue;
    if (k) { const b = box(k); if (top < b.top - 0.5 || bottom > b.bottom + 0.5) out.push(`前の値が行の線にかかる「${s.textContent}」`); }
    for (const q of all('.bx i, .bx u, .cost__bar i', k ?? e)) { const b = box(q); if (b.width && r.left < b.right && r.right > b.left && top < b.bottom - 0.5 && bottom > b.top + 0.5) out.push(`前の値が棒にかかる「${s.textContent}」`); }
  }
  const inPaper = (e) => !!e.closest('.pslot'), banner = (e) => small && !!e.closest('.phone, .pk-bar'); // 上の帯は、送った中身の上に重なる
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (inPaper(a.e) !== inPaper(b.e) || banner(a.e) !== banner(b.e) || a.e.closest('.bids__flag') || b.e.closest('.bids__flag')) continue;
    if (a.l < b.r - 1 && a.r > b.l + 1 && a.a < b.b - 1.5 && a.b > b.a + 1.5) out.push(`重なり「${a.t}」×「${b.t}」`);
  }
  // スマホの版: 押した結果の文が、上の帯や知らせの下に隠れていないか
  const cur = small && all('.res .head .cur')[0], hit = all('.res .body .hit')[0], roof = Math.max(...all('.pk-bar, .phone .msg').filter(seen).map((e) => box(e).bottom), 0);
  if (cur && hit && box(cur).top < roof - 1 && box(cur).bottom > roof - 40 && box(hit).top < roof) out.push('押した結果が、上の帯の下に隠れる');
  const presses = all('.head .bt > *, .next, .dxm-gold').filter(seen);
  for (const x of texts) if (!inPaper(x.e) && !banner(x.e)) for (const k of presses) { if (k.contains(x.e)) continue; const b = box(k); if (x.l < b.right + 3 && x.r > b.left - 3 && x.a < b.bottom && x.b > b.top) out.push(`押す所と重なる「${x.t}」`); }
  const paper = all('.pslot:not([data-shut]) .paper')[0];
  if (paper && !small) { const b = box(paper); for (const e of all('.head .cur, .head .bt, .next, .dxm-gold, .dxm-facts :is(h3, p, dl)').filter(seen)) { const r = box(e); if (r.width && r.left < b.right && r.right > b.left && r.top < b.bottom - 1 && r.bottom > b.top + 1) out.push(`書類が隠す「${e.textContent.slice(0, 10)}」`); } }
  for (const e of all('.dxm-screen :is(button, a)').filter(seen)) { const r = box(e); if (r.width && (r.width < 43.5 || r.height < (!small && e.matches('.dxm-more') ? 24 : 43.5))) out.push(`押す所が小さい ${Math.round(r.width)}×${Math.round(r.height)}「${(e.textContent || e.ariaLabel || '').slice(0, 8)}」`); }
  if (document.documentElement.scrollWidth > W) out.push(`横にはみ出す ${document.documentElement.scrollWidth}`);
  const says = (q) => texts.some((x) => x.e.closest(q) && /架空のデータ/.test(x.t));
  if (!says('.strip') || (paper && !says('.paper')) || (all('.msg').length && !says('.msg'))) out.push('「架空のデータ」が無い');
  if (paper) { const r = box(paper); if (r.top < -1 || r.left < -1 || r.right > W + 1) out.push(`書類が画面の外 ${Math.round(r.top)}`); }
  return [...new Set(out)];
}

/** ページの中で動く。出ている紙を測る */
export function measurePaper() {
  const bad = [], $ = (q, e = document) => [...e.querySelectorAll(q)], obj = $('.dxm-paper .obj')[0], leaf = $('.leaf', obj)[0].getBoundingClientRect(), least = innerHeight >= 1080 && !document.querySelector('.dxm-pocket') ? 14 : 12;
  // 「良・注意・不良」の間の点は、丸で囲んだ線が通ってよい
  const texts = $('.hw, .pr, .fic', obj).filter((e) => !e.closest('.ask, .seal') && e.textContent !== '・').map((e) => {
    const r = e.getBoundingClientRect(), size = parseFloat(getComputedStyle(e).fontSize), trim = Math.max(0, (r.height - size) / 2) + size * 0.06;
    return { e, t: e.textContent.replace(/\u00a0/g, ' '), size, say: e.closest('.say'), l: r.left, r: r.right, a: r.top + trim, b: r.bottom - trim };
  });
  const name = (x) => `「${x.t.slice(0, 14)}」`, hit = (a, b, gap = 1) => a.l < b.r - gap && a.r > b.l + gap && a.a < b.b - 1.5 && a.b > b.a + 1.5;
  for (const x of texts) {
    if (x.size < least - 0.05) bad.push(`字が小さい ${x.size.toFixed(1)}${name(x)}`);
    if (x.l < leaf.left + 1 || x.r > leaf.right - 1 || x.a < leaf.top || x.b > leaf.bottom) bad.push(`紙からはみ出す${name(x)}`);
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) if (hit(texts[i], texts[j])) bad.push(`重なり${name(texts[i])}×${name(texts[j])}`);
  // 机の上の紙・付せんの字は、その 1 枚の中に収まる
  const pages = $('.sheet, .slip, .clipped, .passbook, .plate, .bar', obj).map((e) => ({ e, q: e.getBoundingClientRect() }));
  for (const x of texts) {
    const mx = (x.l + x.r) / 2, my = (x.a + x.b) / 2, on = pages.filter(({ q }) => mx > q.left && mx < q.right && my > q.top && my < q.bottom).sort((a, b) => a.q.width - b.q.width)[0];
    if (on && !x.say && (x.l < on.q.left + 1 || x.r > on.q.right - 1)) bad.push(`${on.e.className} の端に掛かる${name(x)}`);
  }
  // 金具・ひも・ペン・確認印と、字
  const things = $('.clasp, .cord, .pens, .kaku, .clipped > i', obj).map((e) => { const q = e.getBoundingClientRect(), k = e.matches('.clasp') ? 0.1 : e.matches('.cord') ? 0.34 : 0; return { n: e.className || 'clip', l: q.left + q.width * (e.matches('.cord') ? 0.05 : k * 0.3), r: q.right - q.width * k * 0.3, a: q.top + q.height * (e.matches('.pens') ? 0.12 : k), b: q.bottom - q.height * k }; });
  for (const x of texts) for (const o of things) if (hit(x, o)) bad.push(`${o.n} と重なる${name(x)}`);
  // 紙に書いた字は、題・気づき・断りと、紙だけの決まった字のほかは、画面にもある
  const flat = (s) => s.replace(/[\s\u2060\u00a0]/g, ''), seen = flat($('.dxm-screen .res')[0].textContent);
  const OWN = /^(！|良|注意|不良|・|[\d.,]+\D{0,3}(足りない|過ぎている)|範囲[\d.,〜−-]+|架空のデータによる紙の例|[−\d,.]+\D{0,2})$/;
  for (const x of texts) { const s = flat(x.t); if (!x.say && !x.e.closest('.ttl') && !seen.includes(s) && !OWN.test(s)) bad.push(`画面に無い字${name(x)}`); }
  if (texts.length < 12) bad.push(`字が ${texts.length} つしか無い`);
  return [...new Set(bad)];
}

/** ページの中で動く。画面の例と紙の中身（もう測ってある）を除いた、部品の字を測る */
export function measure(root) {
  const bad = [], small = !!document.querySelector('.dxm-pocket'), min = !small && innerHeight >= 1080 ? 16 : 12, SKIP = '.res, .dxm-paper, .sr, .sr-only, .dxm-labels, .dxm-title, .dxm-seek input, script, style', g = document.createRange(), cuts = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], base = document.querySelector(root);
  const seen = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  /** 切り取る親と、送って読む親 */
  const frame = (e) => { let b = [-1e9, -1e9, 1e9, 1e9], rolls = null; for (let x = e; x && x !== document.body; x = x.parentElement) { const { overflowX: ox, overflowY: oy } = getComputedStyle(x); if (/auto|scroll/.test(oy) && x.scrollHeight > x.clientHeight + 1) rolls ??= x; if (/hidden|clip|auto|scroll/.test(ox + oy)) { const r = x.getBoundingClientRect(); b = [Math.max(b[0], r.left), Math.max(b[1], r.top), Math.min(b[2], r.right), Math.min(b[3], r.bottom)]; } } return { b, rolls }; };
  const walk = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, t = n.data.trim(), e = n.parentElement;
    if (!t || e.closest(SKIP) || !seen(e) || (e.offsetWidth === 1 && e.offsetHeight === 1)) continue; // 1px の箱は、読み上げのためだけの字
    g.selectNodeContents(n);
    const size = parseFloat(getComputedStyle(e).fontSize), name = `「${t.slice(0, 14)}」`, { b, rolls } = frame(e);
    let lines = [...g.getClientRects()].filter((r) => r.width > 0.5);
    if (rolls) lines = lines.filter((r) => r.top >= b[1] - 2 && r.bottom <= b[3] + 2);
    if (e.closest('.pk-types')) lines = lines.filter((r) => r.left >= b[0] - 1 && r.right <= b[2] + 1); // 横に送って読む札
    if (!lines.length) continue;
    const key = e.closest('button, a')?.getBoundingClientRect();
    if (size < min - 0.05) bad.push(`字が小さい ${size.toFixed(1)}${name}`);
    for (const r of lines) {
      const pad = (r.height - size * 0.92) / 2;
      if (r.left < -0.5 || r.right > innerWidth + 0.5 || (!small && (r.top + pad < 0 || r.bottom - pad > innerHeight))) bad.push(`画面の外${name}`);
      else if (r.left < b[0] - 1 || r.right > b[2] + 1 || (!rolls && (r.top + pad < b[1] - 1 || r.bottom - pad > b[3] + 1))) bad.push(`切れ${name}`);
      if (key && (r.left < key.left - 1 || r.right > key.right + 1)) bad.push(`釦に入らない${name}`);
      texts.push({ t: name, e, l: r.left, r: r.right, a: r.top + pad, b: r.bottom - pad });
    }
    if (new Set(lines.map((r) => Math.round(r.top))).size > 1) {
      const starts = new Set([...cuts.segment(n.data)].map((x) => x.index));
      let y = null;
      // 業種の名前は「・」の後ろだけ。漢字の続き（6 字まで）と「…業」は、語分けでは切れても折らない（農林水産｜業・リサイクル｜業）
      const HAN = /[一-龠々]/, joined = (i) => { let a = i, b = i; while (a && HAN.test(n.data[a - 1])) a--; while (b < n.length && HAN.test(n.data[b])) b++; return (a < i && b > i && b - a < 7) || (n.data[i] === '業' && /[ァ-ヶーA-Za-z]/.test(n.data[i - 1])); }, name = e.closest('.pk-orb, .pk-head h1, .pk-who h2, .pk-end nav, .pk-also b, .pk-job small');
      for (let i = 1; i < n.length; i++) if ((name && n.data[i - 1] !== '・') || (small && joined(i))) starts.delete(i);
      for (let i = 0; i < n.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (!r.width) continue; if (y !== null && r.top > y + r.height * 0.5 && (!starts.has(i) || /[、。・）」ーゃゅょっをがはにのでと]/.test(n.data[i]))) bad.push(`改行が悪い「${n.data.slice(Math.max(0, i - 5), i)}/${n.data.slice(i, i + 5)}」`); y = r.top; }
    }
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (small && !!a.e.closest('.dxm-said') !== !!b.e.closest('.dxm-said')) continue; if (a.e !== b.e && a.l < b.r - 1 && a.r > b.l + 1 && a.a < b.b - 1.5 && a.b > b.a + 1.5) bad.push(`重なり${a.t}×${b.t}`); }
  // 説明の帯の下線の文字は 2 つ重なるので、広い画面では 24px 以上とする
  const keys = [...base.querySelectorAll('a, button')].filter((e) => !e.closest('.res, .dxm-paper, .dxm-lever, .dxm-labels, .dxm-rail, .dxm-scale') && seen(e));
  for (const e of keys) { const r = e.getBoundingClientRect(), after = getComputedStyle(e, '::after'), h = Math.max(r.height, after.content !== 'none' && after.position === 'absolute' ? parseFloat(after.height) || 0 : 0); if (r.width && h < (!small && e.matches('.dxm-more') ? 24 : 43.5)) bad.push(`押す所が低い ${Math.round(h)}「${(e.textContent || e.ariaLabel).trim().slice(0, 10)}」`); }
  if (document.documentElement.scrollWidth > innerWidth) bad.push(`横にはみ出す ${document.documentElement.scrollWidth}`);
  return [...new Set(bad)];
}
