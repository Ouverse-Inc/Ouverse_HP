// 画面の例（建設の専用の 6 画面と、ひな形 12 種類 × 2 組）を、盤と左の並びごと検査する。
// 使い方: node design-proposals/_tools/dxmap-mocks/check.mjs <view.html の URL> <出力フォルダ> [--…] [schedule・board などの名前 …]
//   --cases  ひな形を、本物の 130 画面（src/pages/dxmap/cases/*.json）で調べる。--only=care,food で業種を絞る
//   --data=<フォルダ>  本物の画面を、リポジトリの外の <業種 id>.json で調べる（--cases と同じ絞り方）。業務の並び・題・困りごと・出典も、そのデータで出る
//   --part=1/2  調べるものを分けて流す
//   --extra  ひな形の端の形（行の増減・並び替え・知らせだけ。fixtures.ts の PRESS）
//   --old    after の無いひな形（押すと見せ場が動く）
//   --film   ひな形の、開いた途中（0）と押した途中（m）の写しも残す
//   --size=1440,390  大きさを絞る。時間がかかるので、種類と大きさで分けて並べて流す
// 帯の題が画面の題と同じでないこと、下の帯の文が idle・after.say と同じであることも見る。
// 1280x720・1920x1080・1024x768・390 幅で、押す前と後の、はみ出し・切れ・重なり・図の下に隠れた文字・語の途中の改行・最小の文字・文字と地の比・押せる高さを測り、写しを残す。
// ひな形は、開いた時の動きが 1.2 秒で終わること・その途中で押しても同じ結果になること・「視差効果を減らす」で押した直後に結果が出ることも見る。問題があれば終了コード 1
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const npx = join(homedir(), '.npm', '_npx');
const found = readdirSync(npx).map((d) => join(npx, d, 'node_modules', 'playwright')).find((p) => existsSync(p));
if (!found) throw new Error('playwright が見つかりません。先に npx -y playwright@1.51.1 --version を実行してください');
const { chromium } = createRequire(import.meta.url)(found);

const [url, out, ...rest] = process.argv.slice(2), only = rest.filter((a) => !a.startsWith('--'));
/** --名前 があるか。--名前=a,b なら、その並び */
const flag = (name) => rest.find((a) => a.startsWith(`--${name}=`))?.split('=')[1].split(',') ?? rest.includes(`--${name}`);
/** 専用の 6 画面の、触れる所。押すと画面の文字が変わり、undo で元に戻る */
const BUILT = {
  schedule: { touch: (p) => p.locator('.scr-go').click() },
  bids: { touch: (p) => p.locator('input[type=range]').fill('87.5'), undo: (p) => p.locator('input[type=range]').fill('90') },
  daily: { touch: (p) => p.locator('.daily__photos button').nth(3).click() },
  cost: { touch: (p) => p.locator('.scr-go').click() },
  payables: { touch: (p) => p.locator('.scr-go').click() },
  billing: { touch: (p) => p.locator('.scr-go').click() },
};
const DATA = flag('data')?.[0], SCREENS = Object.keys(BUILT).filter((k) => !flag('cases') && !DATA && !flag('extra') && !flag('old')).filter((k) => !only.length || only.includes(k));
const KINDS = ['board', 'match', 'capture', 'stock', 'inspect', 'forecast', 'map', 'ledger', 'talk', 'sheet', 'sensor', 'timeline', 'margin'].filter((k) => !only.length || only.includes(k));
const SIZES = [{ name: '1280', width: 1280, height: 720, min: 12 }, { name: '1440', width: 1440, height: 810, min: 12 }, { name: '1920', width: 1920, height: 1080, min: 16 }, { name: '1024', width: 1024, height: 768, min: 12 }, { name: '390', width: 390, height: 844, min: 12 }].filter((s) => !flag('size') || flag('size').includes(s.name));
/** --data のとき。画面が使う形（出典は、題・公開元・リンクだけ）に直した中身を、業種 id ごとに持つ */
const given = new Map();
if (DATA) for (const f of readdirSync(DATA).filter((f) => /^[a-z]+\.json$/.test(f))) {
  const { id, name, flow, core, screens, cases = [] } = JSON.parse(readFileSync(join(DATA, f), 'utf8'));
  given.set(id, { id, name, flow, core, screens: screens.map(({ cases: of = [], ...s }) => ({ ...s, sources: cases.filter((c) => of.includes(c.id)).map((c) => ({ title: c.label ?? '資料の名前', publisher: c.publisher, url: c.url })) })) });
}
/** 調べるひな形。name は写しの名前 */
function mocks() {
  if (DATA) {
    // 建設は、専用の画面が同じ業務の先頭に並ぶ
    const built = readFileSync(new URL('../../../src/pages/dxmap/built.ts', import.meta.url), 'utf8').match(/job: '[^']+(?=')/g).map((j) => j.slice(6));
    const common = readFileSync(new URL('../../../src/pages/dxmap/content.ts', import.meta.url), 'utf8').match(/COMMON = \[(.+?)\]/)[1].match(/[^', ]+/g);
    return [...given.values()].filter((d) => !flag('only') || flag('only').includes(d.id)).flatMap(({ id, flow, core, screens }) => {
      // 業種共通の画面は、どの業種でも同じなので、農林水産業の中で開く
      const jobs = [...(flow ? [...flow, core].map((f) => f.name) : Array(6).fill('')), '会計', ...common];
      return screens.filter((s) => KINDS.includes(s.kind)).map((s) => ({ name: `${s.kind}-${s.id}`, title: s.title, idle: s.idle, say: s.after?.say, query: `industry=${flow ? id : 'agriculture'}&job=${jobs.indexOf(s.job)}&at=${(id === 'construction' ? built.filter((j) => j === s.job).length : 0) + screens.filter((x) => x.job === s.job).indexOf(s)}` }));
    });
  }
  if (flag('cases')) {
    const dir = fileURLToPath(new URL('../../../src/pages/dxmap/cases/', import.meta.url));
    return readdirSync(dir).filter((f) => f.endsWith('.json') && (!flag('only') || flag('only').includes(f.slice(0, -5))))
      .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).screens).filter((s) => KINDS.includes(s.kind)).map((s) => ({ name: `${s.kind}-${s.id}`, query: `kind=${s.kind}&case=${s.id}` }));
  }
  if (flag('extra')) {
    // fixtures.ts は開発サーバーの中でしか読めないので、PRESS の行の頭だけを拾う
    let kind = '';
    return readFileSync(new URL('./fixtures.ts', import.meta.url), 'utf8').split('const PRESS:')[1].split('\n').flatMap((l) => {
      kind = l.match(/^  (\w+): \{$/)?.[1] ?? kind;
      const id = l.match(/^    (\w+): \{ touch/)?.[1];
      return id && KINDS.includes(kind) ? [{ name: `${kind}-${id}`, query: `kind=${kind}&case=${kind}-${id}` }] : [];
    });
  }
  return KINDS.flatMap((kind) => ['plain', 'max'].map((data) => ({ name: `${kind}-${data}`, query: `kind=${kind}&data=${data}${flag('old') ? '&old' : ''}` })));
}
mkdirSync(out, { recursive: true });

/** ページの中で動く。見えている文字の箱を集めて測る */
function inspect({ min: minFont, width }) {
  const problems = [], boxes = [], root = document.querySelector('main'), scr = root.querySelector('.scr'), frame = scr.getBoundingClientRect(), phone = width <= 900;
  const rootFrame = root.getBoundingClientRect(), words = new Intl.Segmenter('ja', { granularity: 'word' });
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = c; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data]; };
  const lum = (c) => { const [r, g, b] = c.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  /** 後ろの色。半分透ける地を重ねていき、不透明な地で止める。グラデーションは、全面に敷いた透ける色の無いものだけを地とみて、色それぞれで比べる */
  const grounds = (el) => {
    const veils = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e), c = rgba(s.backgroundColor), stops = (/\d/.test(s.backgroundSize) ? '' : s.backgroundImage).split('-gradient').map((g) => (g.match(/rgba?\([^)]*\)/g) ?? []).map(rgba)).filter((g) => g.every((q) => q[3] > 250)).flat(), solid = stops.length ? stops : c[3] > 250 ? [c] : [];
      if (solid.length) return solid.map((g) => veils.reduceRight((under, v) => under.map((u, i) => u + (v[i] - u) * (v[3] / 255)), g.slice(0, 3)));
      if (c[3] > 0) veils.push(c);
    }
    return [[6, 16, 33]];
  };
  const hidden = (el) => { for (let e = el; e && e !== root; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.4) return true; } return !!el.closest('.sr-only, .view-crumb'); };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let smallest = 99, faint = 99;
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement, text = node.textContent.trim();
    if (!text || hidden(el)) continue;
    const range = document.createRange(); range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.5), r = range.getBoundingClientRect(), css = getComputedStyle(el), size = parseFloat(css.fontSize);
    if (!rects.length) continue;
    smallest = Math.min(smallest, size);
    if (size < minFont) problems.push(`小さい ${size.toFixed(1)}px「${text}」`);
    // 出典の題は「…」で切る（全文は title）。1200px 未満の業務の並びは横に送れる
    if (el.closest('.dxm-sources a, .dxm-jobs li:not(:has([aria-current]))') && (width < 1200 || el.closest('.dxm-sources'))) continue;
    const limit = scr.contains(el) ? frame : rootFrame;
    if (r.left < limit.left - 1 || r.right > limit.right + 1 || r.top < limit.top - 1 || r.bottom > limit.bottom + 1) problems.push(`枠の外「${text}」`);
    for (let e = el; e && e !== root; e = e.parentElement) {
      if (getComputedStyle(e).overflow === 'visible') continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1) { problems.push(`切れ「${text}」`); break; }
    }
    // 部品の中身が、部品の箱（地の色か枠のある親）の外に出ていないか
    for (let e = el; e && e !== root; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.position === 'absolute') break; // 点や線に添えた文字は、箱の外に置く
      if (s.display === 'inline' || (rgba(s.backgroundColor)[3] < 20 && s.borderTopWidth === '0px')) continue;
      const c = e.getBoundingClientRect();
      if (r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 2 || r.bottom > c.bottom + 2) problems.push(`箱の外「${text}」`);
      break;
    }
    // 語の途中の改行。<wbr> で分かれた文は別々の文字の節になるので、数と単位（「二か｜所」）は次の節ともつなげて見る
    const after = node.nextSibling?.nodeName === 'WBR' && node.nextSibling.nextSibling;
    if (after?.nodeType === 3 && /[〇一二三四五六七八九十百千数何\d]\s?か?$/.test(node.textContent) && /^[所月年国時分秒日件人名個本枚回台箱袋組便品円]/.test(after.textContent)) {
      range.selectNodeContents(after); const top = range.getClientRects()[0].top;
      if (top > r.bottom - 2) problems.push(`語の途中の改行「${node.textContent}｜${after.textContent}」`);
    }
    if (rects.length > 1) {
      for (const w of words.segment(node.textContent)) {
        range.setStart(node, w.index); range.setEnd(node, w.index + w.segment.length);
        const tops = new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top)));
        if (w.isWordLike && tops.size > 1) problems.push(`語の途中の改行「${w.segment}」`);
      }
    }
    const ink = lum(rgba(css.color).slice(0, 3)), ratio = Math.min(...grounds(el).map((g) => { const b = lum(g); return (Math.max(ink, b) + 0.05) / (Math.min(ink, b) + 0.05); }));
    if (!el.closest(':disabled')) faint = Math.min(faint, ratio);
    if (ratio < 4.5 && !el.closest(':disabled')) problems.push(`薄い ${ratio.toFixed(1)}「${text}」`);
    if (Number(css.fontWeight) > 600) problems.push(`太さ ${css.fontWeight}「${text}」`);
    // 書体の箱は字より縦に大きいので、字の大きさの高さにして重なりを見る
    for (const q of rects) { const mid = (q.top + q.bottom) / 2; boxes.push({ text, r: { left: q.left, right: q.right, top: mid - size / 2, bottom: mid + size / 2 }, node }); }
  }
  // 図や棒の下に隠れた文字。字の左端と右端のいちばん上にあるものが、その字の部品でなければ、上に何かが載っている
  for (const { text, r: q, node } of boxes) {
    const el = node.parentElement, y = (q.top + q.bottom) / 2;
    if (q.top < 0 || q.bottom > innerHeight || el.closest('svg')) continue;
    for (const x of [q.left + 2, q.right - 2]) {
      const top = document.elementFromPoint(x, y);
      if (top && !top.contains(el) && !el.contains(top) && rgba(getComputedStyle(top).backgroundColor)[3] > 0) { problems.push(`隠れる「${text}」の上に ${top.className || top.tagName}`); break; }
    }
  }
  // 状態の印も、文字と重ならないか見る
  for (const s of scr.querySelectorAll('.mk-sign, .scr-mark')) if (!hidden(s)) boxes.push({ text: '印', r: s.getBoundingClientRect(), node: s });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.node === b.node) continue;
    if (a.r.left < b.r.right - 2 && a.r.right > b.r.left + 2 && a.r.top < b.r.bottom - 1 && a.r.bottom > b.r.top + 1) problems.push(`重なり「${a.text}」×「${b.text}」`);
  }
  for (const b of root.querySelectorAll('button, a, input')) if (b.offsetHeight && b.offsetHeight < 43.5) problems.push(`低いボタン「${b.textContent}」`);
  // 中身の箱が、置き場所からあふれていないか
  for (const body of root.querySelectorAll('.mk, .dxm-screen__head, .scr__bar, .dxm-facts, .dxm-facts > *')) if (body.scrollHeight > body.clientHeight + 2 || body.scrollWidth > body.clientWidth + 1) problems.push(`中身があふれる ${body.className}（${body.scrollWidth - body.clientWidth}, ${body.scrollHeight - body.clientHeight}）`);
  if (scr.scrollHeight > scr.clientHeight + 1) problems.push(`枠があふれる ${scr.scrollHeight - scr.clientHeight}px`);
  const wide = Math.max(document.documentElement.scrollWidth, Math.ceil(frame.right)) - width; // スマホの幅は、はみ出すと innerWidth も広がる
  if (wide > 0) problems.push(`横はみ出し ${wide}px`);
  const head = scr.querySelector('.scr__bar h3')?.textContent.replace(/\s/g, '');
  if (scr.querySelector('.mk') && head === root.querySelector('.dxm-screen__head h2')?.textContent.replace(/\s/g, '')) problems.push(`帯の題が画面の題と同じ「${head}」`);
  return { smallest, faint, height: Math.round(frame.height), problems: [...new Set(problems)] };
}

const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0, count = 0;
let faintest = 99;
const lines = [], least = {}, heights = {};
const bad = (where, list) => { count++; if (list.length) { failed++; lines.push(`✗ ${where}: ${list.slice(0, 8).join(' / ')}${list.length > 8 ? ` ほか ${list.length - 8} 件` : ''}`); } };
const open = async (page, query) => { await page.goto(`${url}?${query}`); await page.waitForSelector('.scr'); await page.evaluate(() => document.fonts.ready); };

const END = '.scr__result:is([data-on], [data-warn])';

/** 1 画面。kind は、専用の 6 画面のときだけ */
async function one(ctx, size, { name, query, kind, title, idle, say }) {
  const page = await ctx.newPage(), where = `${name} ${size.name}`;
  page.on('pageerror', (e) => bad(where, [`エラー ${e.message}`]));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) bad(where, [`エラー ${m.text().slice(0, 200)}`]); });
  const shot = (tail) => page.screenshot({ path: join(out, `${name}-${size.name}-${tail}.png`), fullPage: size.name === '390' });
  await open(page, query);
  if (flag('film') && !kind) { await page.waitForTimeout(250); await shot('0'); }
  if (await page.locator('.mk[data-live]').count()) {
    await page.waitForTimeout(1200);
    bad(`${where} 開いた時`, (await page.locator('.mk[data-end]').count()) ? [] : ['見せ場が 1.2 秒で終わらない']);
    await page.waitForTimeout(500);
  }
  const button = page.locator('.scr__bar .scr-go'), look = async (when) => {
    const r = await page.evaluate(inspect, size);
    least[size.name] = Math.min(least[size.name] ?? 99, r.smallest); faintest = Math.min(faintest, r.faint); heights[size.name] = r.height;
    bad(`${where} ${when}`, r.problems);
    await shot(when === '前' ? 'a' : 'b');
  };
  /** 下の帯の文。--data では、データの文と同じかを見る */
  const band = async (when, text) => { const now = (await page.locator('.scr__result [role=status]').innerText()).replace(/\s/g, ''); bad(`${where} ${when}の帯`, now && (!text || now === text.replace(/\s/g, '')) ? [] : [`文が違う「${now}」`]); };
  if (title) bad(`${where} 題`, (await page.locator('.dxm-screen__head h2').innerText()) === title ? [] : ['別の画面が開いた']);
  if (DATA) await band('前', idle);
  await look('前');
  const before = await page.locator('.scr').innerText();
  if (kind) {
    const { touch, undo = touch } = BUILT[kind], read = async () => (await page.locator('.scr').innerText()) + (await page.locator('.scr :is([aria-pressed], input)').evaluateAll((all) => all.map((e) => e.getAttribute('aria-pressed') ?? e.value).join()));
    const first = await read();
    await touch(page); await page.waitForTimeout(1200); await look('後');
    bad(`${where} 触れた後`, (await read()) !== first ? [] : ['何も変わらない']);
    await undo(page); await page.waitForTimeout(1200);
    bad(`${where} 戻した後`, (await read()) === first ? [] : ['最初の中身に戻らない']);
    return page.close();
  }
  await button.click();
  if (flag('film')) { await page.waitForTimeout(200); await shot('m'); }
  await page.waitForSelector(END, { timeout: 5000 });
  await page.waitForTimeout(1100);
  await look('後');
  if (DATA) await band('後', say);
  bad(`${where} ボタンの文字`, (await button.innerText()) === '元に戻す' ? [] : ['「元に戻す」にならない']);
  await button.click(); await page.waitForTimeout(900);
  bad(`${where} 戻した後`, (await page.locator('.scr').innerText()) === before ? [] : ['最初の文字に戻らない']);
  await page.close();
}

const jobs = [];
// 検査の途中でほかのファイルが変わっても、開発サーバーの合図でページを読み直さないようにする
const quiet = async (ctx) => {
  await ctx.routeWebSocket(/.*/, () => {});
  if (DATA) await ctx.route(/\/dxmap\/cases\/\w+\.json/, (r) => { const id = r.request().url().match(/(\w+)\.json/)[1]; return given.has(id) ? r.fulfill({ contentType: 'text/javascript', body: `export default ${JSON.stringify(given.get(id))}` }) : r.continue(); });
  return ctx;
};
for (const size of SIZES) {
  const ctx = await quiet(await browser.newContext({ viewport: { width: size.width, height: size.height }, ...(size.name === '390' && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }) }));
  for (const kind of SCREENS) jobs.push(() => one(ctx, size, { name: kind, query: `screen=${kind}`, kind }));
  const [part, of] = (flag('part')?.[0] ?? '1/1').split('/').map(Number);
  for (const t of mocks().filter((_, i) => i % of === part - 1)) jobs.push(() => one(ctx, size, t));
}
const small = { viewport: { width: 1280, height: 720 } }, still = await quiet(await browser.newContext({ ...small, reducedMotion: 'reduce' })), quick = await quiet(await browser.newContext(small));
const read = (page) => page.locator('.scr').innerText(), press = (page) => page.locator('.scr__bar .scr-go').click();
if (!flag('cases') && !DATA && !flag('extra')) for (const { name, query } of mocks().filter((t) => t.name.endsWith('plain'))) jobs.push(async () => {
  const page = await still.newPage(); await open(page, query);
  await press(page); await page.waitForTimeout(60);
  const now = await page.screenshot(); await page.waitForTimeout(700);
  bad(`${name} 視差効果を減らす`, [...(await page.locator(END).count() ? [] : ['押した直後に結果が出ない']), ...(Buffer.compare(now, await page.screenshot()) ? ['押した後に動いている'] : [])]);
  const goal = await read(page), fast = await quick.newPage(); await open(fast, query);
  await press(fast); await fast.waitForSelector(END); await fast.waitForTimeout(900);
  bad(`${name} 開いてすぐ押す`, (await read(fast)) === goal ? [] : ['落ち着いてから押したときと、結果が違う']);
  await page.close(); await fast.close();
});
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) { const job = jobs.shift(); await job().catch((e) => bad('検査', [e.message.slice(0, 300)])); } }));
await browser.close();
console.log([...lines.sort(), `検査 ${count} 件、問題 ${failed} 件。字と地の比の最小 ${faintest.toFixed(1)}。最小の文字 ${Object.entries(least).map(([k, v]) => `${k}: ${v.toFixed(1)}px`).join('、')}。画面の例の高さ ${Object.entries(heights).slice(0, 2).map(([k, v]) => `${k}: ${v}px`).join('、')}`].join('\n'));
process.exit(failed ? 1 : 0);
