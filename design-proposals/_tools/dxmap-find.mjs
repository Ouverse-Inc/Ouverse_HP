// /dx-map の「探す・うちもこれ・順番に見せる・相談へ渡す」を確かめる。使い方: node design-proposals/_tools/dxmap-find.mjs <url> <出力フォルダ> [words flow focus layout:1440x810 industry:1440x810 said:1440x810 head:1440x810 show:1440x810 covered:1000x760 contrast:1440x810 pace qr …]
//   words              引き方だけ（ブラウザを使わない）: 札の数と、開いた先の数・言い換え・2 語・0 件・同じ仕組み。お客さんが打ちそうな文は dxmap-find-asks.json（文・先頭 3 件に出るべき画面。探す仕組みを見ずに、画面の題と困りごとだけから作った。more は、言い換え find/ways.json を足した回に、別の担当が画面の題と困りごとだけから作った文。「未」はまだ出せない文で、出せるようになったら外す。first は、打って見て気づいた文で、出た画面の先頭がその中にあること）
//   flow               探す → 開く → 選ぶ → 並べ替え・外す・戻す → 順番に見せる → リンク → 相談。キーボードと、動きを減らす設定でも同じことができるか。打った言葉が住所にも端末にも残らないか
//   focus              押した釦が消えても・窓を縮めても・発表の間に Tab を回しても、焦点が外へ落ちないか。ブラウザの「戻る」で、探した一覧まで戻るか
//   layout:<大きさ>    一覧の場面で、切れ・はみ出し・重なり・語の途中の改行・小さい字・小さい押す所。写しも残す
//   industry:<大きさ>  24 業種の段で、困りごとの 1 行と、球・ほかの名前・目盛りとの重なり
//   said:<大きさ>      24 業種で「うちもこれ」に入れて閉じる・外して閉じると出る知らせが、業種の段の文字と押す所に重ならないか（いちばん長い題でも）
//   head:<大きさ>      3 つ選んだまま全部の業務を開き、題の帯の部品どうしの重なり
//   show:<大きさ>      159 画面を順番に見せて、紙・画面・結果の 3 拍で測る
//   covered:<大きさ>   盤が一覧を隠す幅で、一覧と画面のどちらか片方だけが見え、1 つずつ戻れるか
//   contrast:<大きさ>  文字と地の明るさの比（4.5 未満を出す）
//   pace               順番に見せる間のコマ落ち
//   qr                 A4 の 1 枚の QR を読み取って、行き先を確かめる（uv がある所だけ）
// 問題があれば終了コード 1
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeIndex } from '../../scripts/dxmap-index.mjs';
import { makeFinder } from '../../src/pages/dxmap/find/finder.ts';
import { asked, browser, fail, flush, isBad, measurePaper, measureScreen, only, out, ratios, report, url } from './dxmap-tour.mjs';

const runs = asked.length ? asked : ['words', 'flow', 'focus', ...['1440x810', '1280x720', '1920x1080'].flatMap((s) => [`layout:${s}`, `industry:${s}`, `said:${s}`, `head:${s}`, `show:${s}`]), 'layout:390x844', 'covered:1000x760', 'covered:390x844', 'contrast:1440x810', 'pace', 'qr'];
mkdirSync(out, { recursive: true });
const finder = makeFinder(await makeIndex()), wait = (page, ms) => page.waitForTimeout(ms);
const G3 = 'logistics.map,construction.payables,care.timeline', G8 = 'logistics.map,construction.payables,care.timeline,manufacturing.inspect,food.stock,common.attendance,construction.schedule,retail.forecast';

async function visit(size, { calm = true, go = '', at = '', fine = 1 } = {}) {
  const [width, height] = size.split('x').map(Number), small = width <= 900, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: fine, reducedMotion: calm ? 'reduce' : 'no-preference', isMobile: small, hasTouch: small }), errors = [];
  page.on('pageerror', (e) => errors.push(`エラー ${e.message}`));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(`${m.type()} ${m.text().slice(0, 160)}`); });
  await page.goto(url + (at || (go && `?go=${go}`)));
  if (!at) await page.waitForSelector(small ? 'main.dxm' : '[data-ready]', { timeout: 30000 });
  return { page, small, errors };
}
/** 1 つずつの確かめ */
function sheet(title) {
  const log = [];
  return { ok(what, good, more = '') { if (!good) fail(); log.push(`  ${good ? 'OK' : '✗'} ${what}${good ? '' : `｜${more}`}`); }, end() { console.log(`${title}\n${log.join('\n')}`); } };
}

function words() {
  const { ok, end } = sheet('引き方'), search = (t) => finder.search(t), ids = (t) => search(t)?.hits.map((h) => h.id) ?? [];
  ok('159 画面', finder.screens.length === 159, finder.screens.length);
  for (const p of finder.pains) { const a = search(p.name), n = a.hits.length + a.rest.length; ok(`札「${p.name}」は ${p.count} 画面で、押すと同じ数が出る`, p.count > 0 && n === p.count, n); }
  ok('全部の画面に、困りごとの札が付いている', finder.screens.every((s) => s.tags.length), finder.screens.filter((s) => !s.tags.length).map((s) => s.id).join());
  ok('全部の画面が、自分の題で 1 番目の組に入る', finder.screens.every((s) => ids(s.title).includes(s.id)), finder.screens.filter((s) => !ids(s.title).includes(s.id)).map((s) => s.title).join());
  ok('全部の画面が、自分の困りごとの文で見つかる', finder.screens.every((s) => ids(s.pain).includes(s.id)), finder.screens.filter((s) => !ids(s.pain).includes(s.id)).map((s) => s.pain).join());
  const two = search('運送 手書き');
  ok('「運送 手書き」は、運輸の業種だけ', two.hits.length > 0 && [...two.hits, ...two.rest].every((h) => h.id.startsWith('logistics.')), two.hits.map((h) => h.id).join());
  ok('「運送」は、業種 1 つを指す', search('運送').industry === 5, search('運送').industry);
  ok('かな・カナ・全角の違いを見ない', ids('ＦＡＸ').join() === ids('fax').join() && ids('ふぁっくす').length > 0);
  ok('文のままでも見つかる', (search('請求書を作るのに時間がかかって困っている')?.hits.length ?? 0) > 0);
  ok('無い言葉は 0 件', !ids('メタバース').length && !search('メタバース')?.rest.length);
  ok('近い言葉は、押すと見つかるものだけ', ['メタバース', '量子', '在庫管理ソフト', '予約アプリ', '日報くん'].every((t) => finder.suggest(t).every((w) => search(w)?.hits.length)));
  ok('空の言葉は、探さない', search('') === null && search(' 　') === null);
  const asks = JSON.parse(readFileSync(new URL('./dxmap-find-asks.json', import.meta.url), 'utf8')), top = (q) => ids(q).slice(0, 3), met = ([q, want]) => top(q).some((id) => want.split(' ').includes(id));
  const known = new Set(finder.screens.map((s) => s.id)), quiet = ([q]) => !ids(q).length, judge = (list, good) => ({ n: list.filter(good).length, lost: list.filter((a) => !good(a) && a.at(-1) !== '未'), won: list.filter((a) => good(a) && a.at(-1) === '未') });
  ok('文の組の番地は、どれもある画面', [...asks.find, ...asks.more].every(([, want]) => want.split(' ').every((id) => known.has(id))), asks.find.filter(([, want]) => !want.split(' ').every((id) => known.has(id))).map(([q]) => q).join());
  for (const [what, list, good] of [['文で打っても、出るべき画面が先頭 3 件に入る', asks.find, met], ['別の担当が作った文でも同じ', asks.more, met], ['中身の語が無い文は、無理に当てない', asks.none, quiet]]) {
    const { n, lost, won } = judge(list, good);
    ok(`${what}（${n}/${list.length}。${won.length ? `「未」を外せる: ${won.map(([q]) => q).join('・')}` : `残りは「未」`}）`, !lost.length, lost.map(([q]) => `${q} → ${top(q).join(' ')}`).join(' / '));
  }
  const strays = asks.first.filter(([q, want]) => !want.split(' ').includes(top(q)[0]) || (want.includes(' ') && !top(q).every((id) => want.split(' ').includes(id))));
  ok(`打って見て気づいた文も、合う画面が先（${asks.first.length - strays.length}/${asks.first.length}）`, !strays.length, strays.map(([q]) => `${q} → ${top(q).join(' ')}`).join(' / '));
  ok('「辞めた人」だけなら、担当者まかせの札', search('辞めた人').loose && search('辞めた人').about.join() === '担当者まかせ');
  const people = 'care.board utilities.timeline facility.map facility.board logistics.board manufacturing.board agriculture.board staffing.map'.split(' ');
  for (const q of ['足りない', 'いつも足りなくて困っている', '時間が足りない', '手が足りない', '人が足りない', '人手不足', '人材不足', '人手が足りなくて困っている', '若い人が入ってこない']) ok(`「${q}」は、予定・当番・人手の画面が先`, top(q).length === 3 && top(q).every((id) => people.includes(id)), top(q).join());
  ok('「ドライバーが足りない」は、配車が先', top('ドライバーが足りない')[0] === 'logistics.board', top('ドライバーが足りない').join());
  for (const q of ['材料が足りない', 'ねじが足りない', '在庫が足りない']) ok(`「${q}」は、物の不足のまま`, top(q).some((id) => /\.(stock|inspect|forecast)$/.test(id)) && !search(q).about.includes('担当者まかせ'), top(q).join());
  for (const [q, first, later] of [['写真を残したい', 'facility.capture', 'mining.map'], ['写真を撮って残したい', 'facility.capture', 'mining.map'], ['日報を手書きしている', 'construction.daily', 'facility.sheet']]) ok(`「${q}」は、言い換えだけの画面が、題に同じ言葉がある画面より後ろ`, ids(q).includes(first) && (!ids(q).includes(later) || ids(q).indexOf(first) < ids(q).indexOf(later)), ids(q).join());
  ok('「詳しい人がいない」は、人手の話にしない', !ids('ITに詳しい人がいない').length);
  ok('業種を名乗れば、その業種の画面が 3 枚は出る', ['採石場で、砕いた石があとどれだけあるか知りたい', 'うちは運送屋で、荷物の写真を残したい'].every((q) => search(q).hits.filter((h) => h.industry === search(q).industry).length >= 3));
  ok('「何から始めればいい」「AIを使いたい」は、困りごとの札と相談を見せる', ['何から始めればいい', 'AIを使いたい'].every((t) => search(t).vague && !search(t).rest.length));
  ok('名乗った業種の画面が先', ['うちは運送屋で配車が大変', '旅館です。チェックインでお待たせしてしまう'].every((t) => search(t).hits[0].industry === search(t).industry));
  const kinds = [...new Set(finder.screens.map((s) => s.kind))];
  ok('同じ仕組みは、業種の番号の順', kinds.every((k) => finder.sameKind(k).every((s, i, all) => !i || all[i - 1].industry <= s.industry)));
  end();
}

const boxed = (page) => page.evaluate(() => ({ go: localStorage.getItem('dxm.go'), all: JSON.stringify({ ...localStorage, ...sessionStorage }) + location.href + JSON.stringify(history.state) }));
const hits = (page) => page.locator('.dxm-lists .dxm-hit').evaluateAll((all) => all.map((e) => e.dataset.hit)), beat = (page) => page.evaluate(() => `${document.querySelector('.dxm-show__no b').textContent}${document.querySelector('.dxm-show__head [aria-current]').textContent}`);
async function flow() {
  const { ok, end } = sheet('一連'), focus = (page, q) => page.evaluate((q) => !!document.activeElement?.matches(q), q);
  for (const calm of [false, true]) {
    const w = calm ? '（動きを減らす・キーボードだけ）' : '', { page, errors } = await visit('1440x810', { calm }), rest = calm ? 250 : 1300;
    const press = async (q) => { const e = page.locator(q).first(); if (calm) { await e.focus(); await page.keyboard.press('Enter'); } else await e.click(); await wait(page, rest); };
    const sent = []; page.on('request', (r) => sent.push(`${r.method()} ${decodeURIComponent(r.url())} ${r.postData() ?? ''}`));
    await page.keyboard.press('Control+k'); await wait(page, rest);
    ok(`Ctrl+K で探す欄が開く${w}`, await focus(page, '.dxm-seek input') && await page.locator('.dxm-pains button').count() === finder.pains.length);
    await page.keyboard.type('運送 手書き'); await wait(page, rest);
    ok(`打つと、行が出る${w}`, (await hits(page)).length > 0 && (await hits(page)).every((h) => h.startsWith('logistics.')), await hits(page));
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForSelector('[data-open] .res'); await wait(page, rest);
    ok(`↓ と Enter で画面が開き、一覧が残る${w}`, await page.locator('.dxm-lists li[data-on]').count() === 1);
    await press('.dxm-take');
    ok(`「うちもこれ」で数の札が出る${w}`, await page.locator('.dxm-trip b').textContent() === '1' && await page.locator('.dxm-take').getAttribute('aria-pressed') === 'true');
    await page.locator('.dxm-hit').first().focus(); await page.keyboard.press('ArrowDown'); await wait(page, rest); await press('.dxm-take');
    const kept = await boxed(page), first = kept.go.split(',');
    ok(`端末には番地だけが残る${w}`, first.length === 2 && first.every((id) => finder.screen(id)), kept.go);
    ok(`打った言葉は、端末にも住所にも残らない${w}`, !/運送|手書き|%E9%81%8B/.test(kept.all), kept.all.slice(0, 200));
    await press('.dxm-kin');
    ok(`「ほかの業種で見る」に、同じ仕組みが並ぶ${w}`, await page.getAttribute('main', 'data-view') === 'same' && (await hits(page)).length > 1);
    await page.keyboard.press('Escape'); await wait(page, rest);
    ok(`Esc で、前の一覧に戻る${w}`, await page.getAttribute('main', 'data-view') === 'find');
    await press('.dxm-trip');
    ok(`数の札から、見せる順へ${w}`, (await hits(page)).join() === kept.go);
    await page.locator('.dxm-link', { hasText: '順番を変える' }).click(); await page.locator('.dxm-move button:not([disabled])').first().click();
    ok(`順番を変えられる${w}`, (await hits(page)).join() === [...first].reverse().join());
    await page.locator('.dxm-link', { hasText: '並べ替えを終える' }).click(); await page.locator('.dxm-drop').first().click();
    ok(`外せて、元に戻せる${w}`, (await hits(page)).length === 1 && (await page.locator('.dxm-said .dxm-link').click(), await wait(page, 200), (await hits(page)).length === 2));
    await page.locator('.dxm-link', { hasText: '全部外す' }).click(); await wait(page, 200);
    ok(`全部外すと、端末からも消える${w}`, (await boxed(page)).go === null && await page.locator('.dxm-lists .dxm-none').count() === 1);
    await page.keyboard.press('Control+z'); await wait(page, 200);
    ok(`Ctrl+Z で戻る${w}`, (await hits(page)).length === 2);
    ok(`打った言葉も選んだ画面も、外への通信に出ない${w}`, sent.length > 0 && sent.every((r) => r.startsWith('GET ') && !/運送|手書き|go=/.test(r) && !first.some((id) => r.includes(id))), sent.filter((r) => !/\.(js|css|woff2|webp|glbz|png)\b/.test(r)));
    // 順番に見せる
    await press('.dxm-lists .dxm-go'); await page.waitForSelector('.dxm-show .res'); await wait(page, 400);
    ok(`1 つめの紙から始まる${w}`, await beat(page) === '1今の紙' && await page.evaluate(() => document.querySelector('.dxm-show .dxm-lever').dataset.end === 'l' && !!document.querySelector('.dxm-show .dxm-paper .obj')) && await focus(page, '.dxm-show__next'), await beat(page));
    ok(`下のページは触れない${w}`, await page.evaluate(() => document.querySelector('main').inert));
    const seen = [];
    for (const k of ['PageDown', ' ', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(k); await wait(page, calm ? 250 : 1800); seen.push(`${await beat(page)}${await page.locator('.dxm-show .res .main').textContent()}`); }
    ok(`→・空白・PageDown で進み、← で戻る${w}`, seen[0].startsWith('1画面') && seen[1] === '1結果元に戻す' && seen[2].startsWith('2今の紙') && seen[3] === '1結果元に戻す', seen.join(' / '));
    await page.locator('.dxm-show .res .main').click(); await wait(page, calm ? 200 : 900); const undone = await beat(page); await page.locator('.dxm-show .res .main').click(); await wait(page, 300);
    ok(`画面の釦を直に押すと、拍が合わせて動く${w}`, undone === '1画面' && await beat(page) === '1結果', undone);
    await page.keyboard.press('b'); await wait(page, 100); const dark = await page.locator('.dxm-show__dark').count(); await page.keyboard.press('ArrowRight'); await wait(page, 200);
    ok(`b で幕。次のキーは、幕を開けるだけ${w}`, dark === 1 && !(await page.locator('.dxm-show__dark').count()) && await beat(page) === '1結果');
    await page.keyboard.press('Control+k'); await page.keyboard.press('Home'); await wait(page, calm ? 200 : 900); const home = await beat(page); await page.keyboard.press('ArrowLeft'); await wait(page, 200);
    ok(`Home で始めへ。始めの ← では何も起きない${w}`, home === '1今の紙' && await beat(page) === '1今の紙', home);
    await page.keyboard.press('Escape'); await wait(page, 200);
    ok(`Esc で並びに戻り、焦点も戻る${w}`, !(await page.locator('.dxm-show').count()) && await page.getAttribute('main', 'data-view') === 'mine' && await focus(page, '.dxm-lists .dxm-go'));
    for (let i = 0; i < 6; i++) { if (!i) { await page.locator('.dxm-lists .dxm-go').click(); await page.waitForSelector('.dxm-show .res'); } await wait(page, 300); await page.locator('.dxm-show__next').click(); }
    await wait(page, 200);
    ok(`「次へ」だけで最後まで行くと、並びに戻る${w}`, !(await page.locator('.dxm-show').count()) && await page.getAttribute('main', 'data-view') === 'mine');
    const to = await page.locator('.dxm-acts .dxm-cta').getAttribute('href'), a4 = await page.locator('.dxm-acts a.dxm-line').getAttribute('href'), now = (await boxed(page)).go;
    ok(`相談と A4 へ渡すのは、番地だけ${w}`, to === `/contact?go=${now}` && a4 === `/dx-map?sheet&go=${now}`, `${to} ${a4}`);
    if (!calm) {
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.locator('.dxm-acts button.dxm-line').click(); await wait(page, 200);
      const link = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => e.message);
      ok('リンクを写せる', link === `${new URL(url).origin}/dx-map?go=${now}`, link);
    }
    await page.locator('.dxm-acts .dxm-cta').click(); await page.waitForSelector('.consult');
    const draft = page.locator('.consult textarea'), before = await draft.inputValue();
    ok(`相談のページに、画面の名前が並ぶ${w}`, await page.locator('.consult li').count() === 2 && now.split(',').every((id) => before.includes(finder.screen(id).title)), before);
    ok(`エラーが出ない${w}`, !errors.length, errors.join());
    await page.close();
  }
  { // 相談の区画
    const { page, errors } = await visit('1440x810', { at: `/../contact?go=${G3}` }), draft = page.locator('.consult textarea');
    await page.waitForSelector('.consult'); await wait(page, 300);
    await draft.focus(); await page.keyboard.press('Meta+ArrowDown'); await page.keyboard.type('来年の春までに');
    await page.locator('.consult li button').nth(1).click();
    ok('外すと、画面の行だけが替わり、書き足した文は残る', !(await draft.inputValue()).includes(finder.screen('construction.payables').title) && (await draft.inputValue()).includes('来年の春までに'));
    await page.locator('.consult').getByText('元に戻す').click();
    ok('元に戻せる', await page.locator('.consult li').count() === 3);
    ok('メールの文に、下書きが入る', decodeURIComponent(await page.locator('.consult a[href^="mailto:"]').getAttribute('href')).includes('来年の春までに'));
    ok('エラーが出ない（相談）', !errors.length, errors.join());
    await page.goto(new URL('/contact', url).href); await wait(page, 600);
    ok('印の無い /contact には、区画が出ない', !(await page.locator('.consult').count()));
    await page.close();
  }
  { // もらったリンク
    const { page } = await visit('1440x810', { go: `${G8},food.board,nothing.here,<b>` });
    await page.waitForSelector('.dxm-hit');
    ok('もらったリンクは 8 つまで。無い番地は捨てる', (await hits(page)).join() === G8, (await hits(page)).join());
    ok('触るまでは、自分の並びを上書きしない', (await boxed(page)).go === null);
    await page.locator('.dxm-drop').first().click(); await wait(page, 100);
    ok('触ると自分の並びになり、住所の印が外れる', (await boxed(page)).go === G8.split(',').slice(1).join() && !page.url().includes('go='), page.url());
    await page.close();
  }
  end();
}

async function focusRun() {
  const { ok, end } = sheet('焦点と「戻る」'), on = (page) => page.evaluate(() => { const e = document.activeElement; return `${e.tagName}.${e.className}｜${e.getAttribute('aria-label') ?? e.textContent.slice(0, 20)}`; }), lands = (page, sel) => page.evaluate((sel) => !!document.activeElement?.matches(sel), sel);
  for (const calm of [false, true]) {
    const w = calm ? '（動きを減らす）' : '', { page, errors } = await visit('1440x810', { calm, go: G3 }), key = async (k, ms = 200) => { await page.keyboard.press(k); await wait(page, ms); };
    await page.waitForSelector('.dxm-drop');
    await page.locator('.dxm-drop').nth(1).focus(); await key('Enter');
    ok(`外すと、次の行の「外す」へ移る${w}`, await page.evaluate(() => document.activeElement === document.querySelectorAll('.dxm-drop')[1]) && (await hits(page)).length === 2, await on(page));
    await key('Enter');
    ok(`最後の行を外すと、前の行へ移る${w}`, await page.evaluate(() => document.activeElement === document.querySelector('.dxm-drop')) && (await hits(page)).length === 1, await on(page));
    await key('Enter');
    ok(`全部無くなると、「元に戻す」の釦へ移る${w}`, await lands(page, '.dxm-none button'), await on(page));
    await key('Enter');
    ok(`元に戻すと、並びへ移る${w}`, await lands(page, '.dxm-lists button') && (await hits(page)).length === 1, await on(page));
    await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z'); await wait(page, 200);
    await page.locator('.dxm-drop').first().click(); await wait(page, 200); await page.locator('.dxm-said .dxm-link').focus(); await key('Enter');
    ok(`知らせの「元に戻す」を押すと、並びへ移る${w}`, await lands(page, '.dxm-lists button') && (await hits(page)).length === 3, await on(page));
    await page.locator('.dxm-link', { hasText: '順番を変える' }).click(); await page.locator('.dxm-move button').nth(1).focus(); await key('Enter'); await key('Enter');
    ok(`いちばん後ろまで送っても、同じ行に残る${w}`, await page.evaluate(() => !!document.activeElement.closest('.dxm-rows > li:last-child .dxm-move')), await on(page));
    await page.locator('.dxm-link', { hasText: '並べ替えを終える' }).click();
    // 発表の間は、Tab で外へ出ない
    await page.locator('.dxm-lists .dxm-go').click(); await page.waitForSelector('.dxm-show .res'); await wait(page, 500);
    for (const k of ['Tab', 'Shift+Tab']) {
      const seen = new Set(), out = [];
      for (let i = 0; i < 40; i++) { await page.keyboard.press(k); const [inside, name] = await page.evaluate(() => [!!document.activeElement.closest('.dxm-show'), document.activeElement.textContent.slice(0, 12)]); seen.add(name); if (!inside) out.push(i); }
      ok(`発表の間、${k} を 40 回押しても外へ出ず、ひと回りする${w}`, !out.length && seen.size > 6, `外 ${out.join()} 種類 ${seen.size}`);
    }
    await key('Escape', 400);
    // 窓を縮める
    await page.locator('.dxm-hit').first().click(); await page.waitForSelector('[data-open] .res'); await wait(page, 600);
    await page.setViewportSize({ width: 1000, height: 760 }); await wait(page, 500);
    ok(`画面を開いたまま窓を縮めると、盤へ移る${w}`, await lands(page, '.dxm-panel *'), await on(page));
    await page.setViewportSize({ width: 1440, height: 810 }); await wait(page, 300);
    // 探した一覧まで戻る
    await key('Control+k', 400); await page.keyboard.type('配車'); await wait(page, 400);
    const list = (await hits(page)).join();
    await page.keyboard.press('ArrowDown'); await key('Enter', 1200); await page.waitForSelector('[data-open] .res');
    const title = () => page.evaluate(() => [...document.querySelectorAll('.dxm-lists .dxm-hit')].find((e) => e.getAttribute('aria-current'))?.dataset.hit), first = await title();
    await page.locator('.dxm-panel .res .main').click(); await wait(page, 1500); await page.locator('.dxm-panel .res .next, .dxm-panel [class*=next] button, .dxm-panel button[class*=next]').first().click(); await wait(page, 1200);
    const second = await page.evaluate(() => document.querySelector('.dxm-panel h2')?.textContent);
    await page.locator('.dxm-trip').click(); await wait(page, 500);
    ok(`「うちもこれ」を開く${w}`, await page.getAttribute('main', 'data-view') === 'mine');
    await page.goBack(); await wait(page, 1200);
    ok(`ブラウザで戻ると、探した一覧と言葉まで戻る${w}`, await page.getAttribute('main', 'data-view') === 'find' && (await hits(page)).join() === list && await page.locator('.dxm-seek input').inputValue() === '配車' && await title() === first, `${await page.getAttribute('main', 'data-view')} ${await title()} ${first}`);
    await page.goForward(); await wait(page, 1200);
    ok(`進むと、次の業務の画面${w}`, await page.evaluate(() => document.querySelector('.dxm-panel h2')?.textContent) === second && await page.getAttribute('main', 'data-view') === 'find', second);
    ok(`打った言葉は、履歴にも書かない${w}`, !/配車/.test(await page.evaluate(() => JSON.stringify(history.state))));
    // 読み直して控えが消えた後に、別の言葉で探してから戻る・進む。いまの一覧を、前の画面に付けない
    const search = async (text) => { await key('Control+k', 400); await page.keyboard.type(text); await wait(page, 400); await page.keyboard.press('ArrowDown'); await key('Enter', 1200); }, onlyScreen = async (h2) => await page.getAttribute('main', 'data-view') === 'screen' && !(await hits(page)).length && await page.locator('.dxm-seek input').inputValue() === '' && await page.evaluate(() => document.querySelector('.dxm-panel h2')?.textContent) === h2;
    await page.goBack(); await wait(page, 1200);
    const older = await page.evaluate(() => document.querySelector('.dxm-panel h2')?.textContent);
    await page.goForward(); await wait(page, 600); await page.reload(); await page.waitForSelector('[data-ready]'); await wait(page, 600);
    await search('在庫');
    const both = await page.getAttribute('main', 'data-view') === 'find' && (await hits(page)).length > 1;
    await page.goBack(); await wait(page, 1400);
    ok(`読み直した後に別の言葉で探して戻ると、画面だけに戻る${w}`, both && await onlyScreen(older), `${older} ${await page.getAttribute('main', 'data-view')} ${(await hits(page)).length}`);
    await search('在庫');
    await page.goForward(); await wait(page, 1400);
    ok(`進んでも、画面だけになる${w}`, await onlyScreen(second), `${second} ${await page.getAttribute('main', 'data-view')} ${(await hits(page)).length}`);
    if (!calm) await page.screenshot({ path: join(out, 'back-after-reload.jpg'), type: 'jpeg', quality: 80 });
    ok(`エラーが出ない${w}`, !errors.length, errors.join());
    await page.close();
  }
  end();
}

/** ページの中で動く。画面の例と紙の中身（もう測ってある）を除いた、部品の字を測る */
function measure(root) {
  const bad = [], small = innerWidth <= 900, min = innerHeight >= 1080 ? 16 : 12, SKIP = '.res, .dxm-paper, .sr, .sr-only, .dxm-labels, .dxm-title, .dxm-seek input, script, style', g = document.createRange(), cuts = new Intl.Segmenter('ja', { granularity: 'word' }), texts = [], base = document.querySelector(root);
  const seen = (e) => { for (let x = e; x && x !== document.documentElement; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } return true; };
  /** 切り取る親と、送って読む親 */
  const frame = (e) => { let b = [-1e9, -1e9, 1e9, 1e9], rolls = null; for (let x = e; x && x !== document.body; x = x.parentElement) { const { overflowX: ox, overflowY: oy } = getComputedStyle(x); if (/auto|scroll/.test(oy) && x.scrollHeight > x.clientHeight + 1) rolls ??= x; if (/hidden|clip|auto|scroll/.test(ox + oy)) { const r = x.getBoundingClientRect(); b = [Math.max(b[0], r.left), Math.max(b[1], r.top), Math.min(b[2], r.right), Math.min(b[3], r.bottom)]; } } return { b, rolls }; };
  const walk = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode, t = n.data.trim(), e = n.parentElement;
    if (!t || e.closest(SKIP) || !seen(e)) continue;
    g.selectNodeContents(n);
    const size = parseFloat(getComputedStyle(e).fontSize), name = `「${t.slice(0, 14)}」`, { b, rolls } = frame(e);
    let lines = [...g.getClientRects()].filter((r) => r.width > 0.5);
    if (rolls) lines = lines.filter((r) => r.top >= b[1] - 2 && r.bottom <= b[3] + 2);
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
      for (let i = 0; i < n.length; i++) { g.setStart(n, i); g.setEnd(n, i + 1); const r = g.getBoundingClientRect(); if (!r.width) continue; if (y !== null && r.top > y + r.height * 0.5 && (!starts.has(i) || /[、。・）」ーゃゅょっをがはにのでと]/.test(n.data[i]))) bad.push(`改行が悪い「${n.data.slice(Math.max(0, i - 5), i)}/${n.data.slice(i, i + 5)}」`); y = r.top; }
    }
  }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i], b = texts[j]; if (a.e !== b.e && a.l < b.r - 1 && a.r > b.l + 1 && a.a < b.b - 1.5 && a.b > b.a + 1.5) bad.push(`重なり${a.t}×${b.t}`); }
  // 説明の帯の下線の文字は 2 つ重なるので、広い画面では 24px 以上とする
  const keys = [...base.querySelectorAll('a, button')].filter((e) => !e.closest('.res, .dxm-paper, .dxm-lever, .dxm-labels, .dxm-rail, .dxm-scale') && seen(e));
  for (const e of keys) { const r = e.getBoundingClientRect(), after = getComputedStyle(e, '::after'), h = Math.max(r.height, after.content !== 'none' && after.position === 'absolute' ? parseFloat(after.height) || 0 : 0); if (r.width && h < (!small && e.matches('.dxm-more') ? 24 : 43.5)) bad.push(`押す所が低い ${Math.round(h)}「${(e.textContent || e.ariaLabel).trim().slice(0, 10)}」`); }
  if (document.documentElement.scrollWidth > innerWidth) bad.push(`横にはみ出す ${document.documentElement.scrollWidth}`);
  return [...new Set(bad)];
}
/** 一覧の場面。fn が場面まで進める */
const type = (text) => async (page, small) => { await page.locator('.dxm-seek input').click(); await page.keyboard.type(text); await wait(page, 500); if (await page.locator('.dxm-seek input').inputValue() !== text) report(text, ['打った字が、欄に入らない']); if (small) await page.evaluate(() => scrollTo(0, 0)); };
const SCENES = {
  札: { act: type('') }, 二重入力: { act: type('二重入力') }, 運送: { act: type('運送') }, ハンコ: { act: type('ハンコ') }, '0件': { act: type('メタバース') }, 近い言葉: { act: type('量子計算の見積') },
  '1つ': { go: 'logistics.map' }, '3つ': { go: G3 }, '8つ': { go: G8 }, 並べ替え: { go: G8, act: (page) => page.locator('.dxm-link', { hasText: '順番を変える' }).click() }, 外した: { go: G8, act: (page) => page.locator('.dxm-drop').nth(2).click() }, 空: { go: 'logistics.map', act: (page) => page.locator('.dxm-link', { hasText: '全部外す' }).click() },
  '8つと画面': { go: G8, act: async (page) => { await page.locator('.dxm-hit').nth(4).click(); await page.waitForSelector('[data-open] .res'); } },
  選んだ: { go: G3, act: async (page) => { await page.locator('.dxm-hit').nth(1).click(); await page.waitForSelector('[data-open] .res'); await page.locator('.dxm-take').evaluate((e) => e.click()); } },
};
async function layout(size) {
  const shots = join(out, size);
  mkdirSync(shots, { recursive: true });
  const look = async (page, name) => { await wait(page, 350); report(name, await page.evaluate(measure, 'main')); await page.screenshot({ path: join(shots, `${name}.jpg`), type: 'jpeg', quality: 85 }); }, queue = Object.entries(SCENES).filter(([name]) => name.includes(only));
  let n = queue.length;
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) { const [name, { go, act }] = queue.shift(), { page, small, errors } = await visit(size, { go }); if (go) await page.waitForSelector('.dxm-hit'); await act?.(page, small); await look(page, name); report(name, errors); await page.close(); } }));
  // 同じ仕組みを、全部の種類で
  const kinds = [...new Map(finder.screens.filter((s) => s.industry >= 0).map((s) => [s.kind, s.id]))].filter(([k]) => k.includes(only));
  for (let i = 0; i < kinds.length; i += 8) {
    const { page, small, errors } = await visit(size, { go: kinds.slice(i, i + 8).map(([, id]) => id).join() });
    for (const [kind, id] of kinds.slice(i, i + 8)) {
      await page.waitForSelector(`[data-hit='${id}']`); await page.locator(`[data-hit='${id}']`).evaluate((e) => e.click()); await page.waitForSelector('[data-open] .res'); await wait(page, 200);
      if (!(await page.locator('.dxm-kin').count())) continue;
      n++;
      await page.locator('.dxm-kin').evaluate((e) => e.click()); await page.waitForSelector('[data-view="same"]'); await look(page, `同じ仕組み-${kind}`);
      await page.keyboard.press('Escape'); await page.waitForSelector('[data-view="mine"]');
      if (parseInt(size) < 1200) { await page.keyboard.press('Escape'); await page.waitForSelector('[data-view="mine"]:not([data-open])'); }
    }
    report(`同じ仕組み ${i}`, errors);
    await page.close();
  }
  flush(`一覧の置き方 ${size}（${n} 場面）`);
}

async function covered(size) {
  const { ok, end } = sheet(`一覧と画面を片方ずつ ${size}`);
  for (const calm of [true, false]) {
    const w = calm ? '（動きを減らす）' : '', { page, small, errors } = await visit(size, { go: G3, calm }), rest = calm ? 250 : 1200;
    /** いま見えているもの */
    const seen = async () => { await wait(page, rest); return page.evaluate(() => { const on = (q) => [...document.querySelectorAll(q)].some((e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true })), m = document.querySelector('main'); return `${m.dataset.view}${on('.dxm-hit') ? ' 一覧' : ''}${on('[data-open] .res') ? ' 画面' : ''}${document.activeElement && document.activeElement !== document.body && document.activeElement.checkVisibility({ visibilityProperty: true }) ? '' : ' 焦点なし'}`; }); };
    const step = async (what, want, act) => { await act(); const now = await seen(); ok(`${what}${w}`, now === want, now); }, esc = () => page.keyboard.press('Escape');
    await page.waitForSelector('.dxm-hit');
    await step('並びの行から、画面だけになる', 'mine 画面', () => page.locator('.dxm-hit').nth(1).click());
    await step('「同じ仕組み」を押すと、一覧だけになる', 'same 一覧', () => page.locator('.dxm-kin').click());
    await step('そこから、別の業種の画面へ', 'same 画面', () => page.locator('.dxm-hit').nth(2).click());
    await step('戻ると、同じ仕組みの一覧', 'same 一覧', esc);
    await step('もう一度戻ると、元の画面', 'mine 画面', esc);
    await step('もう一度戻ると、元の並び', 'mine 一覧', esc);
    if (!small) {
      await step('画面を開いて', 'mine 画面', () => page.locator('.dxm-hit').first().click());
      await step('Ctrl+K で、探す場面だけになる', 'find', () => page.keyboard.press('Control+k'));
      ok(`探す欄に打てる${w}`, await page.evaluate(() => document.activeElement?.matches('.dxm-seek input')));
      await page.keyboard.type('配車'); await step('打つと、行が出る', 'find 一覧', () => {});
      await step('行から、画面だけになる', 'find 画面', () => page.locator('.dxm-hit').first().click());
      await step('探す場面から開いた後も、Ctrl+K で探し直せる', 'find', () => page.keyboard.press('Control+k'));
      ok(`また探す欄に打てる${w}`, await page.evaluate(() => document.activeElement?.matches('.dxm-seek input')));
    }
    await page.goto(url); await page.waitForSelector(small ? '.dxm-row' : '[data-ready]');
    if (small) await page.locator('.dxm-row').first().click(); else await page.locator('.dxm-rail button').first().click();
    await wait(page, rest);
    await step('業務から開いた画面で「うちもこれ」', 'screen 画面', async () => { if (small) await page.locator('.dxm-row[data-lit]').first().click(); else await page.locator('.dxm-job[data-lit]').first().click(); await page.waitForSelector('[data-open] .res'); await wait(page, 300); await page.locator('.dxm-take').click(); });
    await step('数の札を押すと、並びだけになる', 'mine 一覧', () => page.locator(small ? '.dxm-bar .dxm-btn:last-child' : '.dxm-trip').click());
    ok(`エラーが無い${w}`, !errors.length, errors.join());
    await page.close();
  }
  end();
}

/** 24 業種を 4 つのページで回る */
const industries = (size, go, fn) => Promise.all([0, 1, 2, 3].map(async (k) => {
  const [width, height] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
  page.on('pageerror', (e) => report(`業種 ${k}`, [`エラー ${e.message}`]));
  if (go) await page.addInitScript((go) => localStorage.setItem('dxm.go', go), go);
  await page.goto(url); await page.waitForSelector('[data-ready]');
  for (let i = k; i < 24; i += 4) {
    const row = page.locator('.dxm-rail button').nth(i), name = (await row.innerText()).replace(/\s+/g, '');
    await row.click(); await page.waitForSelector('.dxm-job[data-lit]'); await page.mouse.move(700, 100); await wait(page, 600); await page.evaluate(() => document.activeElement.blur()); await wait(page, 300);
    if (name.includes(only)) await fn(page, name);
    await page.keyboard.press('Escape'); await page.waitForSelector('[data-view="sky"]'); await wait(page, 300);
  }
  await page.close();
}));
async function pains(size) {
  let n = 0;
  await industries(size, '', async (page, name) => {
    const [count, bad] = await page.evaluate(() => {
      const d = {}, rects = (e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()]; }, jobs = [...document.querySelectorAll('.dxm-job')], bar = document.querySelector('.dxm-scale h2').getBoundingClientRect().top, out = [];
      document.querySelector('.dxm-stage').dispatchEvent(new CustomEvent('dxmap:measure', { detail: d }));
      const lines = jobs.map((j) => j.querySelector('.dxm-pain'));
      lines.forEach((p, i) => { if (p) for (const r of rects(p)) {
        const t = `「${p.textContent}」`;
        if (r.left < 8 || r.right > innerWidth - 8) out.push(`画面の外${t}`);
        if (r.bottom > bar) out.push(`目盛りにかかる${t}`);
        d.balls.forEach((b, k) => { if (Math.hypot(Math.max(r.left - b.x, 0, b.x - r.right), Math.max(r.top + 3 - b.y, 0, b.y - r.bottom + 3)) - b.r < 2) out.push(`球 ${k + 1} にかかる${t}`); });
        jobs.forEach((q, k) => { if (k !== i) for (const s of [...q.children].filter((c) => !c.matches('.dxm-tip')).flatMap(rects)) if (r.left < s.right && r.right > s.left && r.top < s.bottom - 2 && r.bottom - 2 > s.top) out.push(`名前 ${k + 1} と重なる${t}`); });
      } });
      return [lines.filter(Boolean).length, out];
    });
    n += count;
    report(name, [...bad, ...(count ? [] : ['困りごとの行が無い'])]);
  });
  flush(`業種の段の困りごと ${size}（${n} 行）`);
}
async function saidRun(size) {
  const long = finder.screens.map((s) => s.title).sort((a, b) => b.length - a.length)[0];
  await industries(size, '', async (page, name) => {
    const bad = [];
    for (const [what, text] of [['入れました', `「${long}」を、3つめに入れました`], ['外しました', `「${long}」を外しました`]]) {
      await page.locator('.dxm-job').first().evaluate((e) => e.click()); await page.waitForSelector('[data-open] .dxm-take'); await wait(page, 250);
      await page.locator('.dxm-take').evaluate((e) => e.click()); await wait(page, 60); await page.locator('.dxm-panel .dxm-close').evaluate((e) => e.click());
      await page.waitForFunction(() => !document.querySelector('[data-open]')); await wait(page, 450);
      bad.push(...await page.evaluate(([what, text]) => {
        const box = document.querySelector('.dxm-said'), p = box.querySelector('p'), out = [], g = document.createRange(), walk = document.createTreeWalker(document.querySelector('.dxm-stage'), NodeFilter.SHOW_TEXT);
        if (!('on' in box.dataset) || !p?.textContent.includes(what)) return [`知らせが出ていない（${what}）`];
        const seen = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.3) return false; } return true; };
        const others = []; while (walk.nextNode()) { const n = walk.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest('.sr-only, .dxm-tip, [data-gone], .dxm-title, .dxm-scale button span, .dxm-said') || !seen(e)) continue; g.selectNodeContents(n); for (const r of g.getClientRects()) if (r.width > 1) { const m = (r.top + r.bottom) / 2, half = parseFloat(getComputedStyle(e).fontSize) * 0.46; others.push([n.data.trim().slice(0, 14), { left: r.left, right: r.right, top: m - half, bottom: m + half }]); } }
        for (const b of document.querySelectorAll('.dxm-stage button, .dxm-stage a')) if (!b.matches('.dxm-label') && !b.closest('.dxm-said, .dxm-panel') && seen(b)) others.push([`押す所 ${b.textContent.trim().slice(0, 10) || b.getAttribute('aria-label')}`, b.getBoundingClientRect()]);
        for (const t of [null, text]) {
          if (t) { const copy = p.cloneNode(); copy.textContent = t; p.hidden = true; p.after(copy); } // React の持つ文は書き換えない
          const r = box.getBoundingClientRect();
          if (r.left < 8 || r.right > innerWidth - 8 || r.top < 4) out.push('画面の外');
          for (const [w, o] of others) if (r.left < o.right + 4 && r.right > o.left - 4 && r.top < o.bottom + 4 && r.bottom > o.top - 4) out.push(`知らせ（${what}）が「${w}」に重なる`);
        }
        p.nextSibling.remove(); p.hidden = false;
        return [...new Set(out)];
      }, [what, text]));
    }
    report(name, bad);
  });
  flush(`業種の段の知らせ ${size}`);
}
async function head(size) {
  let n = 0, near = 999;
  await industries(size, G3, async (page, name) => {
    for (let j = 0; j < await page.locator('.dxm-job').count(); j++) {
      if (!(await page.locator('.dxm-job').nth(j).getAttribute('data-lit').then((x) => x !== null))) continue;
      await page.locator('.dxm-job').nth(j).evaluate((e) => e.click()); await page.waitForSelector('[data-open] .res'); await wait(page, 160);
      const [least, bad] = await page.evaluate(() => {
        // 隣り合う切り替えの間（2px）は、同じ組なので数えない
        const group = (e) => e.closest('[role=group]') ?? e, inks = [...document.querySelectorAll('.dxm-tools > *, .dxm-screen__head > :not([role=group]), .dxm-screen__head [role=group] button')].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 2), bad = [];
        let least = 999;
        for (const a of inks) for (const b of inks) { const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(); if (a === b || p.left > q.left || group(a) === group(b) || p.top > q.bottom || q.top > p.bottom) continue; least = Math.min(least, q.left - p.right); if (q.left - p.right < 4) bad.push(`近い ${Math.round(q.left - p.right)}「${a.textContent.trim().slice(0, 10)}」「${(b.textContent || b.ariaLabel).trim().slice(0, 10)}」`); }
        return [least, bad];
      });
      n++; near = Math.min(near, least);
      report(`${name} ${j + 1}`, bad);
      await page.keyboard.press('Escape'); await page.waitForSelector('[data-view="industry"]');
    }
  });
  flush(`題の帯 ${size}（${n} 業務・一番近い所 ${Math.round(near)}px）`);
}

async function present(size) {
  const shots = join(out, `show-${size}`), groups = [], ids = finder.screens.map((s) => s.id).filter((id) => id.includes(only));
  mkdirSync(shots, { recursive: true });
  for (let i = 0; i < ids.length; i += 8) groups.push(ids.slice(i, i + 8));
  // 4 つまでは題を全部並べるので、長い題の組も見る
  if (!only) groups.push([...finder.screens].sort((a, b) => b.title.length - a.title.length).slice(0, 4).map((s) => s.id), [ids[0]]);
  let n = 0;
  await Promise.all([1, 2, 3, 4].map(async () => {
    while (groups.length) {
      const set = groups.shift(), { page, errors } = await visit(size, { go: set.join() });
      await page.waitForSelector('.dxm-lists .dxm-go'); await page.locator('.dxm-lists .dxm-go').click(); await page.waitForSelector('.dxm-show .res'); await wait(page, 500);
      for (const [i, id] of set.entries()) {
        const face = async (name, more, shot) => { report(`${id} ${name}`, [...await page.evaluate(measure, '.dxm-show'), ...await page.evaluate(more, '.dxm-show')]); await page.screenshot({ path: join(shots, `${id}-${shot}.jpg`), type: 'jpeg', quality: 80 }); };
        if (i) { await page.keyboard.press('ArrowRight'); }
        await page.waitForFunction((i) => document.querySelector('.dxm-show__no b').textContent === String(i + 1) && document.querySelector('.dxm-lever')?.dataset.end === 'l' && document.querySelector('.dxm-paper .obj'), i, { timeout: 8000 }).catch(() => report(id, ['紙が出ない'])); await wait(page, 120);
        await face('紙', measurePaper, 1);
        await page.keyboard.press('ArrowRight'); await wait(page, 200); await face('画面', measureScreen, 2);
        await page.keyboard.press('ArrowRight'); await wait(page, 300); await page.evaluate(() => document.querySelector('.res').classList.remove('was-on', 'spot')); await wait(page, 250); await face('結果', measureScreen, 3);
        if (await page.locator('.res .main').textContent() !== '元に戻す') report(id, ['結果になっていない']);
        n++; report(id, errors.splice(0));
      }
      await page.close();
    }
  }));
  flush(`順番に見せる ${size}（${n} 画面 × 3 拍）`);
}

async function contrast(size) {
  let least = 99, n = 0;
  const look = async (page, name, root) => { const all = (await ratios(page, root, false)).filter(([t]) => t); n += all.length; for (const [t, r] of all) { least = Math.min(least, r); if (r < 4.5) report(name, [`${r.toFixed(2)}「${t}」`]); } };
  for (const [name, { go, act }] of Object.entries(SCENES).filter(([k]) => k.includes(only))) { const { page, small } = await visit(size, { go }); if (go) await page.waitForSelector('.dxm-hit'); await act?.(page, small); await wait(page, 500); await look(page, name, !small ? '.dxm-side' : await page.locator('.dxm-list').count() ? '.dxm-list' : '.dxm-bar'); if (!small) await look(page, name, '.dxm-tools'); await page.close(); }
  if (!/^\d{3}x/.test(size)) {
    const { page } = await visit(size, { go: G3 }); await page.waitForSelector('.dxm-lists .dxm-go'); await page.locator('.dxm-lists .dxm-go').click(); await page.waitForSelector('.dxm-show .res'); await wait(page, 500);
    for (let i = 0; i < 9; i++) { if (i) { await page.keyboard.press('ArrowRight'); await wait(page, 500); } for (const q of ['.dxm-show__talk', '.dxm-show__head', '.dxm-show__run', '.dxm-show__next', '.dxm-show__back']) await look(page, `見せる ${i + 1}`, q); }
    await page.close();
  }
  { const { page } = await visit(size, { at: `/../contact?go=${G3}` }); await page.waitForSelector('.consult'); await wait(page, 600); await look(page, '相談', '.consult'); await page.close(); }
  flush(`明るさの比 ${size}（${n} か所・一番低い ${least.toFixed(2)}）`);
}

async function pace() {
  const log = [];
  for (const size of ['1440x810', '1920x1080']) {
    const { page } = await visit(size, { calm: false, go: 'logistics.board,construction.payables,construction.cost' });
    await page.waitForSelector('.dxm-lists .dxm-go'); await wait(page, 1500); await page.locator('.dxm-lists .dxm-go').click(); await page.waitForSelector('.dxm-show .res'); await wait(page, 1500);
    for (const what of ['紙 → 画面', '画面 → 結果', '次の画面の紙', '紙 → 画面 2', '画面 → 結果 2', '次の画面の紙 2']) {
      const r = await page.evaluate(async () => { const at = []; let on = true; const f = (t) => { at.push(t); if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise((x) => setTimeout(x, 120)); document.querySelector('.dxm-show__next').click(); await new Promise((x) => setTimeout(x, 1500)); on = false; const d = at.slice(1).map((t, i) => t - at[i]); return { max: Math.max(...d), slow: d.filter((x) => x > 20).length, n: d.length }; });
      // 替わるコマの 1 回だけは、中身を組む分だけ長くてよい
      const bad = r.slow > 3 || r.max > 100; if (bad) fail(); log.push(`  ${bad ? '✗' : 'OK'} ${size} ${what}: 一番長いコマ ${r.max.toFixed(1)}ms・20ms 超 ${r.slow}/${r.n}`);
      await wait(page, 500);
    }
    await page.close();
  }
  console.log(`順番に見せる間のコマ\n${log.join('\n')}`);
}

async function qr() {
  const { ok, end } = sheet('QR');
  for (const go of ['logistics.map', G3, G8]) {
    const { page } = await visit('1000x1400', { at: `?sheet&go=${go}`, fine: 4 }), file = join(out, `qr-${go.split(',').length}.png`);
    await page.waitForSelector('.a4[data-done]', { timeout: 20000 });
    // 紙に刷るのと同じくらいの細かさ（約 380dpi）で撮る。周りの白い所も含める
    const b = await page.locator('.a4__qr').boundingBox();
    await page.screenshot({ path: file, clip: { x: b.x - 4, y: b.y - 4, width: b.width + 8, height: b.height + 8 } });
    let text;
    try { text = execFileSync('uv', ['run', '-q', '--with', 'opencv-python-headless', 'python', '-c', 'import cv2,sys; print(cv2.QRCodeDetector().detectAndDecode(cv2.imread(sys.argv[1]))[0])', file], { encoding: 'utf8' }).trim(); } catch (e) { text = `読めない ${e.message.slice(0, 80)}`; }
    ok(`${go.split(',').length} つの QR が、選んだ画面のリンク`, text.endsWith(`/dx-map?go=${go}`), text);
    await page.close();
  }
  end();
}

try {
  for (const run of runs) { const [name, size] = run.split(':'), t = Date.now(); await { words, flow, focus: focusRun, layout, industry: pains, said: saidRun, head, show: present, covered, contrast, pace, qr }[name](size); console.log(`  … ${run} ${((Date.now() - t) / 1000).toFixed(0)} 秒`); }
} finally { await browser.close(); }
process.exit(isBad() ? 1 : 0);
