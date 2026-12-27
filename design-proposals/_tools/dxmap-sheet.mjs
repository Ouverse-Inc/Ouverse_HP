// A4 の 1 枚（/dx-map?sheet&go=…）を、たくさんの組で測る。1 枚に収まるか・はみ出し・重なり・語の途中の改行・一番小さい字・書く線の間。
// 使い方: node design-proposals/_tools/dxmap-sheet.mjs <ページの URL> [one two few mix many shared small phone pdf]（既定は全部）
// phone: スマホの幅から印刷したとき、1 枚に収まり、欄がはみ出さず、書く線が 2 本以上あり、印刷の後は 1 列に戻るか。1280px から印刷したときと詰め方が同じ組の数も出す（紙は画面より 0.2mm 低いので、境目の組は 1 段違う）
// 先に npm run build && npx vite preview で、ビルドしたものを出しておく
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COMMON_KEYS } from '../../src/pages/dxmap/find/keys.ts';
import { INDUSTRIES } from '../../src/pages/dxmap/data.ts';
import { makeIndex } from '../../scripts/dxmap-index.mjs';
import { browser } from './dxmap-tour.mjs';

const [url, ...picked] = process.argv.slice(2), modes = picked.length ? picked : ['one', 'two', 'few', 'mix', 'many', 'shared', 'small', 'phone', 'pdf'];
const all = makeIndex().screens.map(([i, key]) => `${INDUSTRIES[i]?.id ?? 'common'}.${key}`), chunk = (n) => Array.from({ length: Math.ceil(all.length / n) }, (_, i) => all.slice(i * n, i * n + n));
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = (n) => all.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
const owners = [...new Set(all.map((x) => x.split('.')[0]))];
const SETS = {
  one: all.map((x) => [x]), two: chunk(2), few: chunk(3),
  mix: Array.from({ length: 60 }, (_, i) => pick((i % 2) + 2)), // 業種の混ざる 2 つ・3 つ。問いが 2〜3 並び、一番詰まる
  many: [...Array.from({ length: 15 }, (_, i) => pick((i % 5) + 4)), ...owners.map((o) => all.filter((x) => x.startsWith(`${o}.`)).slice(0, 6))],
  // 業種の中から選んだ、どの業種でも同じ画面。1 つだけ・共通の番地と 2 つ・別の業種の画面と 2 つ
  shared: INDUSTRIES.flatMap(({ id }, i) => { const keys = Object.values(COMMON_KEYS).filter((k) => !all.includes(`${id}.${k}`)), at = (n) => `${id}.${keys[(i + n) % keys.length]}`; return [[at(0)], [at(1), `common.${keys[(i + 2) % keys.length]}`], [at(3), all[(i * 13) % all.length]]]; }),
};

/** 図に出るはずの、データの中の日本語の文（もうけの行の添え書き note は、紙には載せない） */
const cases = Object.fromEntries(owners.map((o) => [o, JSON.parse(readFileSync(new URL(`../../src/pages/dxmap/cases/${o}.json`, import.meta.url), 'utf8')).screens]));
function wordsOf(address) {
  const [owner, key] = address.split('.'), it = cases[owner].find((s) => (owner === 'common' ? COMMON_KEYS[s.job] : s.kind) === key), out = [];
  const walk = (v, k) => { if (typeof v === 'string') { if (/[ぁ-んァ-ヶ一-龠]/.test(v) && !['unit', 'was', 'source', 'review', 'note'].includes(k)) out.push(v.replace(/\s/g, '')); } else if (v && typeof v === 'object') for (const [n, x] of Object.entries(v)) walk(x, Array.isArray(v) ? k : n); };
  if (it) walk(it.mock);
  return out;
}

/** ページの中で測る */
function measure(words) {
  const out = {}, add = (k, v) => (out[k] ??= new Set()).add(v), a = document.querySelector('.a4'), A = a.getBoundingClientRect(), cs = getComputedStyle(a), right = A.right - parseFloat(cs.paddingRight), foot = A.bottom - parseFloat(cs.paddingBottom);
  const seg = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], walk = document.createTreeWalker(a, 4), g = document.createRange();
  let n, min = 99;
  while ((n = walk.nextNode())) {
    const t = n.data.trim(), e = n.parentElement;
    if (!t) continue;
    g.selectNodeContents(n);
    const rects = [...g.getClientRects()].filter((r) => r.width > 0.5), svg = e.closest('svg'), scale = svg?.viewBox.baseVal?.width ? svg.getBoundingClientRect().width / svg.viewBox.baseVal.width : 1;
    min = Math.min(min, parseFloat(getComputedStyle(e).fontSize) * scale * 0.75);
    for (const r of rects) {
      if (r.right > right + 1.5) add('右', t.slice(0, 12));
      if (r.bottom > foot + 1.5) add('下', t.slice(0, 12));
      texts.push([r, e, t.slice(0, 10)]);
      const cell = e.closest('.a4__big, .a4__two > div, td');
      if (cell && r.right > cell.getBoundingClientRect().right + 1.5) add('枠の外', t.slice(0, 12));
    }
    if (rects.length > 1 && !svg) {
      const cut = new Set([...seg.segment(n.data)].map((x) => x.index));
      let top = null;
      for (let k = 0; k < n.data.length; k++) {
        g.setStart(n, k); g.setEnd(n, k + 1);
        const r = g.getClientRects()[0];
        if (!r?.width) continue;
        if (top !== null && r.top > top + 4 && !cut.has(k)) add('途中', `${n.data.slice(Math.max(0, k - 5), k)}/${n.data.slice(k, k + 4)}`);
        top = r.top;
      }
    }
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const [x, ex, lx] = texts[i], [y, ey, ly] = texts[j];
    if (ex === ey || ex.contains(ey) || ey.contains(ex)) continue;
    if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > Math.min(x.height, y.height) * 0.34) add('重なり', `${lx}×${ly}`);
  }
  [...a.children].forEach((c, i, list) => {
    const next = list[i + 1];
    if (next && c.getBoundingClientRect().bottom > next.getBoundingClientRect().top + 1) add('段の重なり', c.className || c.tagName);
    if (c.scrollHeight > c.clientHeight + 3) add('中身が長い', `${c.className || c.tagName} ${c.scrollHeight - c.clientHeight}`);
  });
  // 図に、データの文が全部出ているか（途中で切れていないか）
  const told = [...a.querySelectorAll('.dxfig')].map((e) => e.textContent).join('').replace(/\s|\u2060|–/g, '');
  for (const s of words) if (!told.includes(s)) add('図に無い文', s);
  // 書き込む線は、問いの行数が違っても横にそろう
  if (new Set([...document.querySelectorAll('.a4__lines')].map((e) => Math.round(e.getBoundingClientRect().top))).size > 1) add('線がそろわない', 1);
  const box = document.querySelector('.a4__lines'), lines = box.children.length, gap = box.firstElementChild.getBoundingClientRect().height / (96 / 25.4);
  if (gap < 6.995) add('書く線がせまい', gap.toFixed(3));
  if (lines < 2) add('書く線が少ない', lines);
  return { bad: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...v].slice(0, 5)])), min: +min.toFixed(1), step: `${a.style.getPropertyValue('--z').trim()}${a.dataset.tight ? `/${a.dataset.tight}` : ''}` };
}

const errors = [];
let failed = 0;
for (const mode of modes.filter((m) => SETS[m])) {
  const sets = SETS[mode], least = {}, steps = {}, queue = [...sets];
  let bad = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1200 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ media: 'print' });
    for (let set; (set = queue.shift());) {
      await page.goto(`${url}?sheet&go=${set.join(',')}`);
      await page.waitForSelector('.a4[data-done]');
      const r = await page.evaluate(measure, mode === 'one' ? wordsOf(set[0]) : []);
      // 同じ画面だけのときは、業種の問いを出さない（出すのは、書き込む共通の 3 つ）
      if (mode === 'shared' && !set.some((x) => all.includes(x) && !x.startsWith('common.')) && (await page.locator('.a4__own[data-asks]').count())) r.bad.業種の問い = set;
      least[r.min] = (least[r.min] ?? 0) + 1;
      steps[r.step] = (steps[r.step] ?? 0) + 1;
      if (Object.keys(r.bad).length) { bad++; console.log(' ', set.length, set.slice(0, 3).join(','), JSON.stringify(r.bad)); }
    }
    await page.close();
  }));
  failed += bad;
  console.log(`${mode}: ${sets.length} 組・だめ ${bad}・一番小さい字(pt) ${JSON.stringify(least)}・詰めた段 ${JSON.stringify(steps)}`);
}
if (modes.includes('small')) {
  const sets = [...chunk(3), ...[2, 4, 6, 8].map((n) => pick(n)), ...all.map((x) => [x])];
  await Promise.all(Array.from({ length: 4 }, async (_, k) => {
    const page = await browser.newPage({ viewport: { width: k % 2 ? 360 : 390, height: 844 }, isMobile: true, hasTouch: true });
    for (const set of sets.filter((_, i) => i % 4 === k)) {
      await page.goto(`${url}?sheet&go=${set.join(',')}`); await page.waitForSelector('.a4[data-done]'); await page.waitForTimeout(60);
    const bad = await page.evaluate(() => {
      const out = [], g = document.createRange(), walk = document.createTreeWalker(document.querySelector('.a4'), 4);
      if (document.documentElement.scrollWidth > innerWidth) out.push(`横に ${document.documentElement.scrollWidth - innerWidth}px はみ出す`);
      while (walk.nextNode()) { const e = walk.currentNode.parentElement, t = walk.currentNode.data.trim(); if (!t || e.closest('.dxfig, svg') || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue; g.selectNodeContents(walk.currentNode); const px = parseFloat(getComputedStyle(e).fontSize), r = g.getBoundingClientRect(); if (px < 13.9) out.push(`小さい字 ${px.toFixed(1)}px「${t.slice(0, 10)}」`); if (r.right > innerWidth - 8) out.push(`右「${t.slice(0, 10)}」`);
        // 改行は語の切れ目だけ。漢字の続き（6 字まで）と「…業」の中、読点・助詞の前では折らない。欄の見出しは <wbr> の所だけ
        const s = walk.currentNode.data, starts = new Set([...new Intl.Segmenter('ja', { granularity: 'word' }).segment(s)].map((x) => x.index)); let y = null;
        const HAN = /[一-龠々]/, joined = (i) => { let a = i, b = i; while (a && HAN.test(s[a - 1])) a--; while (b < s.length && HAN.test(s[b])) b++; return (a < i && b > i && b - a < 7) || (s[i] === '業' && /[ァ-ヶーA-Za-z]/.test(s[i - 1])); };
        for (let i = 0; i < s.length; i++) { g.setStart(walk.currentNode, i); g.setEnd(walk.currentNode, i + 1); const c = g.getClientRects()[0]; if (!c?.width) continue; if (y !== null && c.top > y + 4 && (!starts.has(i) || joined(i) || /[、。・）」ーゃゅょっをがはにのでと]/.test(s[i]) || e.closest('th'))) out.push(`改行「${s.slice(Math.max(0, i - 6), i)}/${s.slice(i, i + 4)}」`); y = c.top; } }
      // 枠より広い図は、横に動かせて、その案内が付いていること
      for (const f of document.querySelectorAll('.dxfig')) if (f.getClientRects().length && f.scrollWidth > f.clientWidth + 1 && (!f.hasAttribute('data-pan') || getComputedStyle(f).overflowX !== 'auto')) out.push(`図が見切れる: ${f.dataset.kind}`);
      return [...new Set(out)].slice(0, 6);
    });
    if (bad.length) { failed++; console.log(' ', set.length, bad.join(' / ')); }
    }
    await page.close();
  }));
  // 広い幅で開いてから狭めたとき・戻したときも、図の見せ方が替わる
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }); let pans = 0;
  for (const set of all.map((x) => [x])) {
    await page.setViewportSize({ width: 1280, height: 900 }); await page.goto(`${url}?sheet&go=${set.join(',')}`); await page.waitForSelector('.a4[data-done]');
    const look = () => page.evaluate(() => [...document.querySelectorAll('.dxfig')].map((f) => `${f.hasAttribute('data-pan')} ${f.hasAttribute('data-lean')} ${f.style.fontSize}`).join()), wide = await look();
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(60);
    const cut = await page.evaluate(() => { const f = [...document.querySelectorAll('.dxfig')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1); return [f.length, f.filter((e) => !e.hasAttribute('data-pan')).length]; }); pans += cut[0];
    await page.setViewportSize({ width: 1280, height: 900 }); await page.waitForTimeout(60); const again = await look();
    if (cut[1] || again !== wide) { failed++; console.log(`  狭めた後 ${set}: 案内の無い図 ${cut[1]}・戻した後 ${again === wide ? '同じ' : `${wide} → ${again}`}`); }
  }
  await page.close();
  console.log(`スマホの幅: ${sets.length} 組・開いた後に狭めた ${all.length} 組（横に動かす図 ${pans}）`);
}
if (modes.includes('phone')) {
  const sets = [...chunk(3), ...[1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 5, 6, 8].map((n) => pick(n))];
  let bad = 0, same = 0;
  await Promise.all(Array.from({ length: 4 }, async (_, k) => {
    const pages = await Promise.all([1280, k % 2 ? 360 : 390].map((width) => browser.newPage({ viewport: { width, height: 844 } })));
    for (const set of sets.filter((_, i) => i % 4 === k)) {
      const [wide, phone] = await Promise.all(pages.map(async (page) => {
        await page.goto(`${url}?sheet&go=${set.join(',')}`); await page.waitForSelector('.a4[data-done]');
        await page.evaluate(() => {
          window.look = () => { const a = document.querySelector('.a4'), own = a.querySelector('.a4__own'); return { fit: `${a.style.cssText} ${a.dataset.tight ?? ''} ${a.dataset.done ?? '組んでいない'}`, lines: Math.min(...[...a.querySelectorAll('.a4__lines')].map((e) => e.children.length)), over: Math.max(0, a.scrollHeight - a.clientHeight - 1, own.scrollHeight - own.clientHeight - 2)}; };
          // 印刷の絵が作られる直前の姿。ページの側の組み直しの後に見る
          matchMedia('print').addEventListener('change', (e) => { if (e.matches) window.printed = window.look(); });
        });
        const before = await page.evaluate(() => window.look()), file = await page.pdf({ preferCSSPageSize: true }), count = (file.toString('latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
        await page.waitForTimeout(60);
        return { ...await page.evaluate(() => window.printed ?? { fit: '見られない' }), count, back: (await page.evaluate(() => window.look())).fit === before.fit };
      }));
      const out = [phone.count !== 1 && `${phone.count} ページ`, phone.over && `はみ出し ${phone.over}px`, !(phone.lines >= 2) && `書く線 ${phone.lines}`, !phone.back && '印刷の後、元に戻らない'].filter(Boolean);
      if (phone.fit === wide.fit) same++;
      if (out.length) { bad++; console.log(' ', set.length, set.join(), out.join(' / ')); }
    }
    await Promise.all(pages.map((p) => p.close()));
  }));
  failed += bad;
  console.log(`スマホの幅から印刷: ${sets.length} 組・だめ ${bad}・1280px と同じ詰め方 ${same}`);
}
if (modes.includes('pdf')) {
  const dir = mkdtempSync(join(tmpdir(), 'dxmap-sheet-'));
  for (const n of [1, 2, 3, 4, 6, 8]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } }), file = join(dir, `${n}.pdf`);
    await page.goto(`${url}?sheet&go=${pick(n).join(',')}`);
    await page.waitForSelector('.a4[data-done]');
    await page.pdf({ path: file, preferCSSPageSize: true, printBackground: false });
    const pages = (readFileSync(file, 'latin1').match(/\/Type\s*\/Page[^s]/g) ?? []).length;
    if (pages !== 1) failed++;
    console.log(`pdf: ${n} つ → ${pages} ページ ${file}`);
    await page.close();
  }
}
if (errors.length) console.log('エラー', [...new Set(errors)]);
await browser.close();
process.exit(failed || errors.length ? 1 : 0);
