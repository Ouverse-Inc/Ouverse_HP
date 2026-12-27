// /dx-map のブラウザの「戻る」「進む」と読み直しを確かめる。使い方: node design-proposals/_tools/dxmap-back.mjs <url> [1440x810 390x844 …]
// 前のページ（トップ）から入り、入口 → 業種 → 画面と進んで、画面 → 業種 → 入口 → 前のページの順に戻れるかを見る
import { INDUSTRIES } from '../../src/pages/dxmap/data.ts';
import { browser } from './dxmap-tour.mjs';

const [url, ...sizes] = process.argv.slice(2), { origin } = new URL(url), chrome = browser;
let bad = 0;
async function run(size) {
  const [width, height] = size.split('x').map(Number), small = width < 1240 || height < 700, page = await (await chrome.newContext({ viewport: { width, height }, hasTouch: small, isMobile: width < 900 })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const ok = (what, good, got) => { if (!good) bad++; console.log(`  ${good ? 'OK' : '✗'} ${size} ${what}${good ? '' : `｜${JSON.stringify(got)}`}`); };
  /** いまの場所: 業種 id / 開いている業務の題 / 一覧 */
  const at = () => page.evaluate(() => { const m = document.querySelector('main.dxm'); if (!m) return location.pathname; const s = history.state?.dxm; return `${m.dataset.view}${m.dataset.open === undefined ? '' : '+'}${location.hash}${m.dataset.open === undefined ? '' : ` ${document.querySelector('.dxm-screen h2')?.textContent ?? ''}`} |${s?.depth ?? '-'}`; });
  const till = async (want) => { const t = Date.now(); let now; do { now = await at().catch(() => ''); if (now.startsWith(want)) return now; await page.waitForTimeout(60); } while (Date.now() - t < 6000); return now; };
  const see = async (what, want) => { const got = await till(want); ok(what, got.startsWith(want), got); return got; };
  const back = () => page.evaluate(() => history.back()), forward = () => page.evaluate(() => history.forward()), step = (n) => page.evaluate((n) => history.go(n), n), len = () => page.evaluate(() => history.length);
  const industry = (name) => page.locator('.dxm-rail button, .dxm-scale button, .pk-orb, .dxm-row').filter({ hasText: name }).first().evaluate((e) => e.click()), job = (name) => page.locator('.dxm-job, .dxm-row, .pk-row').filter({ hasText: name }).first().evaluate((e) => e.click());
  await page.goto(`${origin}/`); await page.waitForTimeout(500);
  await page.evaluate(() => { history.pushState(history.state, '', '/dx-map'); dispatchEvent(new PopStateEvent('popstate', { state: history.state })); });
  await see('トップから入口へ', 'sky');
  await page.waitForTimeout(1200);
  const n0 = await len();
  await industry('運輸'); await see('業種へ', 'industry#logistics');
  await page.waitForTimeout(700); await job('配車'); const first = await see('画面へ', 'screen+#logistics');
  ok('1 段ずつ、履歴が 2 つ増える', await len() === n0 + 2, [n0, await len()]);
  await page.waitForTimeout(700);
  await back(); await see('戻る 1 回で、業種', 'industry#logistics'); await page.waitForTimeout(500);
  await back(); await see('戻る 2 回で、入口', 'sky'); await page.waitForTimeout(500);
  await back(); await see('戻る 3 回で、前のページ', '/'); await page.waitForTimeout(500);
  await forward(); await see('進む 1 回で、入口', 'sky'); await page.waitForTimeout(900);
  await forward(); await see('進む 2 回で、業種', 'industry#logistics'); await page.waitForTimeout(700);
  await forward(); await see('進む 3 回で、同じ画面', first); await page.waitForTimeout(700);
  await page.reload(); await see('読み直しても、同じ画面', first); await page.waitForTimeout(1200);
  await back(); await see('読み直した後の戻るで、業種', 'industry#logistics'); await page.waitForTimeout(700);
  await forward(); await see('もう一度、画面', first); await page.waitForTimeout(700);
  // 画面の「閉じる」で戻ったときも、履歴の場所がそろう
  await page.keyboard.press('Escape'); await see('閉じると、業種', 'industry#logistics'); await page.waitForTimeout(700);
  await back(); await see('閉じた後の戻るで、入口', 'sky'); await page.waitForTimeout(700);
  // 「この後」で進んだ画面は、前の結果に戻る
  await step(2); await see('2 つ進んで、画面', first); await page.waitForTimeout(700);
  await page.locator('.res .main').click(); await page.waitForSelector('.res .next'); await page.waitForTimeout(900);
  await page.locator('.res .next').evaluate((e) => e.click()); await page.waitForTimeout(1500);
  const second = await at(); ok('「この後」で、次の業務の画面', second !== first && second.startsWith('screen+'), second);
  await back(); await see('戻るで、前の業務の画面', first); await page.waitForTimeout(700);
  ok('押した後のまま残っている', await page.locator('.res .next').count() === 1);
  await forward(); await see('進むで、次の業務の画面', second); await page.waitForTimeout(700);
  await page.keyboard.press('Escape'); await see('次の業務で閉じると、業種', 'industry#logistics'); await page.waitForTimeout(700);
  await back(); await see('その後の戻るで、入口', 'sky'); await page.waitForTimeout(700);
  // 探す
  await page.keyboard.press('Control+k'); await page.waitForTimeout(200); if (!(await at()).startsWith('find')) await page.locator('.dxm-seek input').focus();
  await page.keyboard.type('配車'); await see('探す', 'find'); await page.waitForTimeout(500); await page.keyboard.press('Enter');
  await page.locator('.dxm-hit').first().evaluate((e) => e.click()); await see('一覧から画面へ', 'find+'); await page.waitForTimeout(900);
  await back(); await see('戻ると、一覧', 'find'); await page.waitForTimeout(500);
  ok('打った言葉も残る', await page.locator('.dxm-seek input').inputValue() === '配車', await page.locator('.dxm-seek input').inputValue());
  await back(); await see('もう一度で、入口', 'sky'); await page.waitForTimeout(500);
  await back(); await see('その前は、前のページ', '/');
  // 住所から業種へ直に来たら、戻るで前のページ
  await page.goto(`${url}#hotel/1`); await see('住所から業種へ', 'industry#hotel/1'); await page.waitForTimeout(900);
  await job('予約'); await see('そこから画面へ', 'screen+#hotel'); await page.waitForTimeout(900);
  await back(); await see('戻ると、同じ業種と業態', 'industry#hotel/1'); await page.waitForTimeout(500);
  await back(); await see('次の戻るで、前のページ', '/'); 
  // 「ほかの業種で見る」の一覧で読み直しても、閉じると 1 つずつ戻る
  const esc = async (what, want) => { await page.keyboard.press('Escape'); await see(what, want); await page.waitForTimeout(800); };
  await page.goto('about:blank'); await page.goto(url); await page.waitForTimeout(1200); await industry('運輸'); await see('業種へ', 'industry#logistics'); await page.waitForTimeout(700); await job('配車'); await see('画面へ', first.split(' |')[0]); await page.waitForTimeout(700);
  await page.locator('.dxm-kin').evaluate((e) => e.click()); await see('ほかの業種で見る', 'same'); await page.waitForTimeout(700);
  await page.reload(); await see('読み直しても、同じ一覧', 'same'); await page.waitForTimeout(1200);
  await esc('一覧を閉じると、前の画面', first); await esc('その次は、業種', 'industry#logistics'); await esc('その次は、入口', 'sky');
  await step(3); await see('3 つ進んで、一覧', 'same'); await page.waitForTimeout(700); await page.locator('.dxm-hit').nth(1).evaluate((e) => e.click()); await see('一覧から別の業種の画面', 'same+'); await page.waitForTimeout(900);
  await page.reload(); await see('読み直しても、その画面', 'same+'); await page.waitForTimeout(1200);
  await esc('閉じると、一覧か前の画面', small ? 'same' : 'screen+#logistics'); if (small) await esc('一覧を閉じると、前の画面', first);
  // 業種を読めないときは、今の所のまま、住所もそろえて知らせる
  const told = async (what) => { await page.waitForTimeout(600); const now = [await at(), await page.locator('.dxm-notice[data-on], .pk-notice').count()]; ok(what, now[0].startsWith('sky |') && now[1] === 1, now); };
  await page.goto('about:blank'); await page.goto(url); await page.waitForTimeout(1200); await industry('農林'); await see('業種へ', 'industry#agriculture'); await page.waitForTimeout(700); await back(); await see('戻ると、入口', 'sky'); await page.waitForTimeout(500);
  const cut = (r) => r.abort(); await page.route(/(agriculture|mining)-[^/]*\.js/, cut); await page.reload(); await page.waitForTimeout(1500);
  await forward(); await told('読めない業種へ「進む」と、入口のまま知らせる');
  await page.goto('about:blank'); await page.goto(`${url}#mining`); await page.waitForTimeout(1500); await told('読めない業種の住所から来ると、入口で知らせる');
  await page.unroute(/(agriculture|mining)-[^/]*\.js/, cut); await industry('農林'); await see('通信が戻れば、開ける', 'industry#agriculture');
  // どの業種でも同じ画面（業種の番号が無い）を読めないとき
  const ANY = /common-[^/]*\.js/, pick = async () => { await page.keyboard.press('Control+k'); await page.waitForTimeout(300); await page.locator('.dxm-seek input').fill('請求'); await see('探す', 'find'); await page.waitForTimeout(700); await page.locator("[data-hit^='common.']").first().evaluate((e) => e.click()); await see('どの業種でも同じ画面へ', 'find+'); await page.waitForTimeout(900); };
  await page.goto('about:blank'); await page.goto(url); await page.waitForTimeout(1200); await pick(); await page.route(ANY, cut); await page.reload(); await page.waitForTimeout(1500); await told('その画面を読み直して読めないと、入口で知らせる'); await page.unroute(ANY, cut);
  // 読み直しの続きが遅れて届いても、その間に選んだ所を上書きしない
  await page.goto('about:blank'); await page.goto(url); await page.waitForTimeout(1200); await industry('運輸'); await see('業種へ', 'industry#logistics'); await page.waitForTimeout(700); await job('配車'); await see('画面へ', 'screen+#logistics'); await page.waitForTimeout(700); await page.locator('.dxm-kin').evaluate((e) => e.click()); await see('ほかの業種で見る', 'same'); await page.waitForTimeout(500);
  const hit = page.locator('.dxm-hit').nth(1), to = (await hit.getAttribute('data-hit')).split('.')[0]; await hit.evaluate((e) => e.click()); await see('別の業種の画面へ', 'same+'); await page.waitForTimeout(900);
  const LATE = /logistics-[^/]*\.js/, slow = async (r) => { await new Promise((f) => setTimeout(f, 2500)); await r.continue().catch(() => {}); }; await page.route(LATE, slow); await page.reload();
  await page.waitForFunction(() => document.querySelector('.pk-orb:not(#dxm-shell *), [data-ready]')); await page.waitForTimeout(500);
  await page.evaluate((i) => document.querySelectorAll('.dxm-rail button, .pk-orb:not(#dxm-shell *)')[i].click(), INDUSTRIES.findIndex((d) => d.id === to)); await page.waitForTimeout(4000);
  const kept = await at(); ok('遅れて届いた読み直しの続きが、選んだ業種を上書きしない', kept.startsWith(`industry#${to}`), kept);
  const real = errors.filter((e) => !/Failed to load resource/.test(e)); ok('エラーは 0 件', !real.length, real.slice(0, 3));
  await page.context().close();
}
await Promise.all((sizes.length ? sizes : ['1440x810', '390x844']).map((s) => run(s).catch((e) => { bad++; console.log(`  ✗ ${s} ${e.message.slice(0, 300)}`); })));
await chrome.close();
console.log(bad ? `だめ ${bad}` : '問題なし'); process.exit(bad ? 1 : 0);
