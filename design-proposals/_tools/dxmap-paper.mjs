// /dx-map の「いまの紙が画面に変わる」を確かめる。使い方: node design-proposals/_tools/dxmap-paper.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 keys pace …] [--only=業種名（reach では開き方）の一部]
//   layout:<大きさ>    全部の画面を紙にして、字のはみ出し・重なり・小さすぎる字・金具との重なり・画面に無い字を測る。写しも残す
//   contrast:<大きさ>  紙の字と地の明るさの比を、画素で測る（4.5 未満を出す）
//   keys               つまみ（つかむ・押す・矢印・Home・End・Enter・指）、「今｜これから」、飛んでくる動き、途中で触ったとき、履歴、動きを減らす設定、読む物
//   reach              マウスを乗せない開き方 × つまみの動かし方。紙が無いのに、つまみが画面から離れたコマが 0 か
//   pace               飛んでくる間と、つまみを動かす間のコマ落ち
// 問題があれば終了コード 1。幅 1240px 未満か高さ 700px 未満は、スマホ・タブレットの版で開く
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { INDUSTRY, JOB, READY, asked, browser, fail, flush, isBad, isSmall, measurePaper, named, only, open, out, ratios, report, show, tapOn, tour, url, views } from './dxmap-tour.mjs';

const runs = asked.length ? asked : ['layout:1440x810', 'layout:1280x720', 'layout:1920x1080', 'layout:390x844', 'contrast:1440x810', 'keys', 'reach', 'pace'];
mkdirSync(out, { recursive: true });

async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const n = await tour(size, true, async (page, name, file) => {
    report(name, await page.evaluate(measurePaper));
    await page.screenshot({ path: join(shots, `${file}.jpg`), type: 'jpeg', quality: 82 });
  }, 'paper');
  flush(`紙の置き方 ${size}（${n} 画面）`);
}
async function contrast(size) {
  let low = 99, count = 0;
  const n = await tour(size, true, async (page, name) => {
    const list = [];
    if (isSmall(size)) await views(page, async () => list.push(...await ratios(page, '.dxm-paper', false))); else list.push(...await ratios(page, '.dxm-paper'));
    count += list.length;
    for (const [t, r] of list) { low = Math.min(low, r); if (r < 4.5 && t !== '・') report(name, [`${r.toFixed(2)}「${t}」`]); }
  }, 'paper');
  flush(`紙の明るさの比 ${size}（${n} 画面・${count} か所・一番低い比 ${low.toFixed(2)}）`);
}

const at = (page) => page.evaluate(() => +document.querySelector('.dxm-lever button').getAttribute('aria-valuenow'));
const wait = (page, ms) => page.waitForTimeout(ms);
/** 業種と業務を名前で開くところまで（開いた後は待たない） */
async function enter(page, small, industry, job) {
  await tapOn(page.locator(INDUSTRY(small), { hasText: industry }));
  await wait(page, 1800);
  const e = page.locator(JOB(small), { hasText: named(job) }).first();
  if (!small) { await e.hover(); await wait(page, 700); }
  await tapOn(e);
}
async function keys() {
  const log = [], ok = (what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : ` ${more}`}`); };
  await Promise.all([
    (async () => {
      const { page, errors } = await open('1440x810', false), heavy = [];
      page.on('request', (r) => { if (/ov-hand|\/hand\/|paper|kit-|clip|pens|note|light|cord|tape|ring|gem|\/(agriculture|common)[-.].*woff2/.test(r.url())) heavy.push(r.url().split('/').pop()); });
      await wait(page, 500);
      ok('入口では、紙の書体も素材も読まない', heavy.length === 0, heavy.join());
      await page.locator('.dxm-rail button', { hasText: '農林水産業' }).click(); await wait(page, 900);
      ok('業種へ移る動きの間は、紙の一式を読まない', heavy.length === 0, heavy.join());
      await wait(page, 2400);
      ok('落ち着いたら、触れなくても、その業種と業種共通の一式を 1 回ずつ読む', ['kit-.*js', 'agriculture', 'common'].every((n) => heavy.filter((f) => new RegExp(`^${n}`).test(f)).length === 1), heavy.join());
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
      // 紙が自分で変わるまで。1 回目と 2 回目の時間と、待っている間の指
      const { page, errors } = await open('390x844', false), cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      const time = () => page.evaluate(() => new Promise((done) => { let seen = 0, left = 0; const look = (t) => { const k = document.querySelector('.dxm-lever button'), v = k ? +k.ariaValueNow : 100; if (!seen && v === 0) seen = t; if (seen && !left && v > 0) left = t; if (left && v === 100) done([left - seen, t - left]); else requestAnimationFrame(look); }; requestAnimationFrame(look); setTimeout(() => done([0, 0]), 6000); }));
      const go = (job) => tapOn(page.locator(JOB(true), { hasText: named(job) }).first()), back = async () => { await page.keyboard.press('Escape'); await page.waitForSelector('.pk-pane', { state: 'detached' }); await wait(page, 300); }, near = (v, to) => Math.abs(v - to) < 130;
      await tapOn(page.locator(INDUSTRY(true), { hasText: '運輸・交通・物流業' })); await wait(page, 2600);
      const a = time(); await go('配車'); const one = await a; ok('スマホ: 1 回目は、紙を 0.9 秒見せて 0.5 秒で変わる', near(one[0], 900) && near(one[1], 500), one.map(Math.round).join('・'));
      await back(); const b = time(); await go('配車'); const two = await b; ok('スマホ: 2 回目からは 0.7 倍', near(two[0], 630) && near(two[1], 350), two.map(Math.round).join('・'));
      const duo = async () => { await page.waitForFunction(() => document.querySelector('.dxm-lever button')?.ariaValueNow === '0'); const d = await page.locator('.dxm-duo').boundingBox(); return Math.min(700, d.y + 160); };
      await back(); await go('配車'); let y = await duo(); await touch('touchStart', 200, y); for (let i = 1; i <= 6; i++) await touch('touchMove', 200, y - i * 14); await touch('touchEnd'); await wait(page, 1600);
      ok('スマホ: 縦に送っただけなら、そのまま画面に変わる', await at(page) === 100, await at(page));
      await page.evaluate(() => scrollTo(0, 0)); await back(); await go('配車'); y = await duo(); await touch('touchStart', 300, y); for (let i = 1; i <= 6; i++) await touch('touchMove', 300 - i * 14, y); await touch('touchEnd'); await wait(page, 1800);
      ok('スマホ: 待つ間に紙の側へ拭くと、紙のまま', await at(page) === 0, await at(page));
      await back(); await go('配車'); await duo(); await page.locator('.dxm-swap button').nth(0).evaluate((e) => e.click()); await wait(page, 1800);
      ok('スマホ: 待つ間に「今」を押すと、紙のまま', await at(page) === 0 && !errors.length, `${await at(page)} ${errors.join()}`);
      await page.close();
    })(),
    (async () => {
      const { page } = await open('390x844', true);
      await enter(page, true, '運輸・交通・物流業', '配車'); await page.waitForSelector('.res');
      ok('スマホ・動きを減らす設定: 最初から画面', await at(page) === 100, await at(page));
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
      ok('スマホ: 触らなくても、画面に変わる', await at(page) === 100 && await page.locator('.dxm-swap button').nth(1).getAttribute('aria-pressed') === 'true', await at(page));
      const b = await page.locator('.dxm-duo').boundingBox(), cdp = await page.context().newCDPSession(page), y = Math.min(700, b.y + 200), touch = (type, x, dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: y + dy }] });
      const swipe = async (from, to) => { await touch('touchStart', from); for (let i = 1; i <= 8; i++) await touch('touchMove', from + ((to - from) * i) / 8); await touch('touchEnd'); await wait(page, 700); };
      await page.screenshot({ path: join(out, 'phone-screen.png') });
      await swipe(330, 70);
      ok('スマホ: 指で左へ拭くと、紙に戻る', await at(page) === 0, await at(page));
      await wait(page, 2500);
      ok('スマホ: 自分で戻した紙は、そのまま', await at(page) === 0, await at(page));
      await swipe(70, 330);
      ok('スマホ: 指で右へ拭くと、画面になる', await at(page) === 100, await at(page));
      ok('スマホ: 横にはみ出さない', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      ok('スマホ: エラーは 0', errors.length === 0, errors.join());
      await page.close();
    })(),
  ]);
  console.log(`操作\n${log.join('\n')}`);
}
async function enterJob(page, name) { const e = page.locator('.dxm-job', { hasText: named(name) }).first(); await e.hover(); await wait(page, 700); await e.click(); }
/** 紙の一式（kit と、業種ごとの手書きの書体） */
const PAPER_FILES = /\/(kit-[^/]*|(logistics|common)-[^/]*\.woff2)$/, LATE = 4000;
/** 盤の開き方。どれも、球にマウスを乗せない。land: 開いた後の姿（fly: 紙が飛ぶ / screen: 画面から。無ければ、どちらでもよい） */
const WAYS = {
  '指で触る': { touch: true, land: 'fly' },
  '指で、業種に入ってすぐ触る': { touch: true, soon: true, land: 'fly' },
  'キーボード': { keyboard: true, land: 'fly' },
  '「この後」': { then: 'next', land: 'screen' },
  '「この後」から「戻る」': { then: 'back', land: 'screen' },
  '動きを減らす設定': { calm: true, land: 'screen' },
  '幅 1000': { size: '1000x760' },
  '遅い回線': { touch: true, soon: true, net: 'late' },
  '遅い回線・動きを減らす設定': { calm: true, soon: true, net: 'late', land: 'screen' },
  'データ節約': { save: true, calm: true, land: 'screen' },
  '紙が読めない': { touch: true, net: 'off', land: 'screen' },
  // 左の一覧の行から開く。住所の ?go= の並びと、探した結果
  'もらったリンク': { list: '?go=food.stock,logistics.board', land: 'screen' },
  'もらったリンク・遅い回線': { list: '?go=food.stock,logistics.board', net: 'late', land: 'screen' },
  '探した行': { list: '', land: 'screen' },
};
/** 紙が無いのに、つまみが画面から離れたコマを数える（ページの中で動く） */
function watchEmpty() {
  window.seen = { empty: 0, fly: false };
  const look = () => {
    const duo = document.querySelector('.dxm-duo');
    if (duo) { if ('fly' in duo.dataset) window.seen.fly = true; if ((duo.hasAttribute('data-split') || +duo.querySelector('[role=slider]').ariaValueNow < 100) && !document.querySelector('.dxm-paper .obj')) window.seen.empty++; }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
/** 紙の一式が届くまでを遅らせる・止める */
const slow = (page, net) => page.route(PAPER_FILES, async (r) => { if (net === 'off') return r.abort(); await new Promise((f) => setTimeout(f, LATE)); return r.continue().catch(() => {}); });
/** 紙を待っている間の、際どい動かし方 */
async function reachEdges(ok) {
  await Promise.all([
    (async () => {
      const { page, errors } = await open('1440x810', true);
      await page.evaluate(watchEmpty); await slow(page, 'late');
      await page.locator('.dxm-rail button', { hasText: '運輸・交通・物流業' }).click(); await page.waitForSelector('.dxm-job[data-lit]'); await page.locator('.dxm-job', { hasText: named('配車') }).first().evaluate((e) => e.click()); await page.waitForSelector('.res'); await wait(page, 300);
      const k = await page.locator('.dxm-lever button').boundingBox(), d = await page.locator('.dxm-duo').boundingBox(), y = k.y + k.height / 2, to = (v) => page.mouse.move(d.x + d.width * v, y, { steps: 4 });
      await page.mouse.move(k.x + k.width / 2, y); await page.mouse.down(); await to(0.7); await to(0.4); await wait(page, 200);
      ok('つかんだまま待つ間は、画面のまま', await at(page) === 100, await at(page));
      await wait(page, LATE + 1500);
      ok('つかんだまま紙が届くと、手の所まで来る', Math.abs(await at(page) - 40) <= 2, await at(page));
      await to(0.3);
      ok('続けて動かすと、付いてくる', Math.abs(await at(page) - 30) <= 2, await at(page));
      await page.mouse.up(); await wait(page, 300);
      ok('離すと、紙へ寄る', await at(page) === 0 && await page.evaluate(() => window.seen.empty) === 0 && !errors.length, errors.join());
      await page.close();
    })(),
    (async () => {
      const { page } = await open('1440x810', true), knob = page.locator('.dxm-lever button');
      await page.evaluate(watchEmpty); await slow(page, 'off');
      await page.locator('.dxm-rail button', { hasText: '運輸・交通・物流業' }).click(); await page.waitForSelector('.dxm-job[data-lit]'); await page.locator('.dxm-job', { hasText: named('配車') }).first().evaluate((e) => e.click()); await page.waitForSelector('.res'); await wait(page, 300);
      await knob.focus(); await page.keyboard.press('Home'); await wait(page, 500);
      ok('読めないときは、画面に戻る', await at(page) === 100 && !(await page.locator('.dxm-lever [data-busy]').count()), await at(page));
      await page.unroute(PAPER_FILES); await page.keyboard.press('Home'); await wait(page, 1500);
      ok('回線が戻ってからもう一度動かすと、紙になる', await at(page) === 0 && await page.evaluate(() => window.seen.empty) === 0, await at(page));
      await page.close();
    })(),
    (async () => {
      const { page, errors } = await open('390x844', false);
      await page.evaluate(watchEmpty); await slow(page, 'late');
      await tapOn(page.locator('.pk-orb', { hasText: '運輸・交通・物流業' })); await tapOn(page.locator('.pk-row', { hasText: named('配車') }).first()); await page.waitForSelector('.res'); await wait(page, 1200);
      ok('スマホ・遅い回線: 間に合わなければ、画面から見せる', await at(page) === 100 && await page.locator('.dxm-duo').evaluate((e) => getComputedStyle(e).visibility === 'visible'), await at(page));
      await page.locator('.dxm-swap button').nth(0).evaluate((e) => e.click()); await wait(page, 200);
      ok('スマホ・遅い回線: 「今」を押しても、届くまで画面のまま', await at(page) === 100, await at(page));
      await wait(page, LATE + 1500);
      ok('スマホ・遅い回線: 届いたら紙になる', await at(page) === 0 && await page.evaluate(() => window.seen.empty) === 0 && !errors.length, errors.join());
      await page.close();
    })(),
  ]);
}
/** つまみの動かし方と、着く所 */
const MOVES = { '押す': 0, 'つかむ': 0, '矢印': 90, Home: 0, '横に拭く': 0, '「今」': 0 };
async function reach() {
  const log = [], jobs = Object.entries(WAYS).flatMap(([way, w]) => Object.keys(MOVES).filter((m) => w.touch || m !== '横に拭く').map((move) => ({ way, w, move })));
  const run = async ({ way, w, move }) => {
    const [width, height] = (w.size ?? '1440x810').split('x').map(Number), small = isSmall(w.size ?? '1440x810'), page = await browser.newPage({ viewport: { width, height }, hasTouch: !!w.touch, reducedMotion: w.calm ? 'reduce' : 'no-preference' }), errors = [], asks = [], wrong = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => { if (PAPER_FILES.test(r.url())) asks.push(r.url()); });
    if (w.net) await slow(page, w.net);
    if (w.save) await page.addInitScript(() => { Object.defineProperty(navigator, 'connection', { value: { saveData: true } }); });
    await page.addInitScript(watchEmpty);
    try {
      await page.goto(url + (w.list ?? ''));
      await page.waitForSelector(READY(small), { timeout: 30000, state: 'attached' });
      const row = page.locator("[data-hit='logistics.board']");
      if (w.list === '') { await page.keyboard.press('Control+k'); await page.waitForFunction(() => document.activeElement?.matches('.dxm-seek input')); await page.keyboard.type('車ごとの配車表'); }
      if (w.list !== undefined) await row.waitFor();
      const industry = page.locator(INDUSTRY(small), { hasText: '運輸・交通・物流業' }), job = page.locator(JOB(small), { hasText: named(w.net || w.touch ? '車両別収支' : '配車') }).first(), press = async (el) => { if (!w.touch) { await el.evaluate((e) => e.click()); return; } const b = await el.boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
      if (w.list === undefined) { await press(industry); await page.waitForSelector(small ? '.pk-row' : '.dxm-job[data-lit]'); }
      await wait(page, w.calm && w.soon ? 100 : w.soon ? 700 : 2600);
      if (w.save && asks.length) wrong.push('データ節約なのに、先に読んだ');
      if (w.keyboard) { await job.focus(); await page.keyboard.press('Enter'); } else await press(w.list === undefined ? job : row);
      await page.waitForSelector('[data-open] .res');
      if (w.then) {
        await wait(page, 2200); await page.locator('.res .main').evaluate((e) => e.click()); await wait(page, 800); await page.locator('.res .next').evaluate((e) => e.click()); await wait(page, 900);
        if (w.then === 'back') { await page.goBack(); await wait(page, 700); }
        await page.evaluate(() => { window.seen.fly = false; });
      }
      // 遅い回線は、紙が届く前に動かす
      await wait(page, w.net === 'late' ? 900 : w.calm ? 400 : 2400);
      const flew = await page.evaluate(() => window.seen.fly);
      if (w.land === 'fly' && !flew) wrong.push('紙が飛ばない');
      if (w.land === 'screen' && flew) wrong.push('飛ばないはずの紙が飛ぶ');
      // スマホ・タブレットの版は、いまの紙を見せてから画面に変わる
      if (await at(page) !== 100) wrong.push(`開いた後が ${await at(page)}`);
      const knob = page.locator('.dxm-lever button'), k = await knob.boundingBox(), d = await page.locator('.dxm-duo').boundingBox(), x = Math.min(k.x + k.width / 2, width - 6), y = k.y + k.height / 2;
      if (move === '押す') await page.mouse.click(x, y);
      if (move === 'つかむ') { await page.mouse.move(x, y); await page.mouse.down(); for (const to of [0.8, 0.6, 0.4, 0.3]) { await page.mouse.move(d.x + d.width * to, y, { steps: 3 }); await wait(page, 60); } await page.mouse.up(); }
      if (move === '矢印') { await knob.focus(); await page.keyboard.press('ArrowLeft'); }
      if (move === 'Home') { await knob.focus(); await page.keyboard.press('Home'); }
      if (move === '「今」') await page.locator('.dxm-swap button').nth(0).evaluate((e) => e.click());
      if (move === '横に拭く') { const cdp = await page.context().newCDPSession(page), from = d.x + d.width * 0.8, touch = (type, tx) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: tx, y: d.y + d.height / 2 }] }); await touch('touchStart', from); for (let i = 1; i <= 8; i++) await touch('touchMove', from - d.width * 0.07 * i); await touch('touchEnd'); }
      if (w.net === 'late') { await wait(page, 200); if (await at(page) !== 100) wrong.push('紙が届く前に、つまみが動く'); await wait(page, LATE * 1.5); }
      await wait(page, 1300);
      const want = w.net === 'off' ? 100 : MOVES[move], end = await at(page), empty = await page.evaluate(() => window.seen.empty);
      if (end !== want) wrong.push(`動かした後が ${end}（${want} のはず）`);
      if (empty) wrong.push(`紙が無いのに画面から離れたコマが ${empty}`);
      if (w.net !== 'off' && !(await page.locator('.dxm-paper .obj').count())) wrong.push('紙が無い');
      if (errors.length) wrong.push(`エラー ${errors[0].slice(0, 120)}`);
    } catch (e) { wrong.push(`例外 ${e.message.slice(0, 160)}`); }
    await page.close();
    if (wrong.length) fail();
    log.push(`  ${wrong.length ? '✗' : 'OK'} ${way} × ${move}${wrong.length ? `｜${wrong.join(' / ')}` : ''}`);
  };
  const queue = jobs.filter(({ way }) => !only || way.includes(only));
  await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await run(queue.shift()); }));
  if (!only) await reachEdges((what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : `｜${more}`}`); });
  console.log(`マウスを乗せない開き方 × つまみの動かし方（${log.length} 件）\n${log.sort().join('\n')}`);
}

/** 飛んでくる間・つまみを走らせる間の、コマの長さ */
async function pace() {
  const log = [];
  for (const [size, industry, job] of [['1440x810', '運輸・交通・物流業', '配車'], ['1440x810', '建設・工事業', '工事原価管理'], ['1920x1080', '運輸・交通・物流業', '配車'], ['390x844', '運輸・交通・物流業', '配車']]) {
    const { page, small } = await open(size, false), watch = (ms) => page.evaluate((ms) => { window.beat = new Promise((done) => { const at = [], t0 = performance.now(), f = (t) => { at.push(t); if (t - t0 < ms) requestAnimationFrame(f); else { const d = at.slice(1).map((x, i) => x - at[i]); done({ max: Math.max(...d), slow: d.filter((x) => x > 20).length, n: d.length }); } }; requestAnimationFrame(f); }); }, ms), beat = () => page.evaluate(() => window.beat);
    const say = (what, r, limit) => { if (r.slow > limit) fail(); log.push(`  ${r.slow > limit ? '✗' : 'OK'} ${size} ${job} ${what}: 一番長いコマ ${r.max.toFixed(1)}ms・20ms 超 ${r.slow}/${r.n}`); };
    await tapOn(page.locator(INDUSTRY(small), { hasText: industry })); await wait(page, 2500);
    const e = page.locator(JOB(small), { hasText: named(job) }).first();
    if (!small) { await e.hover(); await wait(page, 900); }
    await watch(1700); await tapOn(e); say('開く', await beat(), 4);
    await wait(page, 1200);
    await show(page, 'screen'); await wait(page, 300);
    await watch(700); await page.locator('.dxm-swap button').nth(0).evaluate((x) => x.click()); say('紙へ', await beat(), 3);
    await watch(700); await page.locator('.dxm-swap button').nth(1).evaluate((x) => x.click()); say('画面へ', await beat(), 3);
    await page.close();
  }
  console.log(`コマ\n${log.join('\n')}`);
}

const RUN = { layout, contrast, keys, reach, pace };
for (const x of runs) {
  const [what, size] = x.split(':'), t0 = Date.now();
  await RUN[what](size);
  console.log(`  （${Math.round((Date.now() - t0) / 1000)} 秒）`);
}
await browser.close();
process.exit(isBad() ? 1 : 0);
