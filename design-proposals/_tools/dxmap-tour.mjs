// /dx-map の画面の例を確かめる道具（dxmap-results.mjs・dxmap-paper.mjs）が一緒に使う部分。ブラウザを開く・全部の画面を回る・問題をまとめて出す・明るさの比を測る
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
      await page.waitForSelector(small ? '.dxm-list > .dxm-btn' : '.dxm-job[data-lit]');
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

/** root の中の文ごとに、字と地の明るさの比を測る。文字を消して撮り、地の明るい所と暗い所のうち悪い方で比べる */
export async function ratios(page, root = '.dxm') {
  await page.evaluate((q) => {
    const list = [], w = document.createTreeWalker(document.querySelector(q), NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const n = w.currentNode, t = n.data.trim(), e = n.parentElement;
      if (!t || e.closest('.sr, .sr-only')) continue;
      let o = 1, hidden = false;
      for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); o *= +c.opacity; if (c.display === 'none' || c.visibility === 'hidden') hidden = true; }
      if (hidden || o < 0.05) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) {
        if (r.width <= 2) continue;
        const over = [...document.querySelectorAll('.pslot:not([data-shut]) .paper, .phone')].find((x) => !x.contains(e)), b = over?.getBoundingClientRect();
        let right = r.right;
        if (b && b.top < r.bottom && b.bottom > r.top && b.left < r.right && b.right > r.left) { if (innerWidth <= 900) continue; right = Math.min(right, b.left - 3); if (right - r.left < 6) continue; }
        list.push({ t: t.slice(0, 16), c: getComputedStyle(e).color, o, x: r.left + scrollX, y: r.top + scrollY + r.height * 0.2, w: right - r.left, h: r.height * 0.6 });
      }
    }
    window.texts = list;
    const s = document.createElement('style');
    s.id = 'no-text';
    s.textContent = '.dxm.dxm *, .dxm.dxm *::before, .dxm.dxm *::after { color: transparent !important; text-shadow: none !important; text-decoration-color: transparent !important; transition: none !important; } .dxm s *::after, .dxm s::after { opacity: 0 !important; }';
    document.head.append(s);
  }, root);
  await page.waitForTimeout(40);
  const png = (await page.screenshot({ fullPage: true })).toString('base64');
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
