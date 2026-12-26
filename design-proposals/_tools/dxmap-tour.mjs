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

export async function open(size, calm) {
  const [width, height] = size.split('x').map(Number), small = width <= 900, page = await browser.newPage({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: small, hasTouch: small });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`エラー ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()} ${m.text().slice(0, 160)}`); });
  await page.goto(url);
  await page.waitForSelector(small ? '.dxm-list' : '[data-ready]', { timeout: 30000 });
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
      const row = page.locator(small ? '.dxm-row' : '.dxm-rail button').nth(i), industry = (await row.innerText()).replace(/\s+|→/g, '');
      if (only && !industry.includes(only)) continue;
      await row.click();
      const list = small ? '.dxm-list .dxm-row' : '.dxm-job';
      await page.waitForSelector(small ? '.dxm-list > .dxm-bar' : '.dxm-job[data-lit]');
      if (!calm) await page.waitForTimeout(1200);
      const lit = await page.locator(list).evaluateAll((all) => all.map((e) => e.hasAttribute('data-lit')));
      for (const [n, on] of lit.entries()) {
        if (!on || (n > 5 && ![0, 2].includes(i))) continue;
        await page.locator(list).nth(n).click();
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
        if (small) await page.locator('.dxm-btn', { hasText: '業務の一覧' }).evaluate((e) => e.click()); else await page.evaluate(() => document.querySelector('.dxm-close').click());
        await page.waitForSelector('[data-view="industry"]');
        if (!calm) await page.waitForTimeout(900);
      }
      if (small) await page.locator('.dxm-btn', { hasText: '全業種' }).click(); else await page.keyboard.press('Escape');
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
    const list = [], w = document.createTreeWalker(document.querySelector(q), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.data.trim(), e = n.parentElement;
      if (!t || e.closest('.sr, .sr-only')) continue;
      let o = 1, hidden = false;
      for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); o *= +c.opacity; if (c.display === 'none' || c.visibility === 'hidden') hidden = true; }
      if (hidden || o < 0.05) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) {
        if (r.width <= 2 || (!full && (r.top < 0 || r.bottom > innerHeight || !e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))))) continue;
        const over = [...document.querySelectorAll('.pslot:not([data-shut]) .paper, .phone')].find((x) => !x.contains(e)), b = over?.getBoundingClientRect();
        let right = r.right;
        if (b && b.top < r.bottom && b.bottom > r.top && b.left < r.right && b.right > r.left) { if (innerWidth <= 900) continue; right = Math.min(right, b.left - 3); if (right - r.left < 6) continue; }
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

/** ページの中で動く。root の中の、見えている文を 1 つずつ測る */
export function measureScreen(root = '.dxm') {
  const out = [], W = innerWidth, H = innerHeight, small = W <= 900, min = small ? 12 : H >= 1080 ? 16 : 12;
  const all = (q, e = document) => [...e.querySelectorAll(q)], box = (e) => e.getBoundingClientRect(), words = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], g = document.createRange();
  const seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  const BOXES = [['.k-board .b', '棒'], ['.row', '行'], ['.k-sen .g', '計器'], ['.k-talk .out', '返事'], ['.k-talk .q', '問い'], ['.k-cap .src', '元'], ['.daily__photos > div', '写真'], ['.bill__in', '左'], ['.bill__out', '右'], ['.pay__page', '紙'], ['.cost__low > section', '下'], ['.body', '中身'], ['.msg', '知らせ'], ['.paper .ce', '欄'], ['.paper .tbl > *', '欄'], ['.paper', '書類'], ['.tx', '文'], ['.strip', '下の帯'], ['.dxm-facts > *', '説明'], ['.dxm-screen__head', '見出し'], ['td', '升']];
  const walk = document.createTreeWalker(document.querySelector(root), NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, t = n.data.trim(), e = n.parentElement;
    if (!t || e.closest('.sr, .sr-only, .old, [aria-hidden] .dxm-label') || !seen(e)) continue;
    if (W < 1200 && e.closest('.dxm-jobs')) continue; // 横に送って読む、業務の列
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
      if (!k) continue;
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
  const inPaper = (e) => !!e.closest('.pslot'), banner = (e) => small && !!e.closest('.phone');
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (inPaper(a.e) !== inPaper(b.e) || banner(a.e) !== banner(b.e) || a.e.closest('.bids__flag') || b.e.closest('.bids__flag')) continue;
    if (a.l < b.r - 1 && a.r > b.l + 1 && a.a < b.b - 1.5 && a.b > b.a + 1.5) out.push(`重なり「${a.t}」×「${b.t}」`);
  }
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
  const bad = [], $ = (q, e = document) => [...e.querySelectorAll(q)], obj = $('.dxm-paper .obj')[0], leaf = $('.leaf', obj)[0].getBoundingClientRect(), least = innerHeight >= 1080 ? 14 : 12;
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
