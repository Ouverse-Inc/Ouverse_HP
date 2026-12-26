// /dx-map の画面の例を全部開いて、押した結果を確かめる。使い方: node design-proposals/_tools/dxmap-results.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 pace:1440x810 keys …] [--only=業種名の一部]
//   layout:<大きさ>    押す前・押した直後・後・返事・書類をしまう・開き直す・元に戻す・4 回続けて押す、の全部で、文の切れ・重なり・はみ出し・語の途中の改行・小さすぎる字と押す所を測る。写しも残す
//   contrast:<大きさ>  文字と地の明るさの比を、画素で測る（4.5 未満を出す）
//   pace:<大きさ>      押してから読めるまでの時間（700ms を超えたら出す）と、transform・opacity のほかを動かしていないか
//   keys               キーボード・2 回押し・履歴・動きを減らす設定・コマ落ち
// 問題があれば終了コード 1。幅 1240px 未満か高さ 700px 未満は、スマホ・タブレットの版で開く
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { INDUSTRY, JOB, asked, browser, fail, flush, isBad, isSmall, measureScreen, named, open, out, ratios, report, show, tapOn, tour, views } from './dxmap-tour.mjs';

const runs = asked.length ? asked : ['layout:1440x810', 'layout:1280x720', 'layout:1920x1080', 'layout:390x844', 'contrast:1440x810', 'pace:1440x810', 'keys'];
mkdirSync(out, { recursive: true });

const press = (page) => page.evaluate(() => document.querySelector('.res .main').click());
const rest = (page, ms = 60) => page.waitForTimeout(ms);
async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const n = await tour(size, true, async (page, name, file) => {
    const look = async (state, shot) => { report(`${name} ${state}`, await page.evaluate(measureScreen)); if (shot) await page.screenshot({ path: join(shots, `${file}${shot}.jpg`), type: 'jpeg', quality: 82 }); };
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

async function contrast(size) {
  // スマホ・タブレットの版は、押すと結果まで送られ、書類が窓の下に貼り付く。止まるのを待ち、実際に送りながら、見えている字だけを測る
  const small = isSmall(size), calm = small ? 700 : 260;
  let low = 99, count = 0;
  const n = await tour(size, true, async (page, name) => {
    const look = async (state) => {
      const list = [];
      if (small) await views(page, async () => list.push(...await ratios(page, '.dxm', false))); else list.push(...await ratios(page));
      count += list.length;
      for (const [t, r] of list) { low = Math.min(low, r); if (r < 4.5) report(`${name} ${state}`, [`${r.toFixed(2)}「${t}」`]); }
    };
    await look('押す前');
    await press(page); await rest(page, calm); await look('押した直後');
    if (await page.locator('.res .phone .go').count()) { await page.evaluate(() => document.querySelector('.phone .go').click()); await rest(page, calm); await look('返事'); }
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
        if (!e.closest('.body, .pslot, .phone, .head .l1') || e.closest('.halo')) continue;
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
  await tapOn(page.locator(INDUSTRY(small), { hasText: industry }));
  await page.waitForTimeout(1500);
  await tapOn(page.locator(JOB(small), { hasText: named(job) }).first());
  await page.waitForSelector('.res');
  if (tab) await page.locator('.dxm-tabs button', { hasText: tab }).click();
  await show(page, 'screen');
  await page.waitForTimeout(1300);
}
async function keys() {
  const log = [], ok = (what, good, more = '') => { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : ` ${more}`}`); };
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
      await page.locator('.dxm-job', { hasText: named('営業・受注') }).click(); await wait(page, 1300);
      await page.goBack(); await wait(page, 2200);
      ok('画面を開いて「戻る」と、その業種の段（履歴の順のほかは dxmap-back.mjs）', await page.locator('.dxm').getAttribute('data-view') === 'industry' && await page.locator('.dxm-name').textContent() === '建設・工事業', await title(page));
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
      await page.locator('.dxm-job', { hasText: named('受注・販売') }).click(); await wait(page, 1300);
      await page.locator('.res .main').click(); await wait(page, 700); await page.evaluate(() => document.querySelector('.dxm-close').click()); await wait(page, 900);
      await page.keyboard.press('Escape'); await wait(page, 900);
      ok('書類を開いたまま盤を閉じても、次の Esc で全業種へ戻る', await page.locator('.dxm').getAttribute('data-view') === 'sky');
      await page.close();
    })(),
    (async () => {
      const { page } = await open('390x844', false);
      await go(page, true, '農林水産業', '作業計画');
      await page.locator('.res .main').click(); await wait(page, 900);
      const box = () => page.evaluate(() => document.querySelector('.res .phone:has(.msg)')?.getBoundingClientRect().toJSON()), roof = 56;
      const b = await box();
      ok('スマホ: 知らせが、上の帯のすぐ下に出る', b.top >= roof && b.top < roof + 20 && b.right <= 390, JSON.stringify(b));
      ok('スマホ: 結果の文が知らせに隠れない', await page.evaluate(() => document.querySelector('.res .cur').getBoundingClientRect().top >= document.querySelector('.phone').getBoundingClientRect().bottom - 1 || document.querySelector('.res .cur').getBoundingClientRect().bottom <= 0));
      await page.locator('.phone .px').click(); await wait(page, 500);
      ok('スマホ: 知らせをしまえる', !(await box()));
      await page.locator('.res .main').click(); await wait(page, 400); await page.locator('.res .main').click(); await wait(page, 900);
      ok('スマホ: しまった後にもう一度押すと、また届く', (await box())?.top < roof + 20);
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
process.exit(isBad() ? 1 : 0);
