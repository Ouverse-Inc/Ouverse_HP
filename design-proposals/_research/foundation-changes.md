# 刷新前のコード整理（foundation）

- 作業日: 2026-10-09
- ブランチ: `redesign-3d`（作業ツリーのみ。コミットはしていない）
- 方針: 見た目を変えない。例外は依頼された削除（代表メッセージ）と、新しく足した 404 ページだけ。

---

## 1. 結論

- 型チェック（`npm run typecheck`）とビルド（`npm run build`）は両方通る。
- 見た目が変わったのは 3 か所だけ。意図した変更である。
  1. `/identity` から代表メッセージが消えた。見出し「ABOUT US」は残した。
  2. トップの About のボタンが「OUR STORY」から「企業理念を見る」になった。
  3. 存在しないパスで 404 ページが出るようになった（前は真っ白）。
- `/ai-future`、`/privacy`、`/security` は、変更前と画素単位で同じ（差 0 px）。
- 下層ページから `/#about` などへのリンクが、該当の場所まで移動するようになった。
- CSS のビルド結果は変更前と同じファイル（`index-DdtYRB3B.css`）。

---

## 2. 削除したもの

### 2.1 ファイル（68 件削除、1 件移動）

| 対象 | 件数 | 理由 |
|---|---|---|
| `src/components/ui/` | 48 | shadcn/ui（UI 部品集）の部品一式。どこからも import されていない |
| `src/imports/OptinetCoUk.tsx` | 1 | Figma の元テンプレート（英国の別会社のサイト）。未使用 |
| `src/imports/svg-s1g6fsj54f.ts` | 1 | 使っていたのは矢印 1 個だけ。その 1 本のパスを `OptinetWebsite.tsx` の定数 `ARROW_PATH` に移した |
| `src/styles/globals.css` | 1 | どこからも読まれていない |
| `src/guidelines/Guidelines.md` | 1 | Figma Make の雛形のまま |
| `src/Attributions.md` | 1 | 3.4 で理由を書く |
| `src/components/MetadataSpecPage.tsx` | 1 | `/metadata-spec` のページ。ルートも消した |
| `src/assets/*.webp` | 14 | 2.2 の表 |
| `public/ouverse-logo-9のコピー.png` | 移動 | `scripts/assets/ouverse-logo.png` に移した（3.3） |

### 2.2 画像（14 枚、合計 900,430 バイト）

`src/assets` は 26 枚から 12 枚になった。

| ファイル（先頭 8 文字） | 理由 |
|---|---|
| `d5573f7e` `c0d9a2a2` `bc28fb05` | `OptinetCoUk.tsx` だけが参照していた |
| `7e45ad98` `c8971a91` `8b428453` `2095fb27` `263922ab` `622a966d` | 他社ロゴ。`OptinetCoUk.tsx` だけが参照していた |
| `0485830c` `b18a2714` `65138f15` `8c78747f` | トップで import されていたが使われていなかった |
| `7f8b555b` | 代表の写真（代表メッセージの削除） |

`design-proposals/` の試作が参照している 4 枚（`040e7adf` `54d328c6` `8690af00` `d202f2e6`）は、サイトでも使っているので残っている。

補足: 依頼にあった `grep -rho "src/assets/[0-9a-f]*\.webp" design-proposals` を実行すると、代表の写真 `7f8b555b` も出てくる。出どころは `_research/` の調査メモ 3 本で、ファイル名を文章として書いているだけである。試作の HTML は参照していない。そのため削除した。

### 2.3 依存パッケージ（39 個）

全部 `src/components/ui/` からしか import されていなかった。削除前に、`src`・`scripts`・`vite.config.ts`・`index.html`・`design-proposals` を grep し、使っている箇所が 0 件であることを確認した。

- `@radix-ui/react-*` 26 個（accordion、alert-dialog、aspect-ratio、avatar、checkbox、collapsible、context-menu、dialog、dropdown-menu、hover-card、label、menubar、navigation-menu、popover、progress、radio-group、scroll-area、select、separator、slider、slot、switch、tabs、toggle、toggle-group、tooltip）
- `class-variance-authority`、`clsx`、`tailwind-merge`
- `cmdk`、`embla-carousel-react`、`input-otp`、`next-themes`、`react-day-picker`、`react-hook-form`、`react-resizable-panels`、`recharts`、`sonner`、`vaul`

残った依存:

| 区分 | パッケージ |
|---|---|
| dependencies | `react`、`react-dom`、`react-router-dom`、`react-helmet-async`、`lucide-react`、`three` |
| devDependencies | `vite`、`@vitejs/plugin-react-swc`、`sharp`、`@types/node`、`typescript`（追加）、`@types/react`（追加）、`@types/react-dom`（追加） |

### 2.4 その他

- `vite.config.ts` の alias（import の名前を別の場所に読み替える設定）を 65 行から 1 行（`'@'`）にした。バージョン付きの名前（例 `'sonner@2.0.3'`）を使っていたのは `ui/` だけだったので、import 側の書き換えは不要だった。
- `/metadata-spec` のルートを消した。今は 404 ページが出る。
- `index.html` の JSON-LD（検索エンジン向けの構造化データ）から `SearchAction` を外した。サイトに検索機能は無い。
- `AIFuturePage.tsx` の、存在しないファイルの import（`./imports/svg-w1e8ba7f43`）を消した。
- 使われていない import を消した（`OptinetWebsite.tsx` の `ImageWithFallback`、`useNavigate`、画像 4 枚）。

---

## 3. 追加したもの・直したもの

### 3.1 型チェック

- 追加したパッケージ: `typescript@6.0.3`、`@types/react@18.3.31`、`@types/react-dom@18.3.7`（すべて devDependencies）。
- `tsconfig.json` を追加した。主な設定は `strict`、`noEmit`、`jsx: react-jsx`、`moduleResolution: bundler`、`types: ["vite/client"]`、`noUnusedLocals`、`noUnusedParameters`。対象は `src` だけ。`'@'` の alias に合わせて `paths` も書いた。
- `src/vite-env.d.ts` を追加した（Vite の型の読み込み）。
- `package.json` に `"typecheck": "tsc --noEmit"` を足した。

最初に型チェックをかけたときのエラーは、表示に使うファイルで 9 件だった（`ui/` と `imports/` を含めると 87 件）。全部直した。

| ファイル | 内容 | 直し方 |
|---|---|---|
| `AIFuturePage.tsx` 8 行目 | 存在しないファイルの import（2 件） | 行を削除 |
| `OptinetWebsite.tsx` 2・5・8・9・14・15 行目 | 使われていない import（6 件） | 行を削除 |
| `OptinetWebsite.tsx` 348 行目 | `FadeInImage` に `style` を渡していたが、部品側が受け取らない | `style` を外した（3.5 の 1） |

`figma:asset/...` の import は、`vite/client` の型（`*.webp` の宣言）に一致するため型エラーにはならなかった。依頼どおり相対パス（`../assets/xxx.webp`）に書き換えた。

### 3.2 ハッシュ付き URL への移動（`ScrollToTop.tsx`）

- 前: ページが変わると一番上に戻すだけだった。`/identity` から「About」を押すと、URL は `/#about` になるが位置はトップの一番上だった。
- 今: ハッシュがあれば、その id の要素までスクロールする。ハッシュが無ければ今までどおり一番上に戻す。
- 要素がまだ無い場合は、最大 60 フレーム（約 1 秒）待って探す。
- 画像には幅と高さの指定が無い。読み込まれると下の要素が押し下げられ、移動先がずれる（調査では約 90〜200 px）。そこで、移動後 3 秒間は、画像が読み込まれるたびに位置を合わせ直す。利用者がスクロールやキー操作をしたら、合わせ直しをやめる。
- 移動先の上端は画面の上端に来る。固定ヘッダー（PC で 73 px）の下に隠れる量は、トップページ内のリンク（`<a href="#about">`）と同じである。今の動きに合わせた。

### 3.3 404 ページ（`NotFoundPage.tsx`、`path="*"`）

- 黒背景、緑の小見出し「404 NOT FOUND」、見出し「ページが見つかりません」、トップへのボタン。ポリシーページの見出しと同じ部品・色を使った。
- `<meta name="robots" content="noindex">` を付けた。title は「ページが見つかりません | 株式会社オウバース」。
- 共通の `SEO` 部品は使っていない。`SEO` は canonical（正規の URL）を必ずトップにしてしまうため。
- 使ったクラスは全部 `src/index.css` に定義済みであることを確認した（`index.css` は Tailwind の出力を固めたもので、無いクラスは効かない）。

### 3.4 代表メッセージの削除（content-inventory.md 9.1 のとおり）

| # | 対応 |
|---|---|
| 1 | `FoundersMessageSection` を削除した |
| 2 | h1「ABOUT US」と副題を、新しい `PageHeader` に移した。副題は「私たちの原点と、描く未来」から「私たちの考えと、描く未来」に変えた |
| 3 | 上余白 `pt-24 md:pt-32` を `PageHeader` に引き継いだ。下余白は `pb-12`（48 px）にした |
| 4・8 | 代表の写真の import と alias を消した |
| 5 | `<FoundersMessageSection />` の呼び出しを `<PageHeader />` に替えた |
| 6 | SEO の description から「代表メッセージ、」を外した。今の文は「株式会社オウバースの企業理念とビジョン。ミッション・ビジョン・バリューをご紹介します。」 |
| 7 | 代表の写真 `7f8b555b….webp` を削除した |
| 9 | トップの About のボタン「Our Story」を「企業理念を見る」に変えた |

会社概要の「代表取締役 岩月 優樹」と、`index.html` の JSON-LD の `founder` は残した（9.3 の考え方のとおり）。

`src/Attributions.md` は削除した。中身は 2 行で、shadcn/ui（MIT ライセンス）と Unsplash の利用表記だった。

- shadcn/ui のコードは `ui/` と一緒に全部消えた。MIT ライセンスの表記義務は、コードを含む場合だけにかかる。
- Unsplash のライセンスは、クレジット表記を必須にしていない。
- このファイルはビルドにも画面にも出ていなかった。

### 3.5 その他の修正

1. ロゴの alt「Youverse」を「株式会社オウバース」にした（8 か所。9 か所目は削除した `/metadata-spec`）。変数名も `logoYouverse` から `logoOuverse` にした。
2. About 画像の alt「About Optinet」を「工場でタブレットを見ながら話すスーツの男性と作業服の男性」にした（画像の内容をそのまま書いた）。
3. `public/sitemap.xml` の `lastmod` を 5 件とも `2026-10-09` にした。`/metadata-spec` は元から載っていなかった。
4. `public/ouverse-logo-9のコピー.png`（603 KB、公開されていた）を `scripts/assets/ouverse-logo.png` に移した。`scripts/generate-ogp.mjs` の読み込み先を直した。直した後のスクリプトを一時ファイルへ出力させて試し、今の `public/ogp.png` と画素が完全に一致することを確かめた。
5. `google-site-verification` と、他の JSON-LD（Organization、LocalBusiness、WebSite の name と url）は変えていない。

---

## 4. 残したもの・判断と理由

| 対象 | 判断 | 理由 |
|---|---|---|
| `public/ouverse_favi.png`（197 KB） | 残した | サイトからは使われていない。ただし `design-proposals/midnight/index.html` が `url(/ouverse_favi.png)` で 4 か所使っている。消すとこの試作が壊れる。試作が要らなくなったら消してよい |
| `@types/node` | 残した | `vite.config.ts` の `path` と `__dirname` の型に要る。`tsconfig.json` の対象は `src` だけなので、型チェックには影響しない |
| `src/components/figma/ImageWithFallback.tsx` | 残した | `/identity` と `/ai-future` の Unsplash 画像（外部画像）で使っている |
| `vite.config.ts` の `'@'` alias、`resolve.extensions`、`build.target`、`server` | 残した | 依頼の範囲外。`@/` で始まる import は今 0 件 |
| `typescript` の版 | 6.0.3 にした | npm の最新は 7.0.2（Go で書き直された版）。7 系は JS から呼ぶ API がまだ無く、lint（ESLint と typescript-eslint）や一部のエディタ連携が使えない可能性がある。6 系はそれらと組み合わせられる。型チェックの結果は同じ |
| `FadeInImage` の `fetchPriority` | 残した | React 18 がコンソールに警告を出す（全ページで 1 件）。見た目には影響しない。直すと型定義と合わなくなるので、刷新で部品を作り直すときに直す |
| `src/index.css` | 変えていない | ビルド後の CSS のファイル名（`index-DdtYRB3B.css`）が変更前と同じ |
| プライバシーポリシー、セキュリティポリシーの文面 | 変えていない | 依頼どおり。変更はロゴの alt と import だけ |

### 4.1 見た目を変えないために外した指定

`OptinetWebsite.tsx` の WORKS で、2 枚目の画像（セミナーの写真）に `style={{ filter: 'brightness(1.15) contrast(1.1) saturate(1.05)' }}` が渡されていた。`FadeInImage` は `style` を受け取らないので、この指定は一度も画面に反映されていなかった。型エラーになるため外した。画面は変わらない。写真を明るくしたい意図があったと思われるので、刷新のときに判断する。

---

## 5. 確認結果

### 5.1 型チェックとビルド

| 項目 | 変更前 | 変更後 |
|---|---|---|
| `npm run typecheck` | 仕組みが無い | エラー 0 件 |
| `npm run build` | 成功 | 成功（警告なし） |
| モジュール数 | 1,641 | 1,639 |
| JS | `index-65HDrRnR.js` 280.01 kB（gzip 83.28 kB） | `index-BxsKdwUA.js` 266.01 kB（gzip 79.78 kB） |
| CSS | `index-DdtYRB3B.css` 41.86 kB | 同じファイル名・同じ大きさ |
| ビルドに入る画像 | 13 枚 | 12 枚（代表の写真が減った） |

### 5.2 画面の撮影

`node design-proposals/_tools/shot.mjs <url> /tmp/ouverse-foundation/<名前>` で、全ルートを PC（1440 px 幅）とスマホ（390 px 幅）で撮った。変更前の画像は、作業の最初に `/tmp/ouverse-foundation/before/<名前>` に撮っておいた。両方を画素単位で比べた。

| ルート | 撮影先 | 結果 |
|---|---|---|
| `/` | `top` | スマホ: 差はボタン 1 個の範囲だけ（4,756 px）。PC: 下の補足を参照 |
| `/ai-future` | `ai-future` | PC・スマホとも差 0 px |
| `/identity` | `identity` | 代表メッセージが消えた。見出しと MVV と FUTURE は残っている。崩れなし |
| `/privacy` | `privacy` | PC・スマホとも差 0 px |
| `/security` | `security` | PC・スマホとも差 0 px |
| `/__nope__` | `notfound` | 前は真っ白。今は 404 ページ |
| `/metadata-spec` | `notfound-metadata-spec` | 404 ページ |

どのページも横方向のはみ出しは 0 px。コンソールのエラーは `fetchPriority` の警告 1 件だけで、変更前と同じ。

補足（トップの PC）: `shot.mjs` で撮ると、WORKS の 2・3 枚目やパートナーのロゴが写らないことがある。`FadeInImage` は画面に入ったときに表示する作りで、撮影時の速いスクロールでは表示の合図が来ないことがあるためである。変更前のコードを別のポート（3100）で動かして同じ確認を 5 回したところ、4 回で同じ現象が出た。変更前からある現象で、今回の変更によるものではない。

そこで、ゆっくりスクロールする方法で変更前と変更後を撮り直して比べた。

| 比較 | PC の差 | スマホの差 |
|---|---|---|
| 変更前と変更後 | 0.311% | 4,756 px（ボタンの範囲だけ） |
| 変更後と変更後（同じものを 2 回撮った揺れ） | 0.294% | 0 px |

PC の差は、同じものを 2 回撮ったときの揺れ（画像の描画の細かな違い）とほぼ同じである。差がある場所を拡大して並べ、目で見ても違いが無いことを確かめた。`/identity` の MVV と FUTURE も、変更前と並べて目で見て同じだった（差は小数点以下の位置ずれによる文字のにじみだけ）。

### 5.3 ハッシュ付きリンク

Playwright（ブラウザを自動で動かす道具）で、実際にリンクを押して確かめた。「移動先の位置」は、移動先の要素の上端と画面の上端との距離。0 なら移動先が画面の一番上にある。

| 操作 | URL | 移動先の位置（0.4 秒後 → 2.9 秒後） |
|---|---|---|
| `/identity` のヘッダー「About」 | `/#about` | 0 px → 0 px |
| `/identity` のヘッダー「Company」 | `/#company` | 1 px → 1 px |
| `/identity` のヘッダー「Contact」 | `/#contact` | 567 px → 567 px（フッターはページの最後なので、それ以上は下がらない） |
| `/ai-future`「オウバースの提供サービスを見る」 | `/#service` | 0 px → 0 px |
| `/privacy` のフッター「会社概要」 | `/#company` | 1 px → 1 px |
| `/security` のフッター「事例紹介」 | `/#works` | 1 px → 1 px |
| `/identity` のスマホメニュー「Works」 | `/#works` | 0 px → 0 px |
| アドレスバーに `/#works` を直接入力 | `/#works` | 1 px → 1 px |
| トップのヘッダー「About」（ページ内リンク） | `/#about` | 0 px → 0 px |
| トップの「企業理念を見る」 | `/identity` | 一番上（scrollY 0） |

- 合わせ直しを入れる前は、`/security` から `/#works` に移ると、画像の読み込みで 205 px ずれていた。今はずれない。
- 移動の直後にマウスホイールで上へ動かすと、その位置のまま止まる（3 秒後も引き戻されない）ことを確かめた。
- 存在しない id（`/#あ`）や壊れたハッシュでもエラーは出ない。

### 5.4 試作への影響

- `design-proposals/` の中は、このファイルの追加以外は変更していない。
- 3D の試作 5 つと midnight は、開発サーバーで HTTP 200 を返す。`three` の読み込み（`/node_modules/.vite/deps/three.js`）も 200。
- 試作が参照する画像（`src/assets` の 4 枚、`/ouverse_favi.png`、`/favicon.png`）は全部 200。
- 開発サーバー（ポート 3000）は止めていない。`vite.config.ts` の変更で Vite が自動で再起動したが、同じポートですぐに戻った。

---

## 6. 刷新で気をつけること

1. **CSS に無いクラスは今も効かない。** `src/index.css` は Tailwind の出力を固めたファイルのまま。新しいクラスを使う前に `tailwindcss` と `@tailwindcss/vite` を入れる（tech-audit.md 2 章）。不要コードは今回消したので、入れたときに余計なクラスは生成されない。`design-proposals/` を探索範囲から外すことは忘れない（tech-audit.md 2-4）。
2. **ヘッダーとフッターは今も各ページに別々にある。** 404 ページの分でヘッダーは 6 個（トップ、`/ai-future`、`/identity`、`/privacy`、`/security`、404）。共通部品にまとめる。
3. **固定ヘッダーの下に移動先が隠れる。** ハッシュで移動すると、セクションの上端がヘッダー（PC 73 px）の下に入る。刷新ではセクションに `scroll-margin-top` を付けるか、ヘッダーの高さ分を引いてスクロールする。
4. **`#contact` はフッター、`#contact-form` はお問い合わせセクション。** ヘッダーの「Contact」はフッターに飛ぶ。刷新で id をそろえる（content-inventory.md 6.1）。
5. **画像に幅と高さが無い。** 今回は `ScrollToTop` 側で合わせ直したが、根本の対策は `<img>` に `width` と `height` を付けること。そうすれば 3 秒の合わせ直しは不要になる。
6. **`FadeInImage` は画面に入るまで画像を透明にする。** 最初に見える画像（ヒーロー）にもかかっている。自動撮影で画像が写らない原因にもなっている。刷新で作り直す。
7. **404 は HTTP 200 のまま。** Netlify の `public/_redirects` が全パスに `index.html` を 200 で返すため。今は `noindex` で検索結果に出ないようにしている。本当の 404 を返すには、Netlify 側の設定（存在するパスだけを `index.html` に流し、それ以外を 404 にする）が要る。
8. **`/identity` の見出しは仮のもの。** 代表メッセージを消した後の下余白は `pb-12` にした。ページが MVV と FUTURE の 2 つだけになったので、トップへ統合するかどうかを決める（content-inventory.md 9.2）。
9. **`vite` 6.3.5 に既知の脆弱性がある。** `npm audit` で high が 9 件出る。多くは開発サーバーに関するもの。`vite` を 6.4 系以上に上げると直る。今回は範囲外なので触っていない。
10. **`public/ouverse_favi.png` は midnight の試作だけが使っている。** 試作を片付けるときに一緒に消す。
11. **セミナー写真の明るさ補正は効いていなかった**（4.1）。明るくするなら、画像そのものを直すか、部品に `style` を渡せるようにする。
12. **`scripts/generate-ogp.mjs` の最後の行は「NaNKB」と表示する。** 前からある表示の不具合で、生成される画像には影響しない。
