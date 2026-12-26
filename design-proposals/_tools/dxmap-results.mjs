// /dx-map の画面の例を全部開いて、押した結果を確かめる。使い方: node design-proposals/_tools/dxmap-results.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 pace:1440x810 keys …] [--only=業種名の一部]
//   layout:<大きさ>    押す前・押した直後・後・返事・書類をしまう・開き直す・元に戻す・4 回続けて押す、の全部で、文の切れ・重なり・はみ出し・語の途中の改行・小さすぎる字と押す所を測る。写しも残す
//   contrast:<大きさ>  文字と地の明るさの比を、画素で測る（4.5 未満を出す）
//   pace:<大きさ>      押してから読めるまでの時間（700ms を超えたら出す）と、transform・opacity のほかを動かしていないか
//   keys               キーボード・2 回押し・履歴・動きを減らす設定・コマ落ち
// 問題があれば終了コード 1。幅 900px 以下はスマホの版で開く
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const args = process.argv.slice(2), only = args.find((a) => a.startsWith('--only='))?.slice(7) ?? '', [url, out, ...asked] = args.filter((a) => !a.startsWith('--'));
const runs = asked.length ? asked : ['layout:1440x810', 'layout:1280x720', 'layout:1920x1080', 'layout:390x844', 'contrast:1440x810', 'pace:1440x810', 'keys'];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const PAGES = 4;
let failed = false;

async function open(size, calm) {
  const [width, height] = size.split('x').map(Number), small = width <= 900, page = await browser.newPage({ viewport: { width, height }, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: small, hasTouch: small });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`エラー ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()} ${m.text().slice(0, 160)}`); });
  await page.goto(url);
  await page.waitForSelector(small ? '.dxm-list' : '[data-ready]', { timeout: 30000 });
  return { page, small, errors };
}
/** 全部の業種の全部の画面を 1 回ずつ開いて、fn を呼ぶ。業種共通の業務は、最初の業種と、専用の画面のある建設だけで見る */
async function tour(size, calm, fn) {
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
const report = (where, list) => { if (list.length) { failed = true; bad.set(where, [...new Set([...(bad.get(where) ?? []), ...list])]); } };
const flush = (title) => { console.log(`${title}: ${bad.size ? `✗ ${bad.size} か所` : 'OK'}`); for (const [k, v] of bad) console.log(`    ${k}｜${v.slice(0, 6).join(' / ')}`); bad = new Map(); };

/** ページの中で動く。見えている文を 1 つずつ測る */
function measure() {
  const out = [], W = innerWidth, H = innerHeight, small = W <= 900, min = small ? 12 : H >= 1080 ? 16 : 12;
  const all = (q, e = document) => [...e.querySelectorAll(q)], box = (e) => e.getBoundingClientRect(), words = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], g = document.createRange();
  const seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  const BOXES = [['.k-board .b', '棒'], ['.row', '行'], ['.k-sen .g', '計器'], ['.k-talk .out', '返事'], ['.k-talk .q', '問い'], ['.k-cap .src', '元'], ['.daily__photos > div', '写真'], ['.bill__in', '左'], ['.bill__out', '右'], ['.pay__page', '紙'], ['.cost__low > section', '下'], ['.body', '中身'], ['.msg', '知らせ'], ['.paper .ce', '欄'], ['.paper .tbl > *', '欄'], ['.paper', '書類'], ['.tx', '文'], ['.strip', '下の帯'], ['.dxm-facts > *', '説明'], ['.dxm-screen__head', '見出し'], ['td', '升']];
  const walk = document.createTreeWalker(document.querySelector('.dxm'), NodeFilter.SHOW_TEXT);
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
  for (const e of all('.dxm-screen :is(button, a)').filter(seen)) { const r = box(e); if (r.width && (r.width < 43.5 || r.height < 43.5)) out.push(`押す所が小さい ${Math.round(r.width)}×${Math.round(r.height)}「${(e.textContent || e.ariaLabel || '').slice(0, 8)}」`); }
  if (document.documentElement.scrollWidth > W) out.push(`横にはみ出す ${document.documentElement.scrollWidth}`);
  const says = (q) => texts.some((x) => x.e.closest(q) && /架空のデータ/.test(x.t));
  if (!says('.strip') || (paper && !says('.paper')) || (all('.msg').length && !says('.msg'))) out.push('「架空のデータ」が無い');
  if (paper) { const r = box(paper); if (r.top < -1 || r.left < -1 || r.right > W + 1) out.push(`書類が画面の外 ${Math.round(r.top)}`); }
  return [...new Set(out)];
}

const press = (page) => page.evaluate(() => document.querySelector('.res .main').click());
const rest = (page, ms = 60) => page.waitForTimeout(ms);
async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const n = await tour(size, true, async (page, name, file) => {
    const look = async (state, shot) => { report(`${name} ${state}`, await page.evaluate(measure)); if (shot) await page.screenshot({ path: join(shots, `${file}${shot}.jpg`), type: 'jpeg', quality: 82 }); };
    const face = () => page.evaluate(() => ['.body', '.cur', '.l2', '.bt', '.strip'].map((q) => document.querySelector(`.res ${q}`).innerHTML.replace(/ style="[^"]*"/g, '')).join('|'));
    const first = await face();
    await look('押す前', 'a');
    // 盤の四隅が切れずに出ているか（clip-path で切れた所は elementFromPoint が素通りする）
    report(name, await page.evaluate(() => { const e = document.querySelector('.dxm-panel'); if (!e) return []; const r = e.getBoundingClientRect(); return [['左上', r.left + 6, r.top + 6], ['右上', r.right - 6, r.top + 6], ['左下', r.left + 6, r.bottom - 6], ['右下', r.right - 6, r.bottom - 6]].filter(([, x, y]) => !e.contains(document.elementFromPoint(x, y))).map(([c]) => `盤の${c}が切れている`); }));
    // 参考にした公開事例の板は、開いても盤の中に収まり、Esc で板だけが閉じる
    if (await page.locator('.dxm-sources > button').count()) {
      report(name, await page.evaluate(async () => {
        const b = document.querySelector('.dxm-sources > button'), out = [];
        b.click(); await new Promise((f) => setTimeout(f, 120));
        const a = document.querySelector('.dxm-sources__list').getBoundingClientRect(), p = document.querySelector('.dxm-panel')?.getBoundingClientRect() ?? { top: -scrollY, left: 0, right: innerWidth };
        if (a.top < p.top + 1 || a.left < p.left + 1 || a.right > p.right - 1) out.push(`公開事例の板がはみ出す（上 ${Math.round(a.top - p.top)}・左 ${Math.round(a.left - p.left)}）`);
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await new Promise((f) => setTimeout(f, 60));
        if (document.querySelector('.dxm').dataset.view !== 'screen') out.push('公開事例の板の Esc で盤まで閉じる');
        else if (b.getAttribute('aria-expanded') === 'true') out.push('公開事例の板が Esc で閉じない');
        return out;
      }));
    }
    await press(page); await rest(page, 260); await look('押した直後', 'b');
    // 前の値が消えるまで待たずに、消えた後の姿にする
    await page.evaluate(() => document.querySelector('.res').classList.remove('was-on', 'spot')); await rest(page, 260); await look('後', 'c');
    if (await page.locator('.res .phone .go').count()) { await page.evaluate(() => document.querySelector('.phone .go').click()); await rest(page, 80); await look('返事', 'd'); }
    if (await page.locator('.res .open').count()) {
      const flip = () => page.evaluate(() => document.querySelector('.res .open').click());
      await flip(); await rest(page); await look('書類をしまう');
      if (await page.locator('.pslot .paper').isVisible()) report(name, ['書類がしまえない']);
      await flip(); await rest(page); await look('開き直す');
    }
    await press(page); await rest(page);
    if (await face() !== first) report(name, ['元に戻らない']);
    for (let i = 0; i < 4; i++) await press(page);
    await rest(page, 120);
    if (await face() !== first) report(name, ['4 回続けて押すと崩れる']);
  });
  flush(`置き方 ${size}（${n} 画面）`);
}

/** 文字を消して撮り、地の明るい所と暗い所のうち悪い方で比べる */
async function contrast(size) {
  let low = 99, count = 0;
  const n = await tour(size, true, async (page, name) => {
    const look = async (state) => {
      await page.evaluate(() => {
        const list = [], w = document.createTreeWalker(document.querySelector('.dxm'), NodeFilter.SHOW_TEXT);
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
      });
      await rest(page, 40);
      const png = (await page.screenshot({ fullPage: true })).toString('base64');
      const ratios = await page.evaluate(async (data) => {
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
      count += ratios.length;
      for (const [t, r] of ratios) { low = Math.min(low, r); if (r < 4.5) report(`${name} ${state}`, [`${r.toFixed(2)}「${t}」`]); }
    };
    await look('押す前');
    await press(page); await rest(page, 260); await look('押した直後');
    if (await page.locator('.res .phone .go').count()) { await page.evaluate(() => document.querySelector('.phone .go').click()); await rest(page, 260); await look('返事'); }
  });
  flush(`明るさの比 ${size}（${n} 画面・${count} か所・一番低い比 ${low.toFixed(2)}）`);
}

async function pace(size) {
  const ends = [], works = [];
  const n = await tour(size, false, async (page, name) => {
    const r = await page.evaluate(() => {
      const t0 = performance.now();
      document.querySelector('.res .main').click();
      const work = performance.now() - t0, odd = new Set();
      let end = 0, who = '';
      for (const a of document.getAnimations()) {
        const e = a.effect.target;
        if (a instanceof CSSTransition || !e?.closest?.('.res')) continue;
        for (const k of a.effect.getKeyframes()) for (const q of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset', 'transform', 'transformOrigin', 'opacity', 'visibility'].includes(q)) odd.add(q);
        if (!e.closest('.body, .pslot, .phone, #dxm-say') || e.closest('.halo')) continue;
        const t = a.effect.getComputedTiming().endTime;
        if (t > end) { end = t; who = e.className?.baseVal ?? e.className; }
      }
      return { end: Math.round(end), who, odd: [...odd], work };
    });
    ends.push(r.end); works.push(r.work);
    if (r.end > 700) report(name, [`${r.end}ms ${r.who}`]);
    if (r.odd.length) report(name, [`動かしている値 ${r.odd}`]);
  });
  ends.sort((a, b) => a - b); works.sort((a, b) => a - b);
  flush(`押してから読めるまで ${size}（${n} 画面・まん中 ${ends[ends.length >> 1]}ms・一番遅い ${ends.at(-1)}ms・押した時の処理 まん中 ${works[works.length >> 1].toFixed(1)}ms・一番長い ${works.at(-1).toFixed(1)}ms）`);
}

/** 業種と業務を名前で開く。tab は画面の切り替え */
async function go(page, small, industry, job, tab) {
  await page.locator(small ? '.dxm-row' : '.dxm-rail button', { hasText: industry }).click();
  await page.waitForTimeout(1500);
  await page.locator(small ? '.dxm-row' : '.dxm-job', { hasText: job }).first().click();
  await page.waitForSelector('.res');
  if (tab) await page.locator('.dxm-tabs button', { hasText: tab }).click();
  await page.waitForTimeout(1300);
}
async function keys() {
  const log = [], ok = (what, good, more = '') => { if (!good) failed = true; log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : ` ${more}`}`); };
  const focus = (page) => page.evaluate(() => { const e = document.activeElement; return `${e.className} ${(e.textContent || e.ariaLabel || '').trim().slice(0, 16)}`; }), title = (page) => page.locator('.dxm-screen__head h2').textContent();
  const wait = (page, ms) => page.waitForTimeout(ms);
  await Promise.all([
    (async () => {
      const { page } = await open('1440x810', false);
      await go(page, false, '農林水産業', '作業計画');
      const start = await title(page);
      await page.focus('.res .main'); await page.keyboard.press('Enter');
      ok('Enter で押せて、焦点は「元に戻す」に残る', (await focus(page)).includes('元に戻す'), await focus(page));
      ok('押した時の輪が、左の球の台に出る', await page.evaluate(() => document.querySelector('.dxm-jobs__ring').getAnimations().length > 0));
      await wait(page, 900);
      ok('この後の業務に、白い輪が付く', await page.locator('.dxm-jobs__ring[data-next]').isVisible());
      await page.keyboard.press('Tab');
      ok('次の Tab はスマホのボタン', await page.evaluate(() => !!document.activeElement.closest('.phone')), await focus(page));
      ok('焦点の枠が見える', /rgb\(18, 48, 92\)/.test(await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow)));
      await page.keyboard.press('Enter'); await wait(page, 600);
      ok('返事が 1 文の下に出る', (await page.locator('.res .l2').textContent()).length > 2);
      ok('返事の後も、焦点が消えない', await page.evaluate(() => document.activeElement !== document.body), await focus(page));
      await page.keyboard.press('Tab');
      ok('次の Tab は「この後」', (await focus(page)).startsWith('next'), await focus(page));
      await page.keyboard.press('Enter'); await wait(page, 1300);
      const second = await title(page);
      ok('Enter で次の業務へ移り、届いた物を示す', second !== start && (await page.locator('.res .l2').textContent()).includes('が届いています'), second);
      ok('移った先で、焦点は主ボタン', (await focus(page)).startsWith('main'), await focus(page));
      await page.goBack(); await wait(page, 1300);
      ok('ブラウザの「戻る」で、前の結果に戻る', await title(page) === start && (await page.locator('.res .main').textContent()) === '元に戻す' && await page.locator('.phone').isVisible(), await title(page));
      await page.goForward(); await wait(page, 1300);
      ok('「進む」で、次の業務へ戻る', await title(page) === second, await title(page));
      await page.keyboard.press('Escape'); await wait(page, 1000); await page.keyboard.press('Escape'); await wait(page, 1300);
      await page.locator('.dxm-rail button', { hasText: '建設・工事業' }).click(); await wait(page, 1500);
      await page.locator('.dxm-job', { hasText: '営業・受注' }).click(); await wait(page, 1300);
      await page.goBack(); await wait(page, 2200);
      ok('別の業種の画面を開いていても、「戻る」で前の業種の結果に戻る', await title(page) === start && await page.locator('.dxm-name').textContent() === '農林水産業', await title(page));
      await page.close();
    })(),
    (async () => {
      const { page } = await open('1440x810', false), top = () => page.evaluate(() => document.querySelector('.paper').getBoundingClientRect().top);
      await go(page, false, '農林水産業', '受注・販売');
      await page.focus('.res .main'); await page.keyboard.press('Enter'); await wait(page, 700); await page.keyboard.press('Tab');
      ok('書類: 次の Tab は書類の中', await page.evaluate(() => !!document.activeElement.closest('.paper')), await focus(page));
      await page.keyboard.press('Escape'); await wait(page, 400);
      ok('Esc で書類だけをしまい、焦点は「書類を開く」', (await focus(page)).includes('書類を開く') && !(await page.locator('.paper').isVisible()) && await page.locator('.dxm').getAttribute('data-view') === 'screen', await focus(page));
      await page.keyboard.press('Enter'); await wait(page, 600);
      ok('もう一度開ける', await page.locator('.paper').isVisible());
      await page.locator('.paper .px').click(); await wait(page, 400);
      ok('× でもしまえる', !(await page.locator('.paper').isVisible()));
      for (let k = 0; k < 3; k++) { await page.locator('.res .open').click(); await wait(page, 120); await page.locator('.res .open').click(); await wait(page, 60); }
      await page.locator('.res .open').click(); await wait(page, 700);
      const y = await top();
      ok('途中で何度押しても、最後は読める所で止まる', y > 60 && y < 200, y);
      await page.locator('.res .open').click(); await wait(page, 300); await page.keyboard.press('Escape'); await wait(page, 900);
      ok('書類が無いときの Esc は、盤を閉じる', await page.locator('.dxm').getAttribute('data-view') === 'industry');
      await page.locator('.dxm-job', { hasText: '受注・販売' }).click(); await wait(page, 1300);
      await page.locator('.res .main').click(); await wait(page, 700); await page.evaluate(() => document.querySelector('.dxm-close').click()); await wait(page, 900);
      await page.keyboard.press('Escape'); await wait(page, 900);
      ok('書類を開いたまま盤を閉じても、次の Esc で全業種へ戻る', await page.locator('.dxm').getAttribute('data-view') === 'sky');
      await page.close();
    })(),
    (async () => {
      const { page } = await open('390x844', false);
      await go(page, true, '農林水産業', '作業計画');
      await page.locator('.res .main').click(); await wait(page, 900);
      const box = () => page.evaluate(() => document.querySelector('.msg')?.getBoundingClientRect().toJSON());
      const b = await box();
      ok('スマホ: 知らせが画面の上に出る', b.top >= 0 && b.top < 60 && b.right <= 390, JSON.stringify(b));
      ok('スマホ: 結果の文が知らせに隠れない', await page.evaluate(() => document.querySelector('.res .cur').getBoundingClientRect().top >= document.querySelector('.phone').getBoundingClientRect().bottom - 1 || document.querySelector('.res .cur').getBoundingClientRect().bottom <= 0));
      await page.locator('.phone .px').click(); await wait(page, 500);
      ok('スマホ: 知らせをしまえる', !(await box()));
      await page.locator('.res .main').click(); await wait(page, 400); await page.locator('.res .main').click(); await wait(page, 900);
      ok('スマホ: しまった後にもう一度押すと、また届く', (await box())?.top < 60);
      await page.locator('.res .next').click(); await wait(page, 500);
      ok('スマホ: 次の業務へ移ると、上から見せる', await page.evaluate(() => scrollY) < 5);
      await page.close();
    })(),
    (async () => {
      const { page } = await open('1440x810', false);
      await go(page, false, '農林水産業', '見回り・世話');
      await page.locator('.res .main').dblclick(); await wait(page, 300);
      ok('素早い 2 回押しは 1 回に数える', (await page.locator('.res .main').textContent()) === '元に戻す');
      await page.locator('.res .main').click(); await wait(page, 500);
      ok('もう一度押すと元に戻る', (await page.locator('.res .main').textContent()) !== '元に戻す');
      await page.close();
    })(),
    (async () => {
      const { page } = await open('1440x810', true);
      await go(page, false, '農林水産業', '作業計画');
      await page.locator('.res .main').click();
      const a = await page.evaluate(() => ({ moving: document.getAnimations().filter((x) => x.effect.target?.closest?.('.dxm') && x.playState === 'running' && !(x instanceof CSSTransition)).length, was: document.querySelector('.res').classList.contains('was-on'), top: !!document.querySelector('.msg') }));
      ok('動きを減らす設定: 動きは 0 で、前の値と知らせは出る', a.moving === 0 && a.was && a.top, JSON.stringify(a));
      await wait(page, 3000);
      ok('前の値は 2.6 秒で消える', !(await page.evaluate(() => document.querySelector('.res').classList.contains('was-on'))));
      await page.close();
    })(),
  ]);
  // コマ落ちは、ほかの画面を閉じてから 1 つずつ測る
  for (const [size, industry, job, tab] of [['1440x810', '農林水産業', '作業計画'], ['1440x810', '農林水産業', '受注・販売'], ['1440x810', '建設・工事業', '施工管理', '工程表'], ['1920x1080', '農林水産業', '作業計画'], ['390x844', '農林水産業', '作業計画']]) {
    const { page, small } = await open(size, false);
    await go(page, small, industry, job, tab);
    const r = await page.evaluate(() => new Promise((done) => {
      const at = [], t0 = performance.now();
      document.querySelector('.res .main').click();
      const work = performance.now() - t0, f = (t) => { at.push(t); if (t - t0 < 1500) requestAnimationFrame(f); else { const d = at.slice(1).map((x, i) => x - at[i]); done({ work, max: Math.max(...d), slow: d.filter((x) => x > 20).length, n: d.length }); } };
      requestAnimationFrame(f);
    }));
    ok(`${size} ${job}${tab ?? ''}: 押した時の処理 ${r.work.toFixed(1)}ms・一番長いコマ ${r.max.toFixed(1)}ms・20ms 超 ${r.slow}/${r.n}`, r.slow <= 3, '');
    await page.close();
  }
  console.log(`操作\n${log.join('\n')}`);
}

const RUN = { layout, contrast, pace };
for (const x of runs) {
  const [what, size] = x.split(':'), t0 = Date.now();
  if (what === 'keys') await keys(); else await RUN[what](size);
  console.log(`  （${Math.round((Date.now() - t0) / 1000)} 秒）`);
}
await browser.close();
process.exit(failed ? 1 : 0);
