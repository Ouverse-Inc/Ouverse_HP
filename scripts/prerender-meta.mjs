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
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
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

/** 最初の絵（題字と一覧）を HTML に書き込むページ。JS と 3D を待たずに出す。src のファイルが head・body・chunk と、端末で読み分ける either を返す */
const SHELLS = { '/dx-map': 'src/pages/dxmap/shell.tsx' };
async function addShell(html, entry) {
  const outDir = fileURLToPath(new URL('../node_modules/.cache/shell/', import.meta.url));
  await build({ logLevel: 'error', build: { ssr: entry, outDir, emptyOutDir: true, copyPublicDir: false } });
  const { head, body, chunk, either } = await import(pathToFileURL(`${outDir}shell.js`).href);
  const files = await readdir(`${BUILD}assets`), one = (chunk, ext) => {
    const found = files.filter((f) => f.startsWith(`${chunk}-`) && f.endsWith(ext));
    if (found.length !== 1) throw new Error(`${chunk}-*${ext} が 1 つに決まりません: ${found}`);
    return `/assets/${found[0]}`;
  }, parts = (chunk) => [`<link rel="stylesheet" crossorigin href="${one(chunk, '.css')}" />`, `<link rel="modulepreload" crossorigin href="${one(chunk, '.js')}" />`];
  // 使う方だけを読むために、窓を見てから書き込む（media を付けた <link> は、使わない方も読まれる）
  const pick = `<script>document.write(${either.test}?${[either.yes, either.no].map((e) => JSON.stringify([...e.head, ...parts(e.chunk)].join(''))).join(':')})</script>`;
  // ほかのページの書体は、最初の描画を待たせずに読む（このページでは使わないが、ほかのページへ移ったときに要る）
  const fonts = /<link (href="https:\/\/fonts\.googleapis\.com[^"]*") rel="stylesheet" \/>/;
  if (!fonts.test(html) || !html.includes('<div id="root"></div>')) throw new Error('index.html の形が変わっています');
  return html
    .replace(fonts, `<link $1 rel="stylesheet" media="print" onload="this.media='all'" />`)
    .replace('</head>', () => `  ${[...head, ...parts(chunk), pick].join('\n    ')}\n  </head>`)
    .replace('<div id="root"></div>', () => `${body}\n    <div id="root"></div>`);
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
