// /dx-map の業種の段（業態・問い・お金の流れ・目的と測り方）を確かめる。使い方: node design-proposals/_tools/dxmap-industry.mjs <url> <出力フォルダ> [layout:1440x810 tips:1440x810 keys cross late pace …] [--only=<業種の名前の一部>]
//   layout:<大きさ>  24 業種 × 全部の業態・お金の流れ・目的と測り方で、文字の重なり・球との重なり・はみ出し・語の途中の改行・44px・明るさの比 4.5
//   tips:<大きさ>    24 業種 × 全部の業態 × 17 の業務に触れて、札が自分の名前・左の欄・画面の端にかからないか
//   keys             キーボードだけ・Esc の順・焦点の戻り・住所・連打。動きを減らす設定でも
//   cross            問いの光が走っている間の別の操作・お金の説明からの Esc・ブラウザの「戻る」で、画面が後から開いたり、焦点や住所がずれたりしないか
//   late             模型がそろう前に業種へ入っても、3D のままでいるか
//   pace             業態・お金の流れ・問い・測り方の間のコマ落ち
// 問題があれば終了コード 1
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { asked, browser, fail, flush, isBad, only, open, out, ratios, report, url } from './dxmap-tour.mjs';

const runs = asked.length ? asked : ['keys', 'cross', 'late', ...['1440x810', '1280x720', '1920x1080'].flatMap((s) => [`layout:${s}`, `tips:${s}`]), 'pace'], PAGES = 4;
mkdirSync(out, { recursive: true });
const wait = (page, ms) => page.waitForTimeout(ms), styles = '.dxm-types [role=radio]', money = '.dxm-ways [aria-pressed]', about = '.dxm-ways [aria-expanded]';
/** 見えなくても押す（場面の外の釦は使わない） */
const press = (page, q, n = 0) => page.locator(q).nth(n).evaluate((e) => e.click());

/** ページの中で動く。業種の段の文字・球・押す所を測る */
function scan() {
  const bad = [], W = innerWidth, H = innerHeight, g = document.createRange(), cuts = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], stage = document.querySelector('.dxm-stage'), paper = 'about' in stage.dataset;
  const seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.3) return false; } return true; };
  const block = (e) => { while (getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; return e; }; // 同じ行に続けて組んだ文節どうしは、触れていてよい
  const walk = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT), least = H >= 1080 ? 15.9 : 12;
  while (walk.nextNode()) {
    const n = walk.currentNode, e = n.parentElement, t = n.data.trim();
    if (!t || e.closest('.sr-only, .dxm-tip, [data-gone], .dxm-title, .dxm-scale button span') || !seen(e)) continue;
    g.selectNodeContents(n);
    const size = parseFloat(getComputedStyle(e).fontSize), lines = [...g.getClientRects()].filter((r) => r.width > 0.5).map((r) => { const m = (r.top + r.bottom) / 2; return { l: r.left, r: r.right, a: m - size * 0.46, b: m + size * 0.46 }; }), name = `「${t.slice(0, 16)}」`;
    if (size < least - 0.05) bad.push(`字が小さい ${size.toFixed(1)}${name}`);
    if (new Set(lines.map((r) => Math.round(r.a))).size > 1) {
      const starts = new Set([...cuts.segment(n.data)].map((x) => x.index));
      let y = null;
      for (let i = 0; i < n.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (!r.width) continue; if (y !== null && r.top > y + r.height * 0.5 && (!starts.has(i) || /[、。・）」ーゃゅょっをがはにのでと]/.test(n.data[i]))) bad.push(`改行が悪い「${n.data.slice(Math.max(0, i - 5), i)}/${n.data.slice(i, i + 5)}」`); y = r.top; }
    }
    const prev = texts.at(-1);
    if (/^[、。，・）」]/.test(t) && prev && lines[0].a > prev.b) bad.push(`行の頭の「${t[0]}」${name}`);
    const box = e.closest('.dxm-about');
    for (const r of lines) {
      if (box) { const b = box.getBoundingClientRect(); if (box.scrollHeight > box.clientHeight + 1 && (r.b > b.bottom || r.a < b.top)) continue; } // 送って読む所
      if (r.l < 0 || r.r > W || r.a < 0 || r.b > H) bad.push(`画面の外${name}`);
      texts.push({ t: name, e, p: block(e), ...r });
    }
  }
  const m = {};
  stage.dispatchEvent(new CustomEvent('dxmap:measure', { detail: m }));
  const labels = [...document.querySelectorAll('.dxm-job, .dxm-slot')];
  for (const x of texts) {
    if (x.e.closest('.dxm-head, .dxm-tools, .dxm-scale') || (paper && !x.e.closest('.dxm-job, .dxm-slot'))) continue;
    for (const b of m.balls) { const d = Math.hypot(Math.max(x.l - b.x, 0, b.x - x.r), Math.max(x.a - b.y, 0, b.y - x.b)); if (d < b.r - 3) bad.push(`球に重なる${x.t} ${(b.r - d).toFixed(0)}px`); }
  }
  for (let i = 0; i < texts.length; i++) for (let j = 0; j < i; j++) { const a = texts[i], b = texts[j], gap = a.p === b.p || a.e.contains(b.e) || b.e.contains(a.e) ? -1 : 2; if (a.e !== b.e && a.l < b.r + gap && a.r > b.l - gap && a.a < b.b - 0.5 && a.b > b.a + 0.5) bad.push(`重なり${a.t}×${b.t}`); }
  for (const e of document.querySelectorAll('.dxm-left button, .dxm-foot > button, .dxm-also, .dxm-about :is(button, a), .dxm-back')) if (seen(e)) { const r = e.getBoundingClientRect(); if (r.height < 43.5 || e.scrollWidth > e.clientWidth + 1) bad.push(`押す所 ${Math.round(r.height)}px「${e.textContent.slice(0, 10)}」`); }
  if (labels.every((e) => !seen(e))) bad.push('名前が 1 つも出ていない');
  return [...new Set(bad)];
}

/** 24 業種を手分けして回る。fn(page, 業種の名前, 番号) */
async function around(size, fn) {
  await Promise.all(Array.from({ length: PAGES }, async (_, k) => {
    const { page, errors } = await open(size, true);
    await page.addStyleTag({ content: 'html { scrollbar-width: none }' });
    await press(page, '.dxm-rail button', k); await page.waitForSelector('[data-view=industry]');
    for (let i = k; i < 24; i += PAGES) {
      const name = await page.locator('.dxm-scale button span').nth(i).textContent();
      if (only && !name.includes(only)) continue;
      await press(page, '.dxm-scale button', i);
      await page.waitForFunction((i) => document.querySelectorAll('.dxm-scale button')[i].getAttribute('aria-current') === 'true', i);
      await page.mouse.move(2, size.split('x')[1] / 2);
      await wait(page, 450);
      await fn(page, name, i);
    }
    report('エラー', errors);
    await page.close();
  }));
}
/** 業態を選んで回る。0 はすべての業務 */
async function each(page, fn) {
  const names = await page.locator(styles).allTextContents();
  for (const [k, name] of names.entries()) { if (k) { await press(page, styles, k); await wait(page, 200); } await fn(name, k); }
  await press(page, styles); await wait(page, 200);
}

async function layout(size) {
  const shots = join(out, size), low = {};
  mkdirSync(shots, { recursive: true });
  const look = async (page, id, state) => {
    report(`${id}・${state}`, await page.evaluate(scan));
    for (const [t, r] of await ratios(page, '.dxm', false)) { if (!t) continue; if (r < (low.r ?? 99)) Object.assign(low, { r, t: `${id}・${state} ${t}` }); if (r < 4.5) report(`${id}・${state}`, [`比 ${r.toFixed(2)}「${t}」`]); }
    await page.screenshot({ path: join(shots, `${id}-${state}.jpg`), type: 'jpeg', quality: 80 });
  };
  await around(size, async (page, id) => {
    await each(page, (name, k) => look(page, id, k ? `${k} ${name}` : '0'));
    await press(page, money); await wait(page, 300); await look(page, id, 'お金');
    await press(page, money); await wait(page, 200); await press(page, about); await wait(page, 500); await look(page, id, '測り方');
    await page.keyboard.press('Escape'); await wait(page, 200);
  });
  flush(`${size} 置き方（比の最小 ${low.r?.toFixed(2)}: ${low.t}）`);
}

async function tips(size) {
  let hid = 0, seen = 0;
  await around(size, async (page, id) => each(page, async (name) => {
    const { bad, under } = await page.evaluate(async () => {
      const bad = [], jobs = [...document.querySelectorAll('.dxm-job')], sees = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), box = (e) => e.getBoundingClientRect();
      const others = [...document.querySelectorAll('.dxm-ask__text .wb, .dxm-ask__go, .dxm-types :is(h2, button), .dxm-ways button, .dxm-foot :is(li, button, span), .dxm-also > *, .dxm-name, .dxm-back')].filter(sees);
      let under = 0;
      for (const el of jobs) {
        const fire = (type) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, relatedTarget: document.body })), job = el.querySelector('.dxm-word').textContent;
        fire('pointerover');
        await new Promise((r) => setTimeout(r, 170));
        const tip = el.querySelector('.dxm-tip'), t = box(tip), cut = (b) => Math.min(t.right, b.right) - Math.max(t.left, b.left) > 1 && Math.min(t.bottom, b.bottom) - Math.max(t.top, b.top) > 1;
        if (+getComputedStyle(tip).opacity < 0.99) bad.push(`札が出ない「${job}」`);
        for (const own of el.querySelectorAll(':scope > :is(i, .dxm-word, .dxm-pain)')) if (cut(box(own))) bad.push(`自分の名前にかかる「${job}」`);
        if (t.left < 8 || t.top < 8 || t.right > innerWidth - 8 || t.bottom > innerHeight - 8) bad.push(`画面の端に近い「${job}」`);
        for (const e of others) if (cut(box(e))) bad.push(`左の欄か下の文にかかる「${job}」×「${e.textContent.slice(0, 10)}」`);
        under += jobs.filter((o) => 'under' in o.dataset).length;
        for (const o of jobs) if (o !== el && !('under' in o.dataset) && [...o.querySelectorAll(':scope > :is(i, .dxm-word, .dxm-pain)')].some((x) => cut(box(x)))) bad.push(`ほかの名前にかかる「${job}」×「${o.querySelector('.dxm-word').textContent}」`);
        fire('pointerout');
      }
      return { bad, under };
    });
    seen += 17; hid += under;
    report(`${id}・${name}`, bad);
  }));
  flush(`${size} 触れた札 ${seen} 枚（札の下で消した名前 ${hid}）`);
}

async function keys() {
  for (const calm of [false, true]) {
    const w = calm ? '（動きを減らす）' : '', ms = (n) => (calm ? 260 : n), log = [], ok = (what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${w}${good ? '' : `｜${more}`}`); };
    const { page, errors } = await open('1440x810', calm);
    const key = async (k, n = 60) => { await page.keyboard.press(k); await wait(page, n); }, on = () => page.evaluate(() => { const e = document.activeElement; return `${(e.getAttribute('aria-label') ?? e.textContent).trim().slice(0, 22)}${getComputedStyle(e).boxShadow === 'none' && getComputedStyle(e, '::after').boxShadow === 'none' ? '［枠なし］' : ''}`; });
    const look = () => page.evaluate(() => { const s = document.querySelector('main'); return { at: s.dataset.view, money: 'money' in s.dataset, about: 'about' in s.dataset, no: [...document.querySelectorAll('.dxm-types [role=radio]')].findIndex((e) => e.ariaChecked === 'true'), title: document.querySelector('.dxm-panel h2')?.textContent, hash: location.hash, names: [...document.querySelectorAll('.dxm-job .dxm-word > :not([data-gone])')].map((e) => e.textContent) }; });
    const goto = async (hash) => { await page.goto('about:blank'); await page.goto(url + hash); await page.waitForSelector('[data-ready]'); await page.waitForSelector('[data-view=industry]'); await wait(page, ms(3600)); };
    await goto('#logistics/2');
    let s = await look();
    ok('住所から、業種と業態に直に着く', s.no === 2 && s.names[0] === '便・予約', JSON.stringify(s));
    ok('直に着いたときは、枠を出さない', await page.evaluate(() => document.activeElement === document.body), await on());
    await goto('#logistics');
    await page.locator('.dxm-back').focus(); const order = [await on()];
    for (let i = 0; i < 30; i++) { await key('Tab', 25); order.push(await on()); }
    ok('Tab の順: 戻る → 問い → 業態 → お金 → 測り方 → 17 の業務 → ほかの業種', ['全業種', '運行や', 'すべての業務', 'お金の流れ', '目的と測り方', '1受注', 'セキュリティ', '01'].every((t, i, all) => { const at = order.findIndex((o) => o.startsWith(t)); return at >= 0 && (!i || at > order.findIndex((o) => o.startsWith(all[i - 1]))); }), order.join(' > '));
    ok('どの焦点にも枠が出る', !order.some((o) => o.includes('枠なし')), order.filter((o) => o.includes('枠なし')).join());
    await page.locator(`${styles}[aria-checked=true]`).focus(); await key('ArrowDown'); await key('ArrowDown', ms(2800)); s = await look();
    const pains = await page.evaluate(() => [...document.querySelectorAll('.dxm-pain')].map((e) => [e.parentElement.querySelector('.dxm-word').hasAttribute('data-mine'), getComputedStyle(e).visibility]));
    ok('名前が替わった業務だけ、困りごとが引っ込む', pains.some(([mine]) => mine) && pains.some(([mine]) => !mine) && pains.every(([mine, v]) => v === (mine ? 'hidden' : 'visible')), JSON.stringify(pains));
    ok('矢印で業態を選ぶと、名前が替わり、住所に残る', s.no === 2 && s.names[1] === '乗務割当' && s.hash === '#logistics/2', JSON.stringify(s));
    await page.locator('.dxm-ask').focus(); await key('Enter', ms(2800)); s = await look();
    ok('問いから、答えの画面が開く', s.at === 'screen' && s.title === '荷役と請求の照合', JSON.stringify(s));
    await key('Escape', ms(2200)); s = await look();
    ok('Esc で戻ると、業態も名前も残り、焦点は開いた業務に返る', s.at === 'industry' && s.no === 2 && s.names[1] === '乗務割当' && (await on()).startsWith('4倉庫'), `${JSON.stringify(s)} ${await on()}`);
    if (!calm) {
      await page.locator('.dxm-ask').focus(); await key('Enter', 150); await key('Escape', 1500); s = await look();
      ok('光が走っている間の Esc で、問いをやめる', s.at === 'industry', JSON.stringify(s));
    }
    await page.locator(money).focus(); await key('Enter', ms(4200)); ok('お金の流れに並び替わる', (await look()).money);
    await page.locator(about).focus(); const five = []; for (let i = 0; i < 5; i++) { await key('Tab', 25); five.push(await on()); }
    ok('お金の間は、5 つの説明を左から回る', five.map((t) => t.slice(0, 2)).join() === '収入,請求,経営,支払,費用', five.join(' > '));
    await key('Enter', ms(2400)); s = await look(); ok('説明から画面が開く', s.at === 'screen', JSON.stringify(s));
    await key('Escape', ms(2400)); s = await look(); ok('Esc でお金の流れに戻り、焦点は説明に返る', s.at === 'industry' && s.money && (await on()).startsWith('費用'), `${JSON.stringify(s)} ${await on()}`);
    await page.locator(about).focus(); await key('Enter', ms(800)); ok('測り方を開くと、焦点が移る', (await look()).about && await page.evaluate(() => !!document.activeElement.closest('.dxm-about')), await on());
    await key('Escape', ms(800)); s = await look(); ok('Esc で測り方だけが閉じ、焦点が釦に返る', !s.about && s.money && (await on()).startsWith('目的と測り方'), `${JSON.stringify(s)} ${await on()}`);
    await key('Escape', ms(2400)); s = await look(); ok('Esc でお金だけが戻る', !s.money && s.at === 'industry');
    await key('Escape', ms(1800)); s = await look(); ok('Esc で全業種に戻り、住所の印が外れる', s.at === 'sky' && !s.hash, JSON.stringify(s));
    await press(page, '.dxm-rail button', 5); await wait(page, ms(4200)); s = await look(); ok('入り直しても、業態が残る', s.no === 2 && s.names[1] === '乗務割当', JSON.stringify(s));
    const ball = (i) => page.evaluate((i) => { const m = {}; document.querySelector('main').dispatchEvent(new CustomEvent('dxmap:measure', { detail: m })); return m.balls[i]; }, i);
    let b = await ball(2); await page.mouse.move(b.x, b.y); await wait(page, 400);
    ok('球に触れると、札が出る', await page.evaluate(() => 'hot' in document.querySelectorAll('.dxm-job')[2].dataset));
    await page.mouse.down(); await page.mouse.up(); await wait(page, ms(2400)); s = await look(); ok('球を押すと、その業務の画面が開く', s.at === 'screen' && s.title === '出庫前の点呼', JSON.stringify(s));
    await key('Escape', ms(2200));
    await page.locator(styles).nth(2).click(); await wait(page, ms(1400)); s = await look(); ok('同じ業態をもう一度押すと外れ、名前も戻る', s.no === 0 && s.names[1] === '配車' && s.hash === '#logistics', JSON.stringify(s));
    const seats = await Promise.all([0, 5, 8].map(ball));
    for (let i = 0; i < 9; i++) { await press(page, styles, (i % 4) + 1); if (i % 2) await press(page, money); await wait(page, 130); }
    await wait(page, ms(4000)); s = await look(); ok('連打の後も、名前は選んだ業態の言葉', s.names.length === 17 && s.no >= 0, JSON.stringify(s));
    if (!s.money) await press(page, money);
    await wait(page, 500); await press(page, '.dxm-scale button', 7); await wait(page, ms(4200)); s = await look(); const now = await Promise.all([0, 5, 8].map(ball));
    ok('お金の途中で業種を替えても、元の並びで始まる', !s.money && s.hash === '#retail' && now.every((q, k) => Math.hypot(q.x - seats[k].x, q.y - seats[k].y) < 3), JSON.stringify([s, now, seats]));
    ok('エラーが出ない', !errors.length, errors.join());
    if (!calm) await page.screenshot({ path: join(out, 'keys-end.jpg'), type: 'jpeg', quality: 80 });
    console.log(`業種の段の操作${w}\n${log.join('\n')}`);
    await page.close();
  }
}

async function cross() {
  const log = [], ok = (what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : `｜${more}`}`); };
  const look = (page) => page.evaluate(() => { const s = document.querySelector('main'), e = document.activeElement; return { at: s.dataset.view, hash: location.hash, no: [...document.querySelectorAll('.dxm-types [role=radio]')].findIndex((e) => e.ariaChecked === 'true'), first: document.querySelector('.dxm-job .dxm-word').textContent, on: e === document.body ? '無し' : e.textContent.trim().slice(0, 12), seen: e !== document.body && getComputedStyle(e).visibility !== 'hidden', opened: window.opened }; });
  /** 業種の段に着いたページ。画面が一度でも開いたら opened に残す */
  const enter = async (hash, before) => {
    const { page, errors } = await open('1440x810', false);
    await before?.(page); await page.goto('about:blank'); await page.goto(url + hash); await page.waitForSelector('[data-ready]'); await page.waitForSelector('.dxm-stage[data-view=industry]'); await wait(page, 2600);
    await page.evaluate(() => { window.opened = false; new MutationObserver(() => { if (document.querySelector('main').dataset.view === 'screen') window.opened = true; }).observe(document.querySelector('main'), { attributes: true }); });
    return { page, errors };
  };
  const ask = async (page) => { await page.locator('.dxm-ask').focus(); await page.keyboard.press('Enter'); await wait(page, 70); };
  const runs = [
    async () => {
      const { page, errors } = await enter('#logistics/2');
      await page.locator(money).focus(); await page.keyboard.press('Enter'); await wait(page, 3000); await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
      const was = await look(page); await page.keyboard.press('Escape'); await wait(page, 1500); const s = await look(page);
      ok('お金の説明から Esc で戻ると、焦点は「お金の流れを見る」に返る', was.on.startsWith('収入') && s.seen && s.on.startsWith('お金の流れ'), JSON.stringify([was, s])); return errors;
    },
    async () => {
      const { page, errors } = await enter('#logistics');
      await ask(page); await page.setViewportSize({ width: 1500, height: 860 }); await wait(page, 2600); const s = await look(page);
      ok('光の途中で窓の大きさを変えると、画面は開かない', s.at === 'industry' && !s.opened, JSON.stringify(s));
      await ask(page); await wait(page, 2600); ok('その後にもう一度押せば、開く', (await look(page)).at === 'screen'); return errors;
    },
    async () => {
      const { page, errors } = await enter('#logistics', (page) => page.route(/assets\/retail-/, async (route) => { await wait(page, 1800); await route.continue(); }));
      await ask(page); await press(page, '.dxm-scale button', 7); await wait(page, 5200); const s = await look(page);
      ok('光の途中で、読むのに時間のかかる業種を選んでも、前の業種の画面は開かない', s.at === 'industry' && s.hash === '#retail' && !s.opened, JSON.stringify(s)); return errors;
    },
    async () => {
      const { page, errors } = await enter('#logistics');
      await press(page, '.dxm-job'); await page.waitForSelector('[data-open] .res .main'); await wait(page, 1500);
      await press(page, '.res .main'); await wait(page, 900); await press(page, '.res .next'); await wait(page, 1500);
      const moved = await page.evaluate(() => !!history.state?.dxm?.from);
      await page.keyboard.press('Escape'); await wait(page, 1500); await press(page, styles, 2); await wait(page, 1200); const mid = await look(page);
      await page.goForward(); await wait(page, 1500); const back = await look(page); await press(page, '.dxm-close'); await wait(page, 1500); const s = await look(page);
      // 住所の /2 は、選んだ業態の番号。無ければ、選んでいない（no は -1）
      const agree = (x) => x.hash === `#logistics${s.no < 0 ? '' : `/${s.no}`}`;
      ok('業態を選んでからブラウザの「進む」で前の画面へ移っても、住所と業態が合う', moved && mid.hash === '#logistics/2' && back.at === 'screen' && agree(back) && s.at === 'industry' && agree(s), JSON.stringify([moved, mid, back, s])); return errors;
    },
  ];
  const errors = (await Promise.all(runs.map((run) => run()))).flat();
  ok('エラーが出ない', !errors.length, errors.join());
  console.log(`割り込みと戻り\n${log.join('\n')}`);
}

async function pace() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  // 描画の場が失われると一覧の版に替わり、押す所が無くなる。測り直すべき回だと分かるように知らせる
  await page.addInitScript(() => addEventListener('webglcontextlost', () => console.warn('描画の場が失われた'), true));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(`  ${m.type()} ${m.text().slice(0, 160)}`); });
  await page.goto(`${url}#logistics`); await page.waitForSelector('[data-ready]'); await page.waitForSelector('[data-view=industry]'); await wait(page, 5000);
  const run = async (what, ms, act) => {
    const gaps = page.evaluate((ms) => new Promise((done) => { const all = []; let last = performance.now(); const end = last + ms, f = (t) => { all.push(t - last); last = t; if (t < end) requestAnimationFrame(f); else done(all.slice(2)); }; requestAnimationFrame(f); }), ms);
    await act();
    const g = await gaps, slow = g.filter((x) => x > 25), good = Math.max(...g) < 60 && slow.length <= g.length * 0.03;
    if (!good) fail();
    console.log(`  ${good ? 'OK' : '✗'} ${what}: ${(1000 / (g.reduce((a, b) => a + b, 0) / g.length)).toFixed(1)}fps 最大 ${Math.max(...g).toFixed(0)}ms 25ms 超 ${slow.length}/${g.length}`);
  };
  console.log('コマの間隔');
  await run('何もしていない', 2500, async () => {});
  for (const [i, k] of [1, 3, 2].entries()) await run(`業態 ${i + 1} 回目`, 3000, () => press(page, styles, k));
  await run('お金の流れへ', 4500, () => press(page, money)); await run('業務の並びへ', 2500, () => press(page, money));
  await run('測り方を開く', 1000, () => press(page, about)); await run('測り方を閉じる', 1000, () => page.keyboard.press('Escape'));
  await run('問いから画面へ', 3500, () => press(page, '.dxm-ask')); await run('画面から戻る', 2000, () => page.keyboard.press('Escape'));
  await run('業種を替える', 4000, () => press(page, '.dxm-scale button', 7));
  await page.close();
}

/** 模型がそろう前に業種を選んでも、後から届いた模型のせいで一覧の版に切り替わらない（見切りの 15 秒より長く待つ） */
async function late() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  let came = 0;
  await page.route('**/life.lite*', async (route) => { await wait(page, 7000); came = Date.now(); await route.continue(); });
  await page.goto(url);
  await page.locator('.dxm-rail button').nth(5).evaluate((e) => e.click());
  await page.waitForSelector('[data-ready][data-view=industry], [data-view=industry] [data-ready], [data-ready] [data-view=industry]');
  const early = !came;
  await wait(page, 24000);
  const good = early && came && await page.locator('.dxm-stage[data-ready][data-view=industry]').count() === 1 && !await page.locator('.dxm-list').count();
  if (!good) fail();
  console.log(`  ${good ? 'OK' : '✗'} 模型が遅れて届いても、3D のまま（そろう前に始まった: ${early}）`);
  await page.close();
}

const RUNS = { layout, tips, keys, cross, late, pace };
for (const r of runs) { const [name, size] = r.split(':'), at = Date.now(); await RUNS[name](size); console.log(`  … ${r} ${Math.round((Date.now() - at) / 1000)} 秒`); }
await browser.close();
process.exit(isBad() ? 1 : 0);
