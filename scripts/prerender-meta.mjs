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
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  const out = path === '/' ? `${BUILD}index.html` : `${BUILD}${path.slice(1)}.html`;
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, html);
  console.log(`${path.padEnd(11)} → ${out.slice(BUILD.length - 'build/'.length)}  ${m.title}`);
}
