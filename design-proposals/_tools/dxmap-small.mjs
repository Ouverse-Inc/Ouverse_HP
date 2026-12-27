// /dx-map のスマホ・タブレットの版（src/pages/dxmap/pocket）の段を確かめる。使い方: node design-proposals/_tools/dxmap-small.mjs <url> <出力フォルダ> [layout:390x844 contrast:390x844 touch:390x844 keys:390x844 flat swap] [--only=業種名の一部]
//   marks:<大きさ>     24 業種を 1 つずつ手前へ出し、業種の印・札・読み上げがそろうか、字やボタンに重ならないか
//   layout:<大きさ>    入口・24 業種の一覧・24 業種の段（すべての業務と、業態を 1 つずつ選んだ姿。目的と測り方は開く）で、切れ・はみ出し・重なり・語の途中の改行・44px 未満の押す所。写しも残す
//   contrast:<大きさ>  同じ段で、文字と地の明るさの比（4.5 未満を出す）。画面の例が開いた姿の、頭と下の説明も
//   touch:<大きさ>     指で払う = 回る・縦に払う = ページが送られる・球を押す = 1 段だけ進む・横の球を押す = 手前へ・目盛り
//   keys:<大きさ>      キーボードだけで、入口 → 業種 → 画面 → 戻る。動きを減らす設定でも
//   quick:<大きさ>     画面が開く途中で「次の業務」を押してから閉じる。画面の例が消えて、業務の行を指で押せるか。閉じる途中で開き直しても、画面の例が見えるか
//   flat               3D の無い端末（WebGL なし・データ節約）で、絵のまま最後まで使えるか
//   swap               惑星儀の途中で WebGL が落ちて手のひらの版に替わったとき、はじめから手のひらの版で開いた姿と、すべての部品が同じ所・同じ大きさか（入口と業種の段）
//   fps                指で回す間・業種へ入る間・画面が開く間のコマ
// 問題があれば終了コード 1。画面の例の中身は dxmap-results.mjs と dxmap-paper.mjs、探す・うちもこれは dxmap-find.mjs、開いた直後（遅い回線で題・一覧・盤が出るまで）は dxmap-gate.mjs が測る
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { READY, asked, browser, fail, flush, isBad, measure, only, open, out, ratios, report, tapOn, url, views } from './dxmap-tour.mjs';

const SIZES = ['390x844', '360x640', '320x568', '640x960', '744x1133', '768x1024', '1180x820', '1366x625', '844x390'];
const runs = asked.length ? asked : [...SIZES.map((s) => `layout:${s}`), ...['390x844', '360x640', '844x390', '1180x820'].map((s) => `marks:${s}`), 'contrast:390x844', 'contrast:1180x820', 'contrast:844x390', 'touch:390x844', 'touch:1180x820', 'touch:844x390', 'keys:390x844', 'keys:1180x820', 'quick:390x844', 'quick:1180x820', 'flat', 'swap', 'fps'];
mkdirSync(out, { recursive: true });
const wait = (page, ms) => page.waitForTimeout(ms), at = (page) => page.locator('main.dxm').getAttribute('data-view');

/** 入口と、24 業種を 4 つのページで回る。fn(page, 名前, ファイル名) */
async function stages(size, fn, types) {
  let n = 0;
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    const { page, errors } = await open(size, true);
    await page.waitForSelector('main[data-live]', { timeout: 20000 });
    if (!k) { await wait(page, 400); await fn(page, '入口', '00'); n++; }
    for (let i = k; i < 24; i += 4) {
      const row = page.locator(READY(true)).nth(i), name = (await row.textContent()).trim();
      if (only && !name.includes(only)) continue;
      await tapOn(row); await page.waitForSelector('[data-at="industry"] .pk-row');
      await page.evaluate(() => { document.querySelector('.pk-about').open = true; });
      const all = await page.locator('.pk-types [role=radio]').count();
      for (let t = 0; t < (types ? all : 2); t++) { if (t) await tapOn(page.locator('.pk-types [role=radio]').nth(t)); await wait(page, 320); await fn(page, `${name}${t ? ` 業態${t}` : ''}`, `${String(i + 1).padStart(2, '0')}-${t}`); n++; }
      await page.keyboard.press('Escape'); await page.waitForSelector('[data-at="sky"]');
    }
    report(`ページ ${k}`, errors);
    await page.close();
  }));
  return n;
}
/** 手前の球の中心と半径（画面の px）。球の中心は、足元から 1.12R 上（ページの中で動く） */
function ballAt() {
  const m = document.querySelector('main.dxm'), in2 = m.dataset.at === 'industry' ? '2' : '', px = (v) => { const e = document.createElement('i'); e.style.cssText = `position:fixed;width:${v}`; m.append(e); const w = e.getBoundingClientRect().width; e.remove(); return w; }, s = document.querySelector('.pk-stage').getBoundingClientRect(), R = px(`var(--R${in2})`);
  return { x: s.left + px(`var(--x${in2})`), y: s.top + px(`var(--foot${in2})`) - R * 1.12, R };
}
/** 段に固有の重なり: 手前の球と、上の文・下の並び。球が画面から出ていないか */
function inspectBall(b) {
  const bad = [], sky = document.querySelector('main.dxm').dataset.at === 'sky', gap = (r) => Math.hypot(Math.max(r.left - b.x, 0, b.x - r.right), Math.max(r.top - b.y, 0, b.y - r.bottom)) - b.R;
  if (b.x + b.R > innerWidth + 1 || b.x - b.R < -1) bad.push('手前の球が画面から出る');
  for (const [name, q] of sky ? [['題', '.pk-ttl h1'], ['説明', '.pk-ttl p'], ['業種名', '.pk-who h2'], ['ボタン', '.pk-gold']] : [['問い', '.pk-ask > span'], ['問いの行き先', '.pk-ask b'], ['業種名', '.pk-head h1 > span'], ['業態', '.pk-types'], ['仕事の流れ', '.pk-flow'], ['共通の業務', '.pk-com h2'], ['流れの言葉', '.pk-path ol']]) {
    const r = document.querySelector(q)?.getBoundingClientRect();
    if (r?.width && gap(r) < 2) bad.push(`手前の球 × ${name}（${Math.round(gap(r))}px）`);
  }
  return bad;
}
async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const n = await stages(size, async (page, name, file) => {
    report(name, await page.evaluate(measure, 'main')); report(name, await page.evaluate(inspectBall, await page.evaluate(ballAt)));
    await page.screenshot({ path: join(shots, `${file}.jpg`), type: 'jpeg', quality: 80 });
    if (/-0|00/.test(file)) await page.screenshot({ path: join(shots, `${file}-full.jpg`), type: 'jpeg', quality: 70, fullPage: true });
  }, true);
  flush(`段の置き方 ${size}（${n} 姿）`);
}
async function contrast(size) {
  let least = 99, count = 0;
  const look = async (page, name) => views(page, async () => { const all = (await ratios(page, 'main', false)).filter(([t]) => t && t !== '・'); count += all.length; for (const [t, r] of all) { least = Math.min(least, r); if (r < 4.5) report(name, [`${r.toFixed(2)}「${t}」`]); } });
  const n = await stages(size, look, false);
  flush(`段の明るさの比 ${size}（${n} 姿・${count} か所・一番低い ${least.toFixed(2)}）`);
}

/** 1 つずつの確かめ */
function sheet(title) { const log = []; return { ok(what, good, more = '') { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : `｜${more}`}`); }, end() { console.log(`${title}\n${log.join('\n')}`); } }; }
const finger = async (page) => {
  const cdp = await page.context().newCDPSession(page), send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  return { async swipe(a, b, steps = 10, ms = 12) { await send('touchStart', a); for (let i = 1; i <= steps; i++) { await send('touchMove', [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]); await wait(page, ms); } await send('touchEnd'); }, async tap(p) { await send('touchStart', p); await wait(page, 40); await send('touchEnd'); } };
};
const ball = (page) => page.evaluate(ballAt);
const who = (page) => page.locator('.pk-who h2').textContent();
async function touch(size) {
  const { ok, end } = sheet(`指 ${size}`), tall = !size.startsWith('1180');
  await Promise.all([false, true].map(async (calm) => {
    const w = calm ? '（動きを減らす）' : '', { page, errors } = await open(size, calm);
    await page.waitForSelector('main[data-live]', { timeout: 20000 }); await wait(page, 900);
    const f = await finger(page), b = await ball(page), first = await who(page);
    await f.swipe([b.x + b.R * 0.6, b.y], [b.x - b.R * 0.7, b.y + 6], 16, 22); await wait(page, 1200);
    const next = await who(page); ok(`左へ払うと、次の業種が手前に来る${w}`, next !== first && await at(page) === 'sky', `${first} → ${next}`);
    await f.swipe([b.x - b.R * 0.6, b.y], [b.x + b.R * 0.7, b.y - 6], 16, 22); await wait(page, 1200);
    ok(`右へ払うと、戻る${w}`, await who(page) === first, await who(page));
    if (tall) {
      const y0 = await page.evaluate(() => scrollY); await f.swipe([b.x, b.y + b.R * 0.4], [b.x + 8, b.y - b.R * 1.2 - 60]); await wait(page, 700);
      ok(`球の上を縦に払うと、ページが送られ、業種は替わらない${w}`, await page.evaluate(() => scrollY) > y0 + 60 && await who(page) === first && await at(page) === 'sky', `${await page.evaluate(() => scrollY)} ${await who(page)}`);
      await page.evaluate(() => scrollTo(0, 0)); await wait(page, 300);
    }
    // 目盛り
    const d = await page.locator('.pk-dial').boundingBox(); await f.swipe([d.x + d.width * 0.1, d.y + d.height * 0.6], [d.x + d.width * 0.7, d.y + d.height * 0.6]); await wait(page, 1300);
    const far = await who(page); ok(`目盛りを払うと、離れた業種が手前に来る${w}`, far !== first && far !== next, far);
    await f.swipe([d.x + d.width * 0.7, d.y + d.height * 0.6], [d.x + d.width * (2.5 / 24), d.y + d.height * 0.6]); await wait(page, 1300);
    ok(`目盛りで元の業種に戻せる${w}`, await who(page) === first, await who(page));
    // 球を押す: 1 段だけ。業種の段に出たばかりの部品に、指を離した後の click が当たらない
    const seen = await page.evaluate(() => { window.steps = []; const m = document.querySelector('main.dxm'); new MutationObserver(() => window.steps.push(`${m.dataset.view}${'open' in m.dataset ? '+' : ''}`)).observe(m, { attributes: true, attributeFilter: ['data-view', 'data-open'] }); return history.length; });
    const c = await ball(page); await f.tap([c.x, c.y]); await wait(page, 1700);
    ok(`球を押すと、1 段だけ進む${w}`, await at(page) === 'industry' && !(await page.locator('.pk-pane').count()) && await page.evaluate(() => history.length) === seen + 1 && (await page.evaluate(() => window.steps.join())) === 'industry', await page.evaluate(() => window.steps.join()));
    ok(`押した業種の名前が出る${w}`, (await page.locator('.pk-head h1').textContent()).endsWith(first), await page.locator('.pk-head h1').textContent());
    await page.goBack(); await wait(page, 1200);
    ok(`「戻る」で、同じ業種が手前の入口${w}`, await at(page) === 'sky' && await who(page) === first);
    // 球のいろいろな所で
    for (const [dx, dy] of [[-0.6, 0], [0.6, 0.2], [0, 0.7], [0, -0.7]]) { await page.evaluate(() => { window.steps = []; }); await f.tap([c.x + c.R * dx, c.y + c.R * dy]); await wait(page, 1300); const s = await page.evaluate(() => window.steps.join()); ok(`球の ${dx},${dy} を押しても 1 段だけ${w}`, s === 'industry', s); await page.goBack(); await wait(page, 1100); }
    ok(`エラーは 0${w}`, !errors.length, errors.join());
    await page.close();
  }));
  end();
}
async function keys(size) {
  const { ok, end } = sheet(`キーボード ${size}`);
  await Promise.all([false, true].map(async (calm) => {
    const w = calm ? '（動きを減らす）' : '', rest = calm ? 250 : 1500, { page, errors } = await open(size, calm);
    await page.waitForSelector('main[data-live]', { timeout: 20000 });
    const on = () => page.evaluate(() => { const e = document.activeElement; return `${e.className}｜${(e.textContent || e.ariaLabel || '').trim().slice(0, 24)}`; });
    const tabTo = async (text, max = 80) => { for (let i = 0; i < max; i++) { const now = await on(); if (now.includes(text)) return true; await page.keyboard.press('Tab'); } return false; };
    const ring = () => page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return e.matches(':focus-visible') && getComputedStyle(e).boxShadow !== 'none' && r.top >= -1 && r.bottom <= innerHeight + 1; });
    ok(`Tab で金の釦に届く${w}`, await tabTo('pk-gold'), await on()); ok(`枠が見える${w}`, await ring());
    await page.keyboard.press('Enter'); await wait(page, rest);
    ok(`Enter で業種に入り、焦点は業種名${w}`, await at(page) === 'industry' && (await on()).includes('建設・工事業'), await on());
    ok(`Tab で業態の札に届く${w}`, await tabTo('すべての業務'), await on());
    await page.keyboard.press('ArrowRight'); await wait(page, 500);
    ok(`矢印で業態が替わり、流れの言葉が出る${w}`, await page.locator('.pk-path').count() === 1 && await page.evaluate(() => document.activeElement.getAttribute('aria-checked')) === 'true', await on());
    await page.keyboard.press('ArrowLeft'); await wait(page, 300);
    ok(`Tab で業務に届き、枠が画面の中に見える${w}`, await tabTo('施工管理') && await ring(), await on());
    await page.keyboard.press('Enter'); await wait(page, rest);
    ok(`Enter で画面が開き、焦点は業務の題${w}`, await page.locator('main[data-open]').count() === 1 && (await on()).includes('施工管理'), await on());
    ok(`Tab で「これから」に届く${w}`, await tabTo('これから'), await on()); await page.keyboard.press('Enter'); await wait(page, 900);
    ok(`Tab で画面の主な釦に届く${w}`, await tabTo('雨で1日のばす'), await on()); await page.keyboard.press('Enter'); await wait(page, 800);
    ok(`押した結果が出る${w}`, (await page.locator('.res .main').textContent()) === '元に戻す');
    await page.keyboard.press('Escape'); await wait(page, rest);
    ok(`Esc で業種に戻り、焦点は元の業務${w}`, !(await page.locator('main[data-open]').count()) && (await on()).includes('施工管理'), await on());
    await page.keyboard.press('Escape'); await wait(page, rest);
    ok(`Esc で入口に戻り、焦点が消えない${w}`, await at(page) === 'sky' && !(await on()).startsWith('｜'), await on());
    await page.keyboard.press('Control+k'); await wait(page, 300);
    ok(`Ctrl+K で探す欄に打てる${w}`, (await page.evaluate(() => document.activeElement.matches('.dxm-seek input'))), await on());
    if (calm) ok('動きを減らす設定: 動いている物が無い', await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && !(a instanceof CSSTransition)).length) === 0);
    ok(`エラーは 0${w}`, !errors.length, errors.join());
    await page.close();
  }));
  end();
}
async function quick(size) {
  const { ok, end } = sheet(`開く途中で業務を替える ${size}`);
  await Promise.all([60, 200, 350, 1500].map(async (gap) => {
    const { page, errors } = await open(size, false);
    await page.waitForSelector('main[data-live]', { timeout: 20000 }); await tapOn(page.locator(READY(true)).nth(2)); await page.waitForSelector('[data-at="industry"] .pk-row'); await wait(page, 1800);
    // ページの中の時計で押す（往復の遅れを入れない）
    await page.evaluate(async (gap) => { document.querySelectorAll('.pk-row')[1].click(); await new Promise((r) => setTimeout(r, gap)); [...document.querySelectorAll('.pk-beside button')].at(-1).click(); }, gap);
    await wait(page, 900); const name = await page.locator('.pk-job h1').textContent();
    await page.keyboard.press('Escape'); await wait(page, 1200);
    ok(`${gap}ms 後に次の業務を押して閉じると、画面の例が消える`, !(await page.locator('.pk-pane, .pk-iris').count()), await page.locator('.pk-pane').getAttribute('data-over').catch(() => ''));
    const row = page.locator('.pk-row').nth(0); await row.scrollIntoViewIfNeeded(); const r = await row.boundingBox(); await (await finger(page)).tap([r.x + r.width / 2, r.y + r.height / 2]); await wait(page, 1200);
    ok(`${gap}ms の後、業務の行を指で押すと開く`, await page.locator('main[data-open]').count() === 1 && await page.locator('.pk-pane:not([data-over])').count() === 1 && await page.locator('.pk-job h1').textContent() !== name);
    // 閉じてすぐ、同じ業務か別の業務を開き直す
    const again = [30, 50, 90, 200][[60, 200, 350, 1500].indexOf(gap)];
    for (const n of [1, 0]) {
      await page.evaluate(async ([ms, n]) => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await new Promise((r) => setTimeout(r, ms)); document.querySelectorAll('.pk-row')[n].click(); }, [again, n]); await wait(page, 1100);
      const seen = await page.evaluate(() => { const e = document.querySelector('.pk-pane'); return e ? `${getComputedStyle(e).opacity} ${e.dataset.over ?? ''}` : '無い'; });
      ok(`閉じて ${again}ms 後に${n ? '別' : '同じか前'}の業務を開くと、見える`, seen === '1 ', seen);
    }
    ok(`${gap}ms エラーは 0`, !errors.length, errors.join());
    await page.close();
  }));
  end();
}
async function flat() {
  const { ok, end } = sheet('3D の無い端末');
  await Promise.all(['390x844', '844x390', '1180x820', '1440x900'].map(async (size) => {
    const [width, height] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: width < 1200 }), errors = [], heavy = [];
    page.on('pageerror', (e) => errors.push(e.message)); page.on('request', (r) => { if (/\.glbz|sky-[^.]*\.js|engine/.test(r.url())) heavy.push(r.url().split('/').pop()); });
    await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { return /webgl/.test(kind) ? null : get.call(this, kind, ...a); }; });
    await page.goto(url); await page.waitForSelector(READY(true), { timeout: 20000, state: 'attached' }); await wait(page, 700);
    const f = await finger(page), b = await ball(page), first = await who(page);
    ok(`${size} スマホの版が、絵で出る`, await page.evaluate(() => { const e = document.querySelector('.pk-near'); return e.getBoundingClientRect().width > 100 && getComputedStyle(e).backgroundImage.includes('.webp'); }));
    await page.screenshot({ path: join(out, `flat-${size}.png`) });
    await f.swipe([b.x + b.R * 0.6, b.y], [b.x - b.R * 0.9, b.y + 6]); await wait(page, 900);
    ok(`${size} 払うと、次の業種`, await who(page) !== first, await who(page));
    await f.tap([b.x, b.y]); await wait(page, 1500); ok(`${size} 球を押すと、業種`, await at(page) === 'industry');
    await page.screenshot({ path: join(out, `flat-${size}-in.png`) });
    await tapOn(page.locator('.pk-row').first()); await page.waitForSelector('main[data-open] .res'); await wait(page, 900); await page.screenshot({ path: join(out, `flat-${size}-open.png`) });
    await page.locator('.pk-back').tap(); await wait(page, 700); await page.locator('.pk-back').tap(); await wait(page, 900);
    ok(`${size} 戻ると、入口`, await at(page) === 'sky'); ok(`${size} 3D を読まない・エラーは 0`, !heavy.length && !errors.length, [...heavy, ...errors].join());
    await page.close();
  }));
  end();
}
/** 惑星儀の版の CSS は、替わった後もページに残る。それが手のひらの版の部品に当たると、はじめから開いた姿とずれる */
async function swap() {
  const { ok, end } = sheet('途中で手のひらの版に替わる');
  const boxes = () => [...document.querySelectorAll('main.dxm *')].map((e) => { const r = e.getBoundingClientRect(); return [`${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''}`, ...[r.x, r.y, r.width, r.height].map(Math.round)].join(' '); });
  await Promise.all(['1366x768', '1440x810', '1920x1080'].map(async (size) => {
    const [width, height] = size.split('x').map(Number), looks = {};
    for (const late of [false, true]) {
      const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
      await page.addInitScript((late) => { window.dead = !late; window.live = []; const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...a) { if (!/webgl/.test(kind)) return get.call(this, kind, ...a); const gl = window.dead ? null : get.call(this, kind, ...a); if (gl) window.live.push(gl); return gl; }; }, late);
      await page.goto(url);
      if (late) { await page.waitForSelector('main.dxm-stage[data-ready]', { timeout: 20000 }); await wait(page, 600); await page.evaluate(() => { window.dead = true; for (const gl of window.live) gl.getExtension('WEBGL_lose_context')?.loseContext(); }); }
      await page.waitForSelector(`main.dxm-pocket ${READY(true)}`, { timeout: 20000 }); await wait(page, 1500);
      const sky = await page.evaluate(boxes); await page.screenshot({ path: join(out, `swap-${size}-${late ? 'late' : 'first'}.png`) });
      await tapOn(page.locator(READY(true)).first()); await page.waitForSelector('[data-at="industry"] .pk-row'); await wait(page, 900);
      looks[late] = [sky, await page.evaluate(boxes)];
      await page.close();
    }
    for (const [i, name] of ['入口', '業種'].entries()) { const [a, b] = [looks.false[i], looks.true[i]], off = a.map((x, k) => (x === b[k] ? '' : `${x} → ${b[k]}`)).filter(Boolean); ok(`${size} ${name}: 部品 ${a.length} 個が、はじめから開いた姿と同じ`, a.length > 100 && a.length === b.length && !off.length, `${off.length} 個｜${off.slice(0, 4).join(' / ')}`); }
  }));
  end();
}
async function fps() {
  const { ok, end } = sheet('コマ');
  for (const size of ['390x844', '1180x820', '844x390']) {
    const { page } = await open(size, false); await page.waitForSelector('main[data-live]', { timeout: 20000 }); await wait(page, 2500);
    const f = await finger(page), b = await ball(page), beat = async (what, ms, act) => { await page.evaluate((ms) => { window.beat = new Promise((done) => { const at = [], t0 = performance.now(), g = (t) => { at.push(t); if (t - t0 < ms) requestAnimationFrame(g); else { const d = at.slice(1).map((x, i) => x - at[i]); done({ max: Math.max(...d), slow: d.filter((x) => x > 20).length, n: d.length, fps: (d.length / (at.at(-1) - at[0])) * 1000 }); } }; requestAnimationFrame(g); }); }, ms); await act(); const r = await page.evaluate(() => window.beat); ok(`${size} ${what}: ${r.fps.toFixed(0)}fps・一番長いコマ ${r.max.toFixed(1)}ms・20ms 超 ${r.slow}/${r.n}`, r.slow <= 4); await wait(page, 700); };
    await beat('何もしない', 1000, async () => {});
    await beat('指で回す', 1200, () => f.swipe([b.x + b.R * 0.8, b.y], [b.x - b.R, b.y], 30, 10));
    await beat('業種へ入る', 1300, () => f.tap([b.x, b.y]));
    await beat('ページを送る', 900, () => f.swipe([b.x < 200 ? 200 : 200, 360], [200, 60], 24, 10));
    await page.evaluate(() => scrollTo(0, 0)); await wait(page, 300);
    await beat('画面が開く', 1300, () => tapOn(page.locator('.pk-row').nth(1)));
    await beat('画面を閉じる', 1000, () => tapOn(page.locator('.pk-back')));
    await beat('入口へ戻る', 1200, () => tapOn(page.locator('.pk-back')));
    await page.close();
  }
  end();
}

/** 業種の印（開発案件のある業種）。24 業種を 1 つずつ手前へ出し、印・札・読み上げがそろうか、印が字やボタンに、札がまとまりの名前に重ならないか */
async function marks(size) {
  const { page, errors } = await open(size, true), { ok, end } = sheet(`業種の印 ${size}`), bad = [];
  await page.waitForSelector('main[data-live]', { timeout: 20000 });
  await wait(page, 1500);
  let shown = 0, gap = 99;
  for (let k = 0; k < 24; k++) {
    const r = await page.evaluate(() => {
      const box = (e) => e.getBoundingClientRect(), on = (e) => getComputedStyle(e).visibility === 'visible' && Number(e.style.opacity || 1) > 0.02, i = Number(document.querySelector('.pk-who b').textContent) - 1, dev = [...document.querySelectorAll('.pk-orb')].flatMap((e, n) => (e.querySelector('.dxm-mark') ? [n] : []));
      const seen = [...document.querySelectorAll('.pk-marks > .dxm-mark')].filter(on), tag = document.querySelector('.pk-dial__tag > .dxm-tag'), hit = [];
      for (const m of seen) for (const q of ['.pk-ttl h1', '.pk-ttl p', '.pk-who h2', '.pk-who b', '.pk-gold', '.pk-line']) for (const e of document.querySelectorAll(q)) { const a = box(m), range = document.createRange(); range.selectNodeContents(e); for (const b of q.includes('ttl') ? range.getClientRects() : [box(e)]) if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) hit.push(`印 ${Number(m.dataset.i) + 1} × ${q}`); }
      return { i, dev, seen: seen.map((m) => Number(m.dataset.i)), front: seen.some((m) => Number(m.dataset.i) === i), size: Math.round(box(seen.find((m) => Number(m.dataset.i) === i) ?? document.body).width), tag: getComputedStyle(tag).visibility === 'visible', gap: box(tag).left - box(document.querySelector('.pk-dial > span')).right, told: document.querySelector('.pk-dial').getAttribute('aria-valuetext').includes('開発案件あり'), rows: [...document.querySelectorAll('.pk-orb')].flatMap((e, n) => (/開発案件あり/.test(e.getAttribute('aria-label')) ? [n] : [])), hit };
    });
    const dev = r.dev.includes(r.i);
    shown += r.front;
    if (r.dev.length !== 9 || r.rows.join() !== r.dev.join()) bad.push(`一覧の印 ${r.dev.length}・読み上げ ${r.rows.length}`);
    if (r.front !== dev || r.tag !== dev || r.told !== dev || (dev && r.size !== 34)) bad.push(`${r.i + 1} 番: 印 ${r.front}（${r.size}px）・札 ${r.tag}・読み上げ ${r.told}`);
    if (r.seen.some((n) => !r.dev.includes(n))) bad.push(`${r.i + 1} 番: 違う業種に印`);
    if (dev) { gap = Math.min(gap, r.gap); if (r.gap < 3) bad.push(`${r.i + 1} 番: 札 × まとまりの名前（${r.gap.toFixed(1)}px）`); }
    bad.push(...r.hit.map((h) => `${r.i + 1} 番: ${h}`));
    await page.locator('.pk-step[data-to=next]').evaluate((e) => e.click());
    await wait(page, 750);
  }
  ok(`手前の印 ${shown} つ・札とまとまりの名前の間 ${gap.toFixed(1)}px 以上`, !bad.length && !errors.length, [...new Set(bad), ...errors].join(' / '));
  end();
  await page.close();
}

const RUN = { marks, layout, contrast, touch, keys, quick, flat, swap, fps };
for (const x of runs) { const [what, size] = x.split(':'), t0 = Date.now(); await RUN[what](size); console.log(`  … ${x} ${Math.round((Date.now() - t0) / 1000)} 秒`); }
await browser.close();
process.exit(isBad() ? 1 : 0);
