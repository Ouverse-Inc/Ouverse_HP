// ビルドのあとに動かす（npm run build の 2 つ目）。ページごとの HTML を書き出す。
// JS を実行しないクローラー（Facebook・X・LINE など）は build/index.html の <head> しか読まない。
// そのままでは、どのページを共有してもトップの題・説明・URL のカードになる。
// そこで build/index.html を元に、ページごとの title・description・canonical・og:*・twitter:* を入れた HTML を作る。
//   /           → build/index.html（上書き）
//   /ai-future  → build/ai-future.html（ほかの下層ページも同じ）
// フォルダ（build/ai-future/index.html）にすると、Netlify が /ai-future を /ai-future/ へ 301 で転送する。
// canonical と今の URL は末尾の / なしなので、.html のファイルにして /ai-future のまま 200 で返す。
// 値は src/seo/pages.js（SEO.tsx と同じもの）。public/_redirects が各パスにこの HTML を返し、存在しないパスは 404 にする。
// 使い方: node scripts/prerender-meta.mjs（vite build のあと）
import { readFileSync, statSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { brotliCompressSync, constants } from 'node:zlib';
import { build, transformWithEsbuild } from 'vite';
import { PAGES, pageMeta } from '../src/seo/pages.js';

const BUILD = fileURLToPath(new URL('../build/', import.meta.url));
const template = await readFile(`${BUILD}index.html`, 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** <meta data-rh="true" name|property="key" content="…"> の content を置き換える。見つからなければ止める */
function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta data-rh="true" ${attr}="${key}" content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`index.html に ${attr}="${key}" の meta が見つかりません`);
  return html.replace(re, `$1${esc(value)}$2`);
}

/** 最初の画面（題字と一覧と読み込みの輪）を HTML に書き込むページ。JS と 3D を待たずに出す。src のファイルが sources・early・body を返す */
const SHELLS = { '/dx-map': 'src/pages/dxmap/shell.tsx' };
const manifest = JSON.parse(await readFile(`${BUILD}.vite/manifest.json`, 'utf8'));
await rm(`${BUILD}.vite`, { recursive: true });
/** 元のファイルが使う JS と CSS（static import の先まで） */
function partsOf(sources) {
  const js = new Set(), css = new Set(), seen = new Set();
  const walk = (key) => {
    const chunk = manifest[key];
    if (!chunk) throw new Error(`${key} が、ビルドした部品にありません`);
    if (seen.has(key)) return;
    seen.add(key);
    js.add(`/${chunk.file}`);
    for (const next of chunk.imports ?? []) walk(next);
    // CSS は、使われる部品の物を先に並べる（Vite が読む順と同じ。逆にすると、共通の決まりがページの決まりを上書きする）
    for (const file of chunk.css ?? []) css.add(`/${file}`);
  };
  // ほかの部品と共用になった物は、元のファイルの名前でなく、部品の名前で載る
  for (const s of sources) walk(s === 'src/main.tsx' ? 'index.html' : manifest[s] ? s : Object.keys(manifest).find((k) => k.endsWith('.js') && manifest[k].name === basename(s, extname(s))) ?? s);
  return { js: [...js], css: [...css] };
}
/** ビルドした物の量（KB）。読み込みの盤が、読んだ割合を数えるのに使う。weigh: そのまま / sent: 圧縮して送る量（配る側と同じくらいの強さ） */
const weigh = (url) => Math.round(statSync(`${BUILD}${url.slice(1)}`).size / 1e3), sent = (url) => brotliCompressSync(readFileSync(`${BUILD}${url.slice(1)}`), { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }).length / 1e3;
const small = async (code) => `<script>${(await transformWithEsbuild(code, 'inline.js', { minify: true, target: 'es2022' })).code.trim().replace(/<\/(script)/g, '<\\/$1')}</script>`;
async function addShell(html, entry) {
  const outDir = fileURLToPath(new URL('../node_modules/.cache/shell/', import.meta.url));
  await build({ logLevel: 'error', build: { ssr: entry, outDir, emptyOutDir: true, copyPublicDir: false, manifest: false } });
  const { sources, early, body } = await import(pathToFileURL(`${outDir}shell.js`).href), shared = partsOf(sources.shared);
  const side = ([page, solid]) => {
    const flat = partsOf([page]), all = partsOf([page, solid]), extra = (list, had) => list.filter((f) => !had.includes(f));
    const js = [...shared.js, ...extra(flat.js, shared.js)];
    return { js: js.slice(1), size: Math.round(js.reduce((sum, f) => sum + sent(f), 0)), solid: extra(all.js, js).map((f) => [f, Math.round(sent(f)), weigh(f)]), css: [...shared.css, ...extra(all.css, shared.css)] };
  };
  // CSS は端末に合う方だけを early が書き込む。ほかのページの書体と、ページの JS は、最初の画面が出てから読む（shell.tsx の start）
  const fonts = /<link href="(https:\/\/fonts\.googleapis\.com[^"]*)" rel="stylesheet" \/>/, main = `<script type="module" crossorigin src="${shared.js[0]}"></script>`, sheet = /<link rel="stylesheet" crossorigin href="[^"]*">/;
  if (!fonts.test(html) || !html.includes(main) || !sheet.test(html) || !html.includes('<div id="root"></div>')) throw new Error('index.html の形が変わっています');
  const built = { entry: shared.js[0], orrery: side(sources.orrery), palm: side(sources.palm), fonts: html.match(fonts)[1].replace(/&amp;/g, '&') };
  const top = early(built), first = body(built, weigh);
  const [wake, start] = await Promise.all([small(top.script), small(first.script)]);
  return html
    .replace(fonts, '')
    .replace(sheet, '')
    .replace(main, () => `${top.html}\n    ${wake}`)
    .replace('<div id="root"></div>', () => `${first.html}${start}\n    <div id="root"></div>`);
}

for (const path of Object.keys(PAGES)) {
  const m = pageMeta(path);
  let html = template;
  if (!/<title>[^<]*<\/title>/.test(html)) throw new Error('index.html に <title> が見つかりません');
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(m.title)}</title>`);
  html = setMeta(html, 'name', 'description', m.description);
  html = setMeta(html, 'property', 'og:title', m.ogTitle);
  html = setMeta(html, 'property', 'og:description', m.description);
  html = setMeta(html, 'property', 'og:url', m.url);
  html = setMeta(html, 'name', 'twitter:title', m.ogTitle);
  html = setMeta(html, 'name', 'twitter:description', m.description);
  // canonical は index.html に無いので足す（data-rh: JS が動いたら SEO.tsx の値に置き換わり、2 つ並ばない）
  html = html.replace(/(<meta data-rh="true" name="description"[^>]*>)/, `$1\n    <link data-rh="true" rel="canonical" href="${esc(m.url)}" />`);
  // robots は検索に載せないページ（pages.js の robots）だけに足す（data-rh: JS が動いたら SEO.tsx の値に置き換わる）
  if (m.robots) html = html.replace(/(<link data-rh="true" rel="canonical"[^>]*>)/, `$1\n    <meta data-rh="true" name="robots" content="${esc(m.robots)}" />`);
  if (SHELLS[path]) html = await addShell(html, SHELLS[path]);
  const out = path === '/' ? `${BUILD}index.html` : `${BUILD}${path.slice(1)}.html`;
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log(`${path.padEnd(11)} → ${out.slice(BUILD.length - 'build/'.length)}  ${m.title}`);
}
