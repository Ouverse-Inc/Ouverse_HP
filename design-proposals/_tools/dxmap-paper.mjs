// /dx-map の「いまの紙が画面に変わる」を確かめる。使い方: node design-proposals/_tools/dxmap-paper.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 keys pace …] [--only=業種名の一部]
//   layout:<大きさ>    全部の画面を紙にして、字のはみ出し・重なり・小さすぎる字・金具との重なり・画面に無い字を測る。写しも残す
//   contrast:<大きさ>  紙の字と地の明るさの比を、画素で測る（4.5 未満を出す）
//   keys               つまみ（つかむ・押す・矢印・Home・End・Enter・指）、「今｜これから」、飛んでくる動き、途中で触ったとき、履歴、動きを減らす設定、読む物
//   pace               飛んでくる間と、つまみを動かす間のコマ落ち
// 問題があれば終了コード 1。幅 900px 以下はスマホの版で開く
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { asked, browser, fail, flush, isBad, open, out, ratios, report, show, tour } from './dxmap-tour.mjs';

const runs = asked.length ? asked : ['layout:1440x810', 'layout:1280x720', 'layout:1920x1080', 'layout:390x844', 'contrast:1440x810', 'keys', 'pace'];
mkdirSync(out, { recursive: true });

/** ページの中で動く */
function measure() {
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

async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const n = await tour(size, true, async (page, name, file) => {
    report(name, await page.evaluate(measure));
    await page.screenshot({ path: join(shots, `${file}.jpg`), type: 'jpeg', quality: 82 });
  }, 'paper');
  flush(`紙の置き方 ${size}（${n} 画面）`);
}
async function contrast(size) {
  let low = 99, count = 0;
  const n = await tour(size, true, async (page, name) => {
    const list = await ratios(page, '.dxm-paper');
    count += list.length;
    for (const [t, r] of list) { low = Math.min(low, r); if (r < 4.5 && t !== '・') report(name, [`${r.toFixed(2)}「${t}」`]); }
  }, 'paper');
  flush(`紙の明るさの比 ${size}（${n} 画面・${count} か所・一番低い比 ${low.toFixed(2)}）`);
}

const at = (page) => page.evaluate(() => +document.querySelector('.dxm-lever button').getAttribute('aria-valuenow'));
const wait = (page, ms) => page.waitForTimeout(ms);
/** 業種と業務を名前で開くところまで（開いた後は待たない） */
async function enter(page, small, industry, job) {
  await page.locator(small ? '.dxm-row' : '.dxm-rail button', { hasText: industry }).click();
  await wait(page, 1800);
  const e = page.locator(small ? '.dxm-row' : '.dxm-job', { hasText: job }).first();
  if (!small) { await e.hover(); await wait(page, 700); }
  await e.click();
}
async function keys() {
  const log = [], ok = (what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : ` ${more}`}`); };
  await Promise.all([
    (async () => {
      const { page, errors } = await open('1440x810', false), heavy = [];
      page.on('request', (r) => { if (/ov-hand|\/hand\/|paper|kit-|clip|pens|note|light|cord|tape|ring|gem|\/(agriculture|common)[-.].*woff2/.test(r.url())) heavy.push(r.url().split('/').pop()); });
      await wait(page, 500);
      ok('入口では、紙の書体も素材も読まない', heavy.length === 0, heavy.join());
      await page.locator('.dxm-rail button', { hasText: '農林水産業' }).click(); await wait(page, 1800);
      const early = heavy.length;
      ok('業種に入っただけでは、紙の一式を読まない', early === 0, heavy.join());
      await enterJob(page, '作業計画'); await wait(page, 350);
      ok('球から紙が飛んでくる', await page.evaluate(() => 'fly' in document.querySelector('.dxm-duo').dataset && document.querySelector('.dxm-flown').getAnimations().length > 0));
      ok('飛んでいる間も、大きな球は 1 つ（写真を重ねない）', await page.evaluate(() => document.querySelectorAll('.dxm-paper img').length === 0 && document.querySelectorAll('.dxm canvas').length === 1));
      await wait(page, 1500);
      ok('着いたら、画面になっている', await at(page) === 100 && await page.evaluate(() => !document.querySelector('.dxm-duo').hasAttribute('data-split') && document.querySelector('.dxm-cut--paper').hasAttribute('data-off')), await at(page));
      const knob = page.locator('.dxm-lever button');
      await knob.focus(); await page.keyboard.press('Enter'); await wait(page, 900);
      ok('つまみで Enter: 紙だけになる', await at(page) === 0, await at(page));
      ok('「今」の側が押された印になる', await page.locator('.dxm-swap button').nth(0).getAttribute('aria-pressed') === 'true');
      ok('紙のときは、画面のボタンに焦点が入らない', await page.evaluate(() => !!document.querySelector('.res .main').closest('[inert]')));
      await page.keyboard.press('ArrowRight'); await wait(page, 500);
      ok('矢印で 10% 動く', await at(page) === 10, await at(page));
      await page.keyboard.press('Shift+ArrowRight'); await wait(page, 500);
      ok('Shift と矢印で 2% 動く', await at(page) === 12, await at(page));
      await page.keyboard.press('End'); await wait(page, 900);
      ok('End で画面だけ', await at(page) === 100, await at(page));
      await page.keyboard.press('Home'); await wait(page, 900);
      ok('Home で紙だけ', await at(page) === 0, await at(page));
      await page.locator('.dxm-swap button').nth(1).click(); await wait(page, 900);
      ok('「これから」を押すと画面になる', await at(page) === 100, await at(page));
      const drag = async (to) => { const b = await knob.boundingBox(), d = await page.locator('.dxm-duo').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(d.x + d.width * 0.7, b.y + 20, { steps: 4 }); await page.mouse.move(d.x + d.width * to, b.y + 20, { steps: 6 }); };
      await drag(0.5);
      ok('つかんで動かすと、付いてくる', Math.abs(await at(page) - 50) <= 2, await at(page));
      await page.screenshot({ path: join(out, 'half.png') });
      await page.mouse.up(); await wait(page, 700);
      ok('離すと、近い側へ寄る', [0, 100].includes(await at(page)), await at(page));
      await show(page, 'screen');
      await page.locator('.res .main').click(); await wait(page, 900);
      ok('画面で主ボタンが押せる', await page.locator('.res .main').textContent() === '元に戻す');
      await page.screenshot({ path: join(out, 'after.png') });
      await show(page, 'paper');
      ok('紙に戻すと、画面も押す前に戻る', await page.locator('.res .main').textContent() !== '元に戻す');
      await show(page, 'screen');
      ok('飛んだ後も、エラーは 0', errors.length === 0, errors.join());
      // 隣の業務へ
      await page.locator('.dxm-jobs button').nth(1).hover(); await wait(page, 600); await page.locator('.dxm-jobs button').nth(1).click(); await wait(page, 260);
      ok('隣の業務も、左の並びの球から飛んでくる', await page.evaluate(() => 'fly' in document.querySelector('.dxm-duo').dataset));
      // 途中で触る
      await page.mouse.click(760, 640); await wait(page, 60);
      ok('途中で触ると、残りを飛ばして画面になる', await at(page) === 100 && await page.evaluate(() => !('fly' in document.querySelector('.dxm-duo').dataset)), await at(page));
      // 紙のまま閉じて、開き直す
      await show(page, 'paper'); await page.locator('.dxm-close').click(); await wait(page, 1200);
      ok('紙のまま閉じても、紙が残らない', await page.evaluate(() => { const e = document.querySelector('.dxm-paper'); return !e || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < 0.05 || e.closest('[hidden]') !== null || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }));
      await enterJob(page, '作業計画'); await wait(page, 1500);
      ok('開き直すと、また画面で終わる', await at(page) === 100, await at(page));
      // 届いた業務は、紙を挟まない
      await page.locator('.res .main').click(); await wait(page, 700); await page.locator('.res .next').click(); await wait(page, 200);
      ok('「この後」で移った業務は、飛ばさず画面から', await page.evaluate(() => !('fly' in document.querySelector('.dxm-duo').dataset)) && await at(page) === 100);
      await wait(page, 1000); await page.goBack(); await wait(page, 900);
      ok('「戻る」で、押した後の画面に戻る', await page.locator('.res .main').textContent() === '元に戻す' && await at(page) === 100);
      await page.close();
    })(),
    (async () => {
      const { page } = await open('1440x810', true);
      await enter(page, false, '運輸・交通・物流業', '配車'); await wait(page, 200);
      ok('動きを減らす設定: 飛ばさず、すぐ画面', await at(page) === 100 && await page.evaluate(() => !('fly' in document.querySelector('.dxm-duo').dataset)));
      await page.locator('.dxm-swap button').nth(0).click(); await wait(page, 60);
      ok('動きを減らす設定: 「今」で、すぐ紙になる', await at(page) === 0, await at(page));
      await page.locator('.dxm-lever button').focus(); await page.keyboard.press('ArrowRight'); await wait(page, 60);
      ok('動きを減らす設定: 矢印も効く', await at(page) === 10, await at(page));
      ok('紙に、読み上げる名前がある', (await page.locator('.dxm-paper .obj').getAttribute('aria-label')).includes('磁石を貼った配車ボード'));
      await page.close();
    })(),
    (async () => {
      // 施工管理: 画面が 3 つ。紙のまま札を替えると、次も紙
      const { page } = await open('1440x810', true);
      await enter(page, false, '建設・工事業', '施工管理'); await wait(page, 200); await show(page, 'paper');
      await page.locator('.dxm-tabs button').nth(1).click(); await wait(page, 300);
      ok('画面の札を替えても、紙のまま', await at(page) === 0 && (await page.locator('.dxm-paper .obj').getAttribute('aria-label')).includes('日報'), await at(page));
      await page.close();
    })(),
    (async () => {
      const { page } = await open('390x844', false);
      await enter(page, true, '農林水産業', '作業計画'); await page.waitForSelector('.res');
      await page.locator('.dxm-swap button').nth(1).evaluate((e) => e.click()); await wait(page, 2600);
      ok('スマホ: 開いてすぐ「これから」を押すと、画面のまま', await at(page) === 100, await at(page));
      await page.close();
    })(),
    (async () => {
      // Cookie と保存を止めたブラウザ
      const { page, errors } = await open('1440x810', false);
      await page.evaluate(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('止めている', 'SecurityError'); } }); });
      await enter(page, false, '運輸・交通・物流業', '配車'); await wait(page, 3200);
      ok('保存を止めたブラウザでも、飛び終えて画面になる', await at(page) === 100 && !(await page.locator('[data-fly]').count()) && !errors.length, errors.join());
      await page.close();
    })(),
    (async () => {
      const { page, errors } = await open('390x844', false);
      await enter(page, true, '運輸・交通・物流業', '配車'); await wait(page, 900);
      ok('スマホ: 紙から見せる', await page.locator('.dxm-paper .obj').count() === 1 && await at(page) < 50, await at(page));
      await page.screenshot({ path: join(out, 'phone.png') }); await wait(page, 1500);
      const b = await page.locator('.dxm-duo').boundingBox(), cdp = await page.context().newCDPSession(page), y = Math.min(700, b.y + 200), touch = (type, x, dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
      const swipe = async (from, to) => { await touch('touchStart', from); for (let i = 1; i <= 8; i++) await touch('touchMove', from + ((to - from) * i) / 8); await touch('touchEnd'); await wait(page, 700); };
      await swipe(70, 330);
      ok('スマホ: 指で右へ拭くと、画面になる', await at(page) === 100, await at(page));
      await page.screenshot({ path: join(out, 'phone-screen.png') });
      await swipe(330, 70);
      ok('スマホ: 指で左へ拭くと、紙に戻る', await at(page) === 0, await at(page));
      ok('スマホ: 横にはみ出さない', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      ok('スマホ: エラーは 0', errors.length === 0, errors.join());
      await page.close();
    })(),
  ]);
  console.log(`操作\n${log.join('\n')}`);
}
async function enterJob(page, name) { const e = page.locator('.dxm-job', { hasText: name }).first(); await e.hover(); await wait(page, 700); await e.click(); }

/** 飛んでくる間・つまみを走らせる間の、コマの長さ */
async function pace() {
  const log = [];
  for (const [size, industry, job] of [['1440x810', '運輸・交通・物流業', '配車'], ['1440x810', '建設・工事業', '工事原価管理'], ['1920x1080', '運輸・交通・物流業', '配車'], ['390x844', '運輸・交通・物流業', '配車']]) {
    const { page, small } = await open(size, false), watch = (ms) => page.evaluate((ms) => { window.beat = new Promise((done) => { const at = [], t0 = performance.now(), f = (t) => { at.push(t); if (t - t0 < ms) requestAnimationFrame(f); else { const d = at.slice(1).map((x, i) => x - at[i]); done({ max: Math.max(...d), slow: d.filter((x) => x > 20).length, n: d.length }); } }; requestAnimationFrame(f); }); }, ms), beat = () => page.evaluate(() => window.beat);
    const say = (what, r, limit) => { if (r.slow > limit) fail(); log.push(`  ${r.slow > limit ? '✗' : 'OK'} ${size} ${job} ${what}: 一番長いコマ ${r.max.toFixed(1)}ms・20ms 超 ${r.slow}/${r.n}`); };
    await page.locator(small ? '.dxm-row' : '.dxm-rail button', { hasText: industry }).click(); await wait(page, 2500);
    const e = page.locator(small ? '.dxm-row' : '.dxm-job', { hasText: job }).first();
    if (!small) { await e.hover(); await wait(page, 900); }
    await watch(1700); await e.click(); say('開く', await beat(), 4);
    await wait(page, 1200);
    await show(page, 'screen'); await wait(page, 300);
    await watch(700); await page.locator('.dxm-swap button').nth(0).evaluate((x) => x.click()); say('紙へ', await beat(), 3);
    await watch(700); await page.locator('.dxm-swap button').nth(1).evaluate((x) => x.click()); say('画面へ', await beat(), 3);
    await page.close();
  }
  console.log(`コマ\n${log.join('\n')}`);
}

const RUN = { layout, contrast, keys, pace };
for (const x of runs) {
  const [what, size] = x.split(':'), t0 = Date.now();
  await RUN[what](size);
  console.log(`  （${Math.round((Date.now() - t0) / 1000)} 秒）`);
}
await browser.close();
process.exit(isBad() ? 1 : 0);
