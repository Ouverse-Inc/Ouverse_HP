# 技術構成の監査（Ouverse_HP）

- 調査日: 2026-10-05
- 対象: `/Users/iwatsukiyuuki/Desktop/code/Ouverse_HP`、ブランチ `main`、コミット `0dc4a6a`
- 方法: 読み取りのみ。`src` と設定ファイルは変更していない。`npm install` はしていない。
- 実行したもの: `npm run build`（出力先 `build/` は gitignore 済み）、`npm view`、公開サイトへの `curl -I`、Google Fonts と jsDelivr からの CSS 取得。

---

## 0. 結論

| 項目 | 結論 |
|---|---|
| CSS | 「CSS に無いクラス名は効かない」状態である。確認済み。刷新で新しいクラスを書くと、エラーなしで無視される。 |
| CSS の持ち方 | `tailwindcss` と `@tailwindcss/vite` を正式に導入する案を推奨する。npm レジストリには到達できる。 |
| 不要なもの | `src/components/ui/`（48ファイル）、`src/imports/OptinetCoUk.tsx`、依存パッケージ 44個中 39個、画像 26枚中 13枚、vite の alias 65行のほぼ全部が不要。 |
| 型チェック | 無い。`tsconfig.json` も `typescript` も無い。存在しないファイルを import している行があるが、ビルドは通っている。 |
| lint | 無い。 |
| ビルド | 通る。JS 280.01 kB（gzip 83.28 kB）、CSS 41.86 kB（gzip 6.94 kB）。 |
| ホスティング | Netlify。DNS とメールは Xserver。ビルド設定はリポジトリに無い（Netlify の管理画面にある）。 |
| フォント | Web フォントは 1つも読み込まれていない。日本語 Web フォントを入れると、トップページ初回で約 730 KB 増える（実測）。 |
| git | PNG 26件の削除が未コミット。刷新の前に、単独でコミットするのがよい。 |
| 代表メッセージ削除 | 触るのは `src/components/IdentityPage.tsx` が中心。h1 と上の余白も同じセクションにあるので、削除後に作り直しが必要。 |

---

## 1. CSS の現状

### 1-1. 「CSS に無いクラスは効かない」は事実

根拠は次のとおり。

- `src/main.tsx` が読み込む CSS は `./index.css` だけ。
- `src/index.css` は 2,485行、52,558 バイト。先頭行は `/*! tailwindcss v4.1.3 | MIT License */`。
- 中身は `@layer properties / theme / base / utilities` と `@property` の定義。`@import "tailwindcss"` や `@theme` や `@apply` は無い。つまりビルド後の出力である。
- `package.json` に `tailwindcss` が無い。`node_modules` にも `tailwindcss` と `@tailwindcss/*` が無い。`package-lock.json` にも無い。
- `vite.config.ts` の plugins は `[react()]` だけ。PostCSS の設定ファイルも無い。
- 以上から、ビルド時にクラスを生成する仕組みが存在しない。

数で確認した結果:

| 項目 | 数 |
|---|---|
| `index.css` に定義されているユーティリティクラス | 328 |
| 表示に使われている 9 ファイルが使うクラス（重複なし） | 324 |
| 使っているのに定義が無いクラス | 0 |
| 定義があるのに使われていないクラス | 4（`transform` `filter` `transition` `ease-in-out`） |

つまり、今の CSS は「今使っているクラスだけ」が入った状態で止まっている。

刷新で使いそうなクラスを調べた。次のものは `index.css` に無い。書いても効かない。

`bg-[#16365A]` `text-[#16365A]` `text-6xl` `text-7xl` `font-medium` `font-semibold` `tracking-tight` `leading-tight` `shadow-lg` `shadow-xl` `rounded-3xl` `sticky` `grid-cols-4` `lg:grid-cols-2` `lg:grid-cols-3` `gap-10` `py-24` `py-32` `max-w-7xl` `underline` `sr-only` `ring-1` `bg-slate-50` `text-slate-900`

補足: `src/index.css` は最初のコミット（`1d654bb`、2025-12-15）から一度も変更されていない。

### 1-2. `src/styles/globals.css` はどこからも読まれていない

- `globals` という文字列を、`src`・`index.html`・設定ファイル全体で検索した。結果は 0件。
- 中身は Tailwind v4 のソース記法（`@custom-variant`、`@theme inline`、`@apply`）で書かれている。
- 同じ内容（`:root` の変数、`.dark` の変数、見出しの基本サイズ）が、変換済みの形で `src/index.css` に入っている（2140行付近と 395〜425行付近）。
- つまり `globals.css` は、Figma Make が `index.css` を作るときの元ファイルである。今は編集しても何も変わらない。
- 変数の中身は shadcn/ui（UI 部品集）用の色（`--sidebar`、`--chart-1` など）。サイトの見た目には使われていない。

### 1-3. 色・フォント・余白の書き方

表示に使われているファイルを数えた。

| 書き方 | 件数 |
|---|---|
| `#42ea95`（ネオン緑）の直書き | 45 |
| `font-['Space_Grotesk',sans-serif]` | 90 |
| `font-['Orbitron',sans-serif]` | 9 |
| `style={{ ... }}`（インライン指定） | 73 |

色もフォントも 1か所で管理されていない。色を変えるには全ファイルの書き換えが必要になる。

---

## 2. CSS の持ち方の比較と推奨

### 2-1. 比較

| 案 | 追加する依存 | 既存コードの書き換え | 新しいクラスが使えるか | 色・フォントの一元管理 | 問題点 |
|---|---|---|---|---|---|
| A. `tailwindcss` + `@tailwindcss/vite` を導入し、`index.css` をソース CSS に戻す | devDependencies 2個 | 少ない（CSS 1ファイルと vite 設定） | 使える | `@theme` でできる | 再生成で出力が少し変わる可能性がある |
| B. 素の CSS + CSS 変数に全部書き換える | なし | 多い（324種類のクラス、TSX 約 2,080行） | Tailwind を使わなくなる | CSS 変数でできる | 作業量が大きい。見た目の品質には寄与しない |
| C. 今の `index.css` を残し、手書き CSS を追加する | なし | 中 | 使えない | 新しい部分だけできる | 書き方が 2種類になる。1-1 の問題が残る |

### 2-2. 推奨: A 案

理由:

1. 既存コードは全部 Tailwind のクラスで書かれている。A 案なら書き方を変えずに済む。
2. 刷新には新しい色・文字サイズ・余白のクラスが必要。今の CSS には無い（1-1 参照）。
3. 追加は開発用の 2パッケージだけ。公開されるファイルには入らない。
4. ブランド色（紺）とフォントを `@theme` の 1か所で定義できる。
5. 使っていないクラスは自動で出力から外れる。

確認できたこと:

- npm レジストリに到達できる（`https://registry.npmjs.org/`）。
- `npm view tailwindcss version` → `4.3.3`
- `npm view @tailwindcss/vite version` → `4.3.3`
- `@tailwindcss/vite@4.3.3` の peerDependencies は `vite: ^5.2.0 || ^6 || ^7 || ^8`。今の vite は 6.3.5 なので条件を満たす。

確認していないこと:

- 実際の導入とビルド。`npm install` 禁止のため試していない。

### 2-3. 導入手順の案

1. `npm i -D tailwindcss @tailwindcss/vite`
2. `vite.config.ts` に追加する。

   ```ts
   import tailwindcss from '@tailwindcss/vite';
   // plugins: [react(), tailwindcss()],
   ```

3. `src/index.css` をソース CSS に置き換える。

   ```css
   @import "tailwindcss" source(none);
   @source "../index.html";
   @source "./**/*.{ts,tsx}";

   @theme {
     --color-navy: #133455;            /* ロゴの紺。値は 7-4 参照 */
     --font-sans: "Inter Variable", "Noto Sans JP Variable",
                  "Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif;
   }
   ```

   `source(none)` と `@source` は、クラスを探す範囲を限定する指定。書き方は導入時に公式ドキュメントで確認する。

4. `src/styles/globals.css` を削除する。
5. `npm run build` を通す。`design-proposals/_tools/shot.mjs` で画面を撮り、`design-proposals/_current/` と比べる。

### 2-4. 導入時の注意

- Tailwind v4 は、何も指定しないとプロジェクト全体からクラスを探す（`.gitignore` に入っているものは除く）。`design-proposals/` に HTML の試作を置くと、そのクラスも本番 CSS に入る。範囲を `src` と `index.html` に限定するか、`design-proposals/` を `.gitignore` に入れる。
- 不要コード（3章）を先に消す。残したまま導入すると、`ui/` と `OptinetCoUk.tsx` のクラスまで生成される。
- 出力は v4.1.3 から v4.3.3 になる。細部が変わる可能性がある。刷新で見た目を作り直すので影響は小さい。
- 今の CSS には `globals.css` 由来の基本ルールが入っている。`text-*` クラスが無い `h1`〜`h4`・`label`・`button`・`input` に文字サイズと太さを当てるルールである。作り直すときに、残すか捨てるかを決める。
- Tailwind v4 が対応するブラウザは Safari 16.4 以上、Chrome 111 以上、Firefox 128 以上。今の CSS もすでに v4 の出力なので、対応範囲は今と変わらない。
- Tailwind v4 のビルドには Node 20 以上が必要。Netlify 側の Node バージョンを固定する（6章）。

---

## 3. 使われていないもの（削除候補）

### 3-1. ソースファイル

| 対象 | 量 | 根拠 | 判定 |
|---|---|---|---|
| `src/components/ui/*` | 48ファイル、5,110行 | `ui/` の外から import している箇所が 0件。shadcn/ui の部品一式。 | 削除してよい |
| `src/imports/OptinetCoUk.tsx` | 1,804行 | どこからも import されていない。Figma の元テンプレート（英国の別会社のサイト）。他社ロゴ（Siemens、Samsung など）への参照を含む。 | 削除してよい |
| `src/styles/globals.css` | 185行 | どこからも読まれていない（1-2）。 | 削除してよい |
| `src/guidelines/Guidelines.md` | — | Figma Make の雛形のまま。中身はコメントだけ。 | 削除してよい |
| `src/imports/svg-s1g6fsj54f.ts` | 16個のパス | `OptinetWebsite.tsx` が 1個だけ使用（ヒーローのボタンの矢印）。 | 矢印を `lucide-react` のアイコンに替えれば削除できる |
| `src/components/figma/ImageWithFallback.tsx` | 36行 | `IdentityPage.tsx` と `AIFuturePage.tsx` が使用（Unsplash の外部画像用）。 | 外部画像をやめれば削除できる |
| `src/Attributions.md` | — | shadcn/ui と Unsplash の利用表記。 | `ui/` と Unsplash 画像を消したら不要 |
| `src/components/MetadataSpecPage.tsx` | 360行 | `/metadata-spec` で公開中。開発者向けの「メタデータ仕様書」。どこからもリンクされていない。sitemap にも無い。 | 要判断。公開する必要が無ければルートごと削除 |

### 3-2. 使われていない import

| ファイル | 行 | 内容 |
|---|---|---|
| `src/components/AIFuturePage.tsx` | 8 | `import svgPaths from "./imports/svg-w1e8ba7f43"`。このファイルは存在しない。使われていないので、ビルド時に消えてエラーにならない。 |
| `src/components/OptinetWebsite.tsx` | 2 | `ImageWithFallback` |
| 同上 | 5 | `useNavigate` |
| 同上 | 8, 9, 14, 15 | 画像 4枚（`imgDivAfter`、`imgSectionBefore`、`imgSection`、`imgDiv3`） |

### 3-3. 依存パッケージ

`dependencies` は 44個。表示に使われているコードが import しているのは 5個だけ。

**残すもの（5個）**: `react`、`react-dom`、`react-router-dom`、`react-helmet-async`、`lucide-react`

**削除してよいもの（39個）**: 全部 `src/components/ui/` からしか import されていない。

- `@radix-ui/react-*` 26個
- `class-variance-authority`、`clsx`、`tailwind-merge`
- `cmdk`、`embla-carousel-react`、`input-otp`、`next-themes`、`react-day-picker`、`react-hook-form`、`react-resizable-panels`、`recharts`、`sonner`、`vaul`

`devDependencies`（4個）:

| パッケージ | 使用箇所 | 判定 |
|---|---|---|
| `vite` | ビルド | 残す |
| `@vitejs/plugin-react-swc` | ビルド | 残す |
| `sharp` | `scripts/convert-to-webp.mjs`、`scripts/generate-ogp.mjs` | 残す（画像変換と OGP 画像の生成に使う） |
| `@types/node` | `vite.config.ts` の型 | TypeScript を入れるなら残す |

`lucide-react` で使っているアイコンは `Menu`、`X`、`Copy`、`Check` の 4個。

### 3-4. 画像

`src/assets/` は WebP 26枚、合計 1,701,260 バイト。ビルドに入るのは 13枚。

**使われていない 13枚（合計 808,616 バイト）— 削除してよい**

| ファイル（先頭 8文字） | サイズ | 寸法 | 理由 |
|---|---|---|---|
| `d5573f7e` | 267,510 | 1678x1718 | `OptinetCoUk.tsx` だけが参照 |
| `0485830c` | 252,698 | 3028x3259 | `OptinetWebsite.tsx` が import しているが未使用 |
| `b18a2714` | 122,374 | 1561x1395 | 同上 |
| `c0d9a2a2` | 46,956 | 600x750 | `OptinetCoUk.tsx` だけが参照 |
| `65138f15` | 46,078 | 550x700 | `OptinetWebsite.tsx` が import しているが未使用 |
| `8c78747f` | 34,352 | 1440x750 | 同上 |
| `bc28fb05` | 29,270 | 600x600 | `OptinetCoUk.tsx` だけが参照 |
| `7e45ad98` | 2,372 | 155x24 | 同上（他社ロゴ） |
| `c8971a91` | 2,136 | 126x37 | 同上（他社ロゴ） |
| `8b428453` | 1,568 | 147x25 | 同上（他社ロゴ） |
| `2095fb27` | 1,204 | 115x36 | 同上（他社ロゴ） |
| `263922ab` | 1,164 | 95x60 | 同上（他社ロゴ） |
| `622a966d` | 934 | 80x26 | 同上（他社ロゴ） |

**代表メッセージの削除で不要になる 1枚**

| ファイル | サイズ | 寸法 | 内容 |
|---|---|---|---|
| `7f8b555ba34598f5984fe1ba541c469894e07041.webp` | 91,814 | 1345x1791 | 代表の写真。`IdentityPage.tsx` だけが使用 |

**`public/`（中身は全部そのまま公開される）**

| ファイル | サイズ | 参照 | 判定 |
|---|---|---|---|
| `favicon.png` | 32,376（256x256） | `index.html` | 残す |
| `ogp.png` | 160,058（1200x630） | `index.html`、`SEO.tsx` | 残す |
| `ouverse_favi.png` | 196,583（688x864） | 参照 0件 | 削除してよい。現状は公開されている |
| `ouverse-logo-9のコピー.png` | 602,898（1024x1024） | `scripts/generate-ogp.mjs` だけ | `public/` の外へ移す。現状は 603 KB の元画像が公開されている。ファイル名も英数字に変える |

### 3-5. `vite.config.ts` の alias（65行）

alias は、import の名前を別の場所に読み替える設定。

| 種類 | 行数 | 使用状況 | 判定 |
|---|---|---|---|
| バージョン付きパッケージ名（例 `'sonner@2.0.3': 'sonner'`） | 38 | `src/components/ui/` だけが使う書き方 | `ui/` と一緒に削除 |
| `figma:asset/...webp` | 26 | 表示に使われているコードが参照するのは 17行（うち 4行は未使用 import）。残り 9行は `OptinetCoUk.tsx` 用 | import を相対パス（`../assets/xxx.webp`）に変えれば全部削除できる |
| `'@'` → `./src` | 1 | `@/` で始まる import は 0件 | 削除してよい |

alias を全部消すと、`import path from 'path'` と `__dirname` も不要になる。

その他の設定:

- `build.target: 'esnext'`: JS を古いブラウザ向けに変換しない設定。Vite の既定値のほうが対応範囲が広い。行を消すことを勧める（優先度は低い）。
- `resolve.extensions`: 既定値とほぼ同じ。消してよい。
- `server.open: true`: 開発サーバー起動時にブラウザが開く。害は無い。

### 3-6. 削除の確認方法

不要なファイル・依存・`ui/` 用 alias を消すだけなら、ビルド結果は変わらないはずである。
`npm run build` のあと、ファイル名が `index-65HDrRnR.js` と `index-DdtYRB3B.css` のままなら、表示への影響は無いと判断できる。
変わった場合は画面比較で確認する。

---

## 4. TypeScript と lint

### 4-1. 現状

| 項目 | 状態 |
|---|---|
| `tsconfig.json` | 無い |
| `typescript` パッケージ | 無い |
| `@types/react`、`@types/react-dom` | 無い |
| 型チェック | 無い。Vite と SWC は型を消すだけで、検査はしない |
| ESLint / Biome / Prettier | 設定もパッケージも無い |
| テスト | 無い |
| CI（`.github/`） | 無い |
| `package.json` の scripts | `dev` と `build` だけ |

型の間違いは、開発中もビルド時も検出されない。
実例: `AIFuturePage.tsx` 8行目は存在しないファイルを import している。ビルドは通る。

### 4-2. 推奨（最小構成）

1. `npm i -D typescript @types/react@18 @types/react-dom@18`
   - レジストリの最新は `typescript` 7.0.2、`@types/react` 18.3.31、`@types/react-dom` 18.3.7。
2. `tsconfig.json` を追加する。

   ```json
   {
     "compilerOptions": {
       "target": "ES2022",
       "lib": ["ES2022", "DOM", "DOM.Iterable"],
       "module": "ESNext",
       "moduleResolution": "bundler",
       "jsx": "react-jsx",
       "strict": true,
       "noEmit": true,
       "skipLibCheck": true,
       "isolatedModules": true,
       "allowImportingTsExtensions": true,
       "noUnusedLocals": true,
       "types": ["vite/client"]
     },
     "include": ["src"]
   }
   ```

3. `package.json` に `"typecheck": "tsc --noEmit"` を追加する。

最初に `tsc` を実行したときに出ると予想されるエラー（コードを読んだ予測。実行はしていない）:

- `AIFuturePage.tsx` 8行目の存在しない import。
- `figma:asset/...` という import。型定義が無い。相対パスに変えれば解消する。
- `src/components/ui/*` のバージョン付き import。`ui/` を消せば解消する。
- `noUnusedLocals` により、3-2 の未使用 import。

lint は必須ではない。入れるなら Biome（1パッケージで lint と整形ができる）か、ESLint + `typescript-eslint` + `eslint-plugin-react-hooks`。優先度は型チェックより低い。

---

## 5. ビルド結果

`npm run build` は成功した。警告は無い。

- vite v6.3.5、1,641 モジュール、834 ms
- ローカルの Node は v25.2.1、npm は 11.6.2

| ファイル | サイズ | gzip | brotli |
|---|---|---|---|
| `build/index.html` | 4.88 kB | 1.61 kB | — |
| `build/assets/index-65HDrRnR.js` | 280.01 kB | 83.28 kB | 71.3 kB |
| `build/assets/index-DdtYRB3B.css` | 41.86 kB | 6.94 kB | 5.9 kB |
| 画像 13枚（`build/assets/*.webp`） | 合計 892.6 kB | — | — |
| `build/` 全体 | 約 2.2 MB | — | — |

画像の内訳（大きい順）:

| ファイル（先頭 8文字） | サイズ | 寸法 | 用途 |
|---|---|---|---|
| `49d5b296` | 195.43 kB | 3168x1344 | トップのヒーロー背景 |
| `3c063bb0` | 132.70 kB | 2784x1536 | SERVICE 1枚目 |
| `d202f2e6` | 119.58 kB | 3232x1312 | ロゴ（白・透過）。全ページのヘッダー |
| `7f8b555b` | 91.81 kB | 1345x1791 | 代表の写真 |
| `54d328c6` | 89.96 kB | 1251x878 | WORKS セミナー |
| `d90f1788` | 62.44 kB | 1365x751 | WORKS チャットボット |
| `b59cabba` | 55.25 kB | 847x793 | WORKS 背景 |
| `120d1971` | 40.06 kB | 535x289 | ABOUT |
| `8690af00` | 27.27 kB | 742x228 | パートナーロゴ |
| `6c77bed9` | 23.49 kB | 511x293 | SERVICE 3枚目 |
| `040e7adf` | 21.68 kB | 736x192 | パートナーロゴ |
| `6af1b233` | 20.08 kB | 1348x516 | フッター背景 |
| `da3fc9da` | 12.89 kB | 591x331 | SERVICE 2枚目 |

補足:

- JS は 1ファイル。6ページ分が全部入っている。ページごとの分割はしていない。
- トップページが読む自前の画像は 12枚、合計 800,830 バイト。ほかに Unsplash の外部画像を 1枚読む。
- 公開中のサイトが配信しているファイル名は `index-65HDrRnR.js` と `index-DdtYRB3B.css`。今回のビルド結果と同じ。公開中の内容は現在の `main` と一致している。

---

## 6. ホスティングとデプロイ

### 6-1. 確認できたこと

| 項目 | 結果 | 根拠 |
|---|---|---|
| Web の配信 | Netlify | 応答ヘッダー `server: Netlify`、`cache-status: "Netlify Edge"`。A レコード `75.2.60.5` |
| DNS | Xserver | NS が `ns1〜ns5.xserver.jp` |
| メール | Xserver | MX が `sv14149.xserver.jp` |
| SPA の設定 | あり | `public/_redirects` に `/*  /index.html  200` |
| ビルド設定ファイル | 無い | `netlify.toml` も `.github/` も無い。履歴にも無い |
| リモート | `https://github.com/iwatsuki-yuuki/Ouverse_HP.git` | `git remote -v` |

`_redirects` の 1行は、どの URL でも `index.html` を返す指定。`BrowserRouter`（URL でページを切り替える仕組み）に必要。消してはいけない。

### 6-2. デプロイ方法の推測

リポジトリからは確定できない。候補は 2つ。

1. Netlify と GitHub を連携している。`main` に push すると Netlify が `npm run build` を実行し、`build/` を公開する。
2. 手元でビルドし、`build/` を Netlify に手動でアップロードしている。

PR をマージした履歴（#1、#2）があるので、1 の可能性が高いと考える。
確認場所は Netlify の管理画面の「Build & deploy」。

1 の場合の注意:

- `main` への push がそのまま本番公開になる。刷新は別ブランチで作業する。
- PR を作ると Netlify が確認用 URL（Deploy Preview）を作る。公開前の確認に使える。

### 6-3. 直したほうがよい点

- **キャッシュ**: `/assets/*` の応答が `cache-control: public,max-age=0,must-revalidate`。再訪のたびにサーバーへ確認が走る。ファイル名にハッシュが付いているので、長期キャッシュにできる。`public/_headers` を追加する。

  ```
  /assets/*
    Cache-Control: public, max-age=31536000, immutable
  ```

  Web フォントを自前で配信する場合は、この設定が必須になる（7章）。

- **404**: 存在しない URL でも 200 が返り、画面は空白になる。`https://ouverse.co.jp/__nope__` で確認した。`App.tsx` に `path="*"` のルートが無い。404 用のページを追加する。
- **ビルド設定の固定**: `netlify.toml` を追加し、ビルドコマンド・公開フォルダ・Node のバージョンを書く。設定がリポジトリに残る。
- **SNS のプレビュー**: ページごとの title と OGP は、ブラウザで JS が動いたあとに書き換わる（`react-helmet-async`）。X や LINE のクローラーは JS を実行しない。そのため全ページで `index.html` の OGP が使われる。今回の刷新の範囲外だが、把握しておく。

---

## 7. フォント

### 7-1. 現状

- `index.html` にフォントの `<link>` が無い。
- CSS に `@font-face` が無い。フォントのパッケージも無い。
- クラスでは `Space Grotesk`（90か所）と `Orbitron`（9か所）を指定している。読み込まれていないので、ブラウザ既定の `sans-serif` になる。
- クラスが無い本文は `ui-sans-serif, system-ui, sans-serif`。
- 結果として、文字の見た目は OS によって違う。Mac ではヒラギノ。Windows では別のフォント。
- `Space Grotesk` と `Orbitron` には日本語の字が無い。仮に読み込んでも、日本語は OS のフォントのままになる。

### 7-2. 日本語 Web フォントの実測（2026-10-05）

日本語フォントは字数が多い。Google Fonts は 1つのフォントを約 120 個のファイルに分けて配信する。ブラウザは、ページに出てくる字を含むファイルだけを取得する（`unicode-range` という仕組み）。

**CSS の大きさ**

| 取得方法 | CSS | `@font-face` の数 | フォントファイル数 |
|---|---|---|---|
| Google Fonts `Noto Sans JP:wght@100..900`（可変） | 115 KB（gzip 30 KB） | 124 | 124 |
| Google Fonts `Noto Sans JP:wght@400;500;700`（太さを列挙） | 344 KB（gzip 92 KB） | 372 | 124（可変と同じファイル） |
| Fontsource `@fontsource-variable/noto-sans-jp` 5.3.0 | 105 KB（gzip 31 KB） | 124 | 124 |
| Google Fonts `Zen Kaku Gothic New:wght@400;700` | 226 KB（gzip 58 KB） | 242 | 242 |
| Google Fonts `Inter:wght@100..900`（欧文） | 2.5 KB | 7 | 欧文は 1ファイル |

可変フォント（バリアブルフォント）は、1つのファイルに全部の太さが入ったフォント。

**今の文面で必要になる量**

今のページの文字を取り出して、必要なファイルを計算した。

| フォント | 対象 | 必要なファイル | 合計 |
|---|---|---|---|
| Noto Sans JP（可変） | トップページ（466 種類の字） | 35 | 734 KB |
| Noto Sans JP（可変） | 公開 5ページ全部（731 種類の字） | 44 | 917 KB |
| Zen Kaku Gothic New 400 + 700 | トップページ | 最大 70 | 最大 630 KB |
| Inter（可変） | 英数字 | 1 | 47 KB |

Zen の値は、全部の字を 2つの太さで使う前提の上限値。

比較: 今のトップページは JS 71 KB（brotli）+ CSS 6 KB + 画像 801 KB。
日本語 Web フォントを入れると、初回の転送量が約 730 KB 増える。

### 7-3. 性能面の注意

**分割配信**

- 日本語フォントは 1種類にする。2種類にすると量が 2倍になる。
- 可変フォントがある書体では、Google Fonts の URL を `wght@100..900` のような範囲指定にする。太さを列挙すると CSS が 3倍になる（上の表）。配信されるフォントファイルは同じ。
- 可変フォントが無い書体は、太さ 1つごとにファイル一式が増える。太さは 2つまでにする。
- 分割されたファイルを `preload` しない。どのファイルが必要かはページの文面で変わる。
- 自分で字を絞る処理（サブセット化）は不要。分割配信が同じ役目をする。

**preconnect**（先に接続だけ済ませる指定）

Google Fonts を `<link>` で読む場合は、`index.html` の `<head>` に 2行入れる。

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

- 2行目の `crossorigin` は必須。無いと接続が再利用されない。
- Google Fonts の CSS（gzip 30 KB）は描画を止める。別サーバーへの接続も 2つ増える。

**font-display**（フォントが届くまでの表示方法）

- `swap`: 先に OS のフォントで表示し、届いたら差し替える。文字はすぐ読める。差し替えの瞬間に見た目が変わる。分割配信では、差し替えがファイルごとに起きる。
- `optional`: 短時間で届かなければ OS のフォントのままにする。差し替えは起きない。初回訪問では Web フォントが出ないことが多い。
- 推奨は `swap`。Google Fonts は URL に `&display=swap` を付ける。Fontsource は初期値が `swap`（CSS で確認済み）。
- 差し替え時の変化を小さくするため、代替フォントを明示する。例: `"Hiragino Sans", "Yu Gothic", "Meiryo", sans-serif`。

**自前配信と Google Fonts の比較**

| | Google Fonts の `<link>` | Fontsource で自前配信 |
|---|---|---|
| 導入 | `index.html` に 3行 | `npm i` して CSS か `main.tsx` で import |
| 接続先 | 外部 2つが増える | 増えない（Netlify だけ） |
| CSS | 外部から別に取得（gzip 30 KB） | 本体の CSS に入る（gzip 31 KB 増） |
| ビルド結果 | 変わらない | woff2 が 124 個増える。取得されるのは必要な分だけ |
| キャッシュ | Google 側で長期 | `_headers` の設定が必要（6-3）。無いと再訪のたびに数十件の確認が走る |

今のブラウザは、キャッシュをサイトごとに分ける。「他のサイトで読んだ Google Fonts が使い回される」効果は無い。

推奨: Fontsource の可変フォントで自前配信し、`_headers` を同時に入れる。手間を減らしたい場合は Google Fonts の `<link>` でもよい。その場合は preconnect 2行、範囲指定、`display=swap` を守る。

**別案: 日本語は OS のフォント、英数字だけ Web フォント**

- 増えるのは 1ファイル、47 KB。
- 日本語の見た目は OS ごとに変わる（Mac と iPhone はヒラギノ、Windows と Android は別のフォント）。
- どちらにするかはデザイン案の判断。見た目の統一を優先するなら日本語 Web フォント、速度を優先するならこの案。

### 7-4. ロゴ画像についての技術メモ

- `src/assets/d202f2e6....webp`: 白・透過あり・3232x1312・119.6 kB。表示は高さ 28〜40 px。大きすぎる。絵の周囲に透明の余白がある（絵の範囲は 2516x1205、左に 477 px の余白）。
- `public/ouverse-logo-9のコピー.png`: 紺・1024x1024・602.9 kB。透過が無い（RGB の 3チャンネル）。背景は白（ほぼ `#FFFFFF`）。絵の範囲は 705x357。
- 紺の色を画素から測った。最も多い値は `#133455` 付近（平均は `#123353`）。依頼文の `#16365A` より少し暗い。
- 明るい背景のデザインにする場合、「紺・透過あり」のロゴが必要。今は無い。作り方は 2つ。
  1. SVG で作り直す（数 kB。どの大きさでも鮮明）。
  2. 白・透過ありの WebP を `sharp` で紺に塗り替え、余白を切り落として小さく書き出す。
- 2つの画像は同じ絵柄に見えるが、縦横比が少し違う（2.09 と 1.97）。同一かどうかは未確認。

---

## 8. git の状態

| 項目 | 状態 |
|---|---|
| ブランチ | `main` |
| HEAD | `0dc4a6a`「画像最適化（PNG→WebP、92%削減）とOGP画像追加」（2026-04-29） |
| `origin/main` との差 | 無し（手元の記録で比較。`git fetch` はしていない） |
| コミット数 | 17（最初は 2025-12-15） |
| ステージ済みの変更 | 無し |
| 未ステージの変更 | 削除 26件。全部 `src/assets/*.png` |
| 未追跡 | `.claude/`、`design-proposals/` |

### 8-1. PNG 26件の削除

- HEAD のコミットで WebP を追加し、import も `.webp` に変えた。PNG の削除はそのコミットに入っていない。
- PNG はディスク上にはもう無い。git には残っている（合計 22,526,012 バイト）。
- `.png` を参照しているコードは無い（`OptinetCoUk.tsx` 内の `data-name` 属性の文字列だけ）。
- 削除をコミットしても、ビルドと表示に影響は無い。

推奨: 刷新の作業を始める前に、この削除だけを 1つのコミットにする。刷新の差分に混ざらない。

補足: `.git` は 25 MB。削除をコミットしても履歴に PNG が残るので、小さくはならない。対処は不要。

### 8-2. 未追跡のフォルダ

- `design-proposals/` は 20 MB（`_current` 14 MB、`_reference` 6 MB）。大半はスクリーンショットの PNG。
- `public/` の外にあるので、公開はされない。
- コミットするかどうかを決める。しない場合は `.gitignore` に追加する。2-4 の理由でも、追加しておくと安全。
- `.claude/launch.json` は開発サーバーの起動設定。コミットするかどうかは任意。

---

## 9. 代表メッセージの削除で触る場所

対象は `/identity` ページ。

| 場所 | 内容 | 対応 |
|---|---|---|
| `src/components/IdentityPage.tsx` 71〜127行 | `FoundersMessageSection`。写真、「FOUNDER'S MESSAGE」、本文、署名、経歴 | 関数ごと削除 |
| 同 277行 | `<FoundersMessageSection />` | 削除 |
| 同 8行 | `founderImage` の import | 削除 |
| 同 271行 | SEO の説明文に「代表メッセージ」とある | 文面を直す |
| `src/assets/7f8b555b....webp` | 代表の写真（91.8 kB） | 削除 |
| `vite.config.ts` | 上の画像の alias 1行 | 削除 |

注意:

- このセクションに、ページ唯一の `h1`（「ABOUT US」）と副題がある。固定ヘッダーを避けるための上の余白（`pt-24 md:pt-32`）もここにある。削除すると、次の MVV セクションがヘッダーの下に潜る。ページの見出しと余白を作り直す必要がある。
- トップページ ABOUT の「Our Story」ボタン（`OptinetWebsite.tsx` 162〜167行）は `/identity` へのリンク。ページは MVV と FUTURE で残るのでリンクは有効。ボタンの文言は見直しの対象。
- `public/sitemap.xml` の `/identity` はそのままでよい。

代表メッセージではないので、指示が無ければ残すもの:

- 会社概要の「代表取締役 岩月 優樹」（`OptinetWebsite.tsx` 180行）
- `index.html` 53〜57行の構造化データ `founder`

確認事項: コード上の氏名は「岩月 優樹」。依頼文では「岩月祐希」と書かれている。コードは変更しない。どちらが正しいかは本人に確認する。

---

## 10. 刷新と一緒に直すとよい点（技術面）

**構造**

- `Header` が 6ファイルに、`Footer` が 3ファイルに別々に書かれている。共通部品にまとめる。まとめないと、デザイン変更のたびに 6か所を直すことになる。
- 色・フォント・余白を `@theme` の変数にまとめる（1-3）。

**色の指定が残る場所**

- `index.html` 14行と `src/components/SEO.tsx` 72行の `theme-color` が `#42ea95`。新しい色に変える。

**画像**

- `FadeInImage` は全部の画像を透明で描画し、JS が動いたあとに表示する。ヒーロー画像（`priority`）も同じ。最初の表示が遅れる。最初に見える画像にはフェードを使わない。
- `<img>` に `width` と `height` が無い。読み込み時にレイアウトがずれる。指定する。
- Unsplash の外部画像を 4か所で直接読んでいる（`OptinetWebsite.tsx` 312行、`IdentityPage.tsx` 243行、`AIFuturePage.tsx` 77行と 119行）。外部の都合で消える可能性がある。自前の画像に替える。
- ロゴの `alt` が 9か所で「Youverse」になっている。ABOUT の画像の `alt` は「About Optinet」。テンプレートの名残。直す。

**リンクとページ**

- ナビの「Contact」は `#contact` に飛ぶ。`#contact` はフッター。問い合わせのセクションは `#contact-form`。行き先を合わせる。
- 404 ページが無い（6-3）。
- `/metadata-spec` が公開されている（3-1）。

**メタ情報**

- `public/sitemap.xml` の `lastmod` が全部 `2025-01-27`。会社設立（2025年7月）より前の日付。更新する。
- `index.html` の構造化データに `SearchAction`（サイト内検索）がある。検索機能は無い。削除する。
- フッターの「© 2025」が 3か所に直書きされている。

**設定**

- `package.json` の `name` が「Ouverse_webサイト構築」。npm の命名規則では英小文字にする。`private` なので実害は無い。
- `README.md` は Figma Make の雛形のまま。デプロイ方法を書き足す。

---

## 11. 推奨する作業順

1. PNG 26件の削除を単独でコミットする。`design-proposals/` の扱いを決める。
2. Netlify の管理画面でデプロイ方法を確認する。作業用ブランチを作る。
3. 不要なコード・依存・画像・alias を削除する（3章）。ビルド結果のファイル名が変わらないことを確認する（3-6）。
4. `tailwindcss` と `@tailwindcss/vite` を導入する（2-3）。画面を撮って導入前と比べる。
5. `typescript` と `tsconfig.json` を追加し、`tsc --noEmit` を通す（4-2）。
6. フォント、色の変数、共通の Header / Footer を用意する。
7. 各ページを新しいデザインにする。代表メッセージを削除する（9章）。
8. `_headers`、`netlify.toml`、404 ページ、`theme-color`、sitemap を直す。
9. Deploy Preview で確認してから `main` に入れる。

3 と 4 を刷新より先に行う理由: 見た目を変えない変更と、見た目を変える変更を分けるため。問題が出たときに原因を切り分けられる。

---

## 12. 未確認のこと

- Tailwind 4.3.3 の実際の導入とビルド。`npm install` 禁止のため試していない。確認したのは peerDependencies だけ。
- Netlify のビルド設定と、GitHub 連携の有無。管理画面でしか分からない。
- `origin/main` が最新かどうか。`git fetch` はしていない。
- `tsc` を実行した場合の実際のエラー。4-2 の一覧は予測。
- Windows と Android の実機での文字の見え方。
- フォントの転送量は今の文面での計算。文面が変われば変わる。
- ロゴ 2種類が同じ絵柄かどうか（7-4）。
