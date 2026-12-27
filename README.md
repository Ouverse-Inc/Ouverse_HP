# 株式会社オウバース コーポレートサイト

株式会社オウバース（Ouverse Inc.）のサイトです。和歌山県橋本市の AI・DX 支援の会社です。

- 公開先: https://ouverse.co.jp
- 作り: React 18、Vite 6、react-router-dom 7、react-helmet-async、three.js。TypeScript の型チェックあり。
- CSS: 素の CSS（CSS 変数と、部品ごとの `.css`）。Tailwind は使わない。
- 配信: Netlify。

---

## 公開のしかた（先に読む）

**`main` に push すると、Netlify が自動でビルドして公開します。push がそのまま本番になります。**

- 作業は別のブランチで行い、PR を作ります。Netlify が確認用の URL（Deploy Preview）を作るので、そこで見てからマージします。
- ビルドの出力先は `build/` です（`vite.config.ts` の `outDir`）。Netlify 側は「ビルドのコマンド `npm run build`、公開するフォルダ `build`」の設定になっている必要があります。
- ビルドの設定は Netlify の管理画面（Build & deploy）にあります。リポジトリに `netlify.toml` は無いので、設定はリポジトリからは確かめられません。
- 公開の前に、手元で `npm run typecheck` と `npm run build` が通ることを確かめます。

公開に関わるファイル（`public/`）:

| ファイル | 役目 | 注意 |
|---|---|---|
| `_redirects` | 末尾に `/` が付いた下層ページの URL（`/ai-future/` など）を `/` なしへ 301 で転送する。それ以外の存在しないパスは `index.html` を 404 で返す。下層ページ自体は、ビルドで書き出した `build/ai-future.html` などを Netlify がそのまま 200 で返す | 消さない。ページの切り替え（BrowserRouter）に要る。ページを足したら `src/seo/pages.js` に足す（書き出されないと 404 になる）。`/` 付きの転送の行も足す |
| `_headers` | `/assets/*` を 1 年キャッシュする | `/assets/` のファイル名には中身のハッシュが付くので、長く置いてよい |
| `sitemap.xml` | 検索エンジン向けのページ一覧 | ページを足したら書き足す。`lastmod` は公開した日にする |
| `robots.txt` | クローラーへの案内 | |
| `ogp.png` | SNS で共有したときの画像（1200×630） | `scripts/generate-ogp.mjs` で作る |
| `favicon.png` | ブラウザのタブの印 | |
| `stills/*.webp` | WebGL が使えないときに出す 3D の静止画（11 枚） | 3D の形を変えたら書き出し直す（下の「3D」） |

- 存在しないパスは HTTP 404 で返ります（`_redirects` の最後の行）。中身は React の 404 のページで、`noindex` も付けています。
- SNS（Facebook・X・LINE など）のクローラーは JS を実行しません。そのため `npm run build` の最後に `scripts/prerender-meta.mjs` が、ページごとの title・description・canonical・OGP を入れた HTML を書き出します（値は `src/seo/pages.js`）。
- 書き出しはフォルダ（`build/ai-future/index.html`）ではなく `.html` のファイルにしています。フォルダにすると、Netlify が `/ai-future` を `/ai-future/` へ 301 で転送し、canonical（`/` なし）と食い違うためです。
- `_redirects` を変えたら、Netlify の Deploy Preview で `curl -I <URL>/ai-future`（200）、`curl -I <URL>/ai-future/`（301）、`curl -I <URL>/nope`（404）と、Facebook のシェアデバッガーで確かめます。

---

## 手元で動かす

```sh
npm ci                          # 依存を入れる
npm run dev                     # 開発サーバー http://localhost:3000
npm run typecheck               # 型チェック（tsc --noEmit）
npm run build                   # 本番ビルド → build/
npx vite preview --port 4173    # build/ を手元で配信して確かめる
```

2026-10-16 に Node.js v25.2.1、npm 11.6.2 で確かめました。Netlify 側の Node のバージョンは管理画面で確かめてください。

---

## ページ

ルートは `src/App.tsx` にあります。`/dx-map` のほかは、全ページが `<Route element={<Layout />}>` の中にあり、ヘッダー・フッター・「本文へスキップ」・6 段の縦線は `Layout` が出します。

| パス | ファイル | 中身 | 3D のシーン |
|---|---|---|---|
| `/` | `src/pages/HomePage.tsx`（章は `src/pages/home/`） | トップ。ヒーロー → 私たちについて → サービス → 取り組み → 会社概要 → 読みもの → お問い合わせ | `hero`、`terrain`、`data` `flow` `path`、`chat` `training` `web`、`contact` |
| `/ai-future` | `src/pages/AIFuturePage.tsx` | 読みもの「地域産業の未来とAIという選択肢」 | `future`、`contact` |
| `/identity` | `src/pages/IdentityPage.tsx` | 企業理念・ビジョン | `terrainTop`、`contact` |
| `/privacy` | `src/pages/PrivacyPolicyPage.tsx` | プライバシーポリシー | なし |
| `/security` | `src/pages/SecurityPolicyPage.tsx` | 情報セキュリティ基本方針 | なし |
| `/contact` | `src/pages/ContactPage.tsx` | 問い合わせ（会社名・所在地は都道府県まで・メール）。フォームは置かない。外部サービスの審査の Support URL（`#` なし）にも使う | なし |
| `/terms` | `src/pages/TermsPage.tsx` | Ouverse SNS Studio の利用規約（外部サービスの審査の Terms URL）。制定日は `src/legal/sns-values.js` に書く | なし |
| `/sns-privacy` | `src/pages/SnsPrivacyPolicyPage.tsx` | Ouverse SNS Studio のプライバシーポリシー（審査の Privacy URL）。会社の `/privacy` とは別の文書で、`/privacy` の末尾からリンクする。個人情報の責任者と制定日は `/terms` と同じファイルに書く | なし |
| `/dx-map` | `src/pages/dxmap/DxMapPage.tsx` | 中小企業DXマップ。業種を選ぶと業務が広がり、業務を押すと画面の例が開く。画面いっぱいに出すので `Layout` は使わない。仮の版の間は `noindex` で、ナビと `sitemap.xml` には載せない | 専用（`src/three/dxmap/`。下の「中小企業DXマップ」） |
| 上記以外 | `src/pages/NotFoundPage.tsx` | 404（`noindex`） | なし（静止画を `<img>` で出す） |

- ページごとの title・description・canonical・OGP の値は `src/seo/pages.js` に 1 か所でまとめています。JS が動いたあとは `src/components/SEO.tsx`（`<SEO path="/ai-future" />`）が、ビルドのあとは `scripts/prerender-meta.mjs` が、同じ値を使います。ページを足したら、`pages.js`・`App.tsx`・`public/_redirects`・`public/sitemap.xml` に足します。
- `index.html` の description・OGP は、ビルドのあとにページごとの値に書き換わります（`data-rh="true"` を付けてあり、JS が動いたときも 2 つ並ばずに置き換わる）。
- `index.html` の `google-site-verification`（Search Console）と JSON-LD（構造化データ 3 つ）は消さないでください。

---

## ファイルの構成

```
index.html                 … <head>。「視差効果を減らす」の設定と WebGL の有無を、描画の前に html のクラスに入れる
src/
  main.tsx                 … 入口。CSS の読み込み順（tokens.css → base.css → 各部品）
  App.tsx                  … ルート
  styles/tokens.css        … CSS 変数（色・文字・余白・角丸・影・動き）
  styles/base.css          … リセット、本文の組版、補助クラス（.wrap .sec .h2 .lead .wb .nw .pc .q .long-text .mono .glass .sr-only）
  motion/                  … 「視差効果を減らす」の状態（MotionProvider）、スクロールで文章を出す仕組み（useReveal、.rv）
  components/
    layout/                … Layout、SiteHeader、SiteFooter、nav.ts（行き先の一覧）
    ui/                    … 小さな共通部品（下の表）
    sections/Contact.tsx   … お問い合わせの面（トップと下層で共通）
    stage/                 … 3D を React から使う部品（StageProvider、StageView、loadStage、webgl）
    legal/                 … 規約ページと 404 の部品・CSS（LegalParts.tsx は節の中の小見出し・表・入れ子の列挙、SnsLegalParts.tsx は /terms と /sns-privacy の問い合わせ先と制定日）
    SEO.tsx、ScrollToTop.tsx
  legal/sns-values.js      … /terms と /sns-privacy に入れる値（個人情報の責任者・制定日）。null が残っているあいだは本番のビルドが止まる
  seo/pages.js             … ページごとの title・description・canonical・OGP の値（型は pages.d.ts）
  pages/                   … 各ページ（トップの章は pages/home/、中小企業DXマップは pages/dxmap/）
  three/                   … three.js 側（stage.ts、kit.ts、motion.ts、scenes/、中小企業DXマップの dxmap/）
  assets/                  … ロゴの mask（logo-mask.webp、640×260）、パートナー企業のロゴ 3 つ（トナリスは partner-tonaris.webp）
public/                    … そのまま公開するファイル（上の表）
scripts/
  generate-ogp.mjs         … public/ogp.png を作る（node scripts/generate-ogp.mjs）
  check-sns-legal.mjs      … ビルドの前に、sns-values.js の埋まっていない値を確かめる。残っていれば Netlify の本番のビルドを止める（npm run build が呼ぶ）
  prerender-meta.mjs       … ビルドのあと、ページごとの HTML（title・OGP 入り）を build/ に書き出す（npm run build が呼ぶ）
  make-logo-mask.mjs       … src/assets/logo-mask.webp を元の画像から作る（node scripts/make-logo-mask.mjs）
  assets/                  … OGP の元のロゴ、ファビコンの元画像、ロゴの mask の元画像（logo-mask-master.webp、3232×1312）。どれも公開しない
tsconfig.node.json         … vite.config.ts の型チェック（npm run typecheck が tsconfig.json と両方を見る）
design-proposals/          … 刷新の作業用フォルダ（試作、設計、調べた資料、確認の道具）
```

### 共通部品（`src/components/ui/` ほか）

| 部品 | 使い方 |
|---|---|
| `Layout` | ルートの親。中身は `<Outlet />` |
| `PageHeader` | 下層ページの頭（ラベル、h1、リード文、右の小さな 3D） |
| `SectionHead` / `SectionLabel` / `DotTitle` | 章の見出しの行 / 章のラベル / 小見出し |
| `Button` / `ArrowLink` | ボタン（`to` はサイト内、`href` は外部で新しいタブ） / 文字と丸い矢印のリンク |
| `FigureFrame` | 図の枠（四隅のトンボ、「FIG. 01 説明」） |
| `Tags` / `Chip` | 白い小さなタグの列 / 紺のチップ |
| `Logo` / `Icon` | 文字色で塗るロゴ / 線のアイコン（`arrow`、`external`） |
| `Contact` | お問い合わせの面。`id="contact"` を持つので 1 ページに 1 つ |

行き先（章、読みもの、お問い合わせフォームの URL）は `src/components/layout/nav.ts` にまとめてあります。

### トップの章の中身（2026-10-27 の指示で変えたところ）

| 章 | ファイル | 中身 |
|---|---|---|
| 01 私たちについて | `pages/home/About.tsx`、`three/scenes/terrain.ts`（`terrain`） | 線と点で描いた谷の地形。谷の奥（青い川の行き着く先）の、山並みの少し上に太陽（輪郭の柔らかい円盤とにじみ）。空は上が淡い灰白、地平線ほど淡い金〜杏色。線は手前ほど紺、奥ほど暖かい色。太陽は読み込みで 4.2 秒かけて少し昇って止まる。金の印と光の筋は無い |
| 03 取り組み | `pages/home/Approach.tsx` | 支援の取り組みのカード 3 枚（AIチャットボット、AIセミナー、Web）。上に小さな 3D。実績（カオアリ・牛力屋）は今は載せていない（下の注） |
| 04 会社概要 | `pages/home/Company.tsx` | パートナー企業 3 社（HACHI、TELLGRIT Marketing、株式会社トナリス）。480px 以上は横に 3 つ、479px 以下は縦に 1 列。トナリスのロゴ（ほぼ正方形）は、横長の 2 社と見た目の大きさ（面積）が近くなる高さにする（`Company.css`、枠の幅に合わせて `cqw` で決める） |
| /identity の地図 | `three/scenes/terrain.ts`（`terrainTop`） | 真上に近い角度の地図。太陽は無い（空が写らない）。金の印と光の筋は無い |

- 取り組みの「自社プロダクト」（カオアリ）と「共創プロジェクト」（牛力屋 EC・HP）は、依頼主の指示で外しています（2026-10-27）。戻すときは次を使います。
  - タグ `works-kaoari-v1`: 自社プロダクト（カオアリ）と共創プロジェクトがある公開版
  - タグ `works-gyurikiya-v1`: 牛力屋の社名と画面も載せた版
  - ブランチ `works-alt`: 牛力屋を社名なしで見せる3案（ぼかし・イラスト・3D）
  - 載せる事実の範囲は `design-proposals/_research/client-changes.md`（2026-10-27）


---

## 3D

- three.js は、WebGL が使えることを確かめてから dynamic import（必要になったときに別ファイルを読む方法）で読みます。ビルドでは `stage-*.js` に分かれ、最初の JS には入りません。
- 3D を使うページは `<StageProvider>` で包み、`<StageView scene="…" />` を置きます。WebGL の描画の窓口はページに 1 つです。主役の 3D に `primary` を付けます（1 ページに 1 つ）。
- トップページだけは、`main.tsx` で React の描画と並行して `stage-*.js` を読み始めます（条件は `pathname === '/'`）。
- 3D の場面の中の動き（部品の組み上げ、金の球、サービス・取り組みのモデル、地形の太陽が昇る動き）は、どの端末でも付けます。動きを止める・再生するボタンはありません（依頼主の指示、2026-10-26）。
- 「視差効果を減らす」（OS の設定 `prefers-reduced-motion: reduce`）がオンのときに付けないもの: スクロール・マウスに連動する動き（ヒーローの視差と分解図、地形のカメラ、視点の回転）、マウスを乗せたときに位置が動く演出、ページ内のなめらかなスクロール、文字の出現の動き（文字は最初から見える）。
- 動きは登場が済んだら止まります。自動で動くもの（組み上げ、そのあとの視点の回転、浮遊、地形の太陽、/identity の循環の図）は、画面に出てから 5 秒以内に目に見える動きを終えます（止めるボタンが無いので、WCAG 2.2.2 に当たらないようにするため）。カーソルが乗ったときだけ、また動きます。
- WebGL が使えない・5 秒たっても始まらない・途中で失われたとき: `public/stills/*.webp` の静止画を出します。
- `index.html` の小さなスクリプトと `src/motion/MotionProvider.tsx` は同じ規則（`html.motion` / `html.prefers-still`）を持ちます。変えるときは両方を直します。
- 主スレッドを長く止めないように、3D の立ち上げは別々のタスクに分けています（レンダラーを作る → 共通の環境光を焼く → 金の環境光を焼く → シーンを足す）。各シーンは、シェーダーの準備（`compileAsync`）が済んでから描きます。
- 画面に出ていない領域（先読みの余白に入っただけの領域も）は描きません。ページを移ると、ステージを `dispose()` して WebGL の文脈を手放します（three.js が全体で共有する DFG LUT も解放し、前のレンダラーがメモリに残らないようにしている）。

シーンを足すとき:

1. `src/three/scenes/` に `buildXxx(kit)` を書く。
2. `src/three/types.ts` の `SceneKind` に名前を足し、`src/three/scenes/index.ts` の `BUILDERS` に登録する。
3. 静止画を `public/stills/<名前>.webp` に書き出す。Playwright で「視差効果を減らす」の画面（カメラが正面で止まる）を実際の GPU で開き、組み上げが済んでから canvas を `toDataURL('image/webp')` で読む。手順は `design-proposals/_research/implementation-notes.md` の 8.5。アプリの中に書き出し用の仕組みは入れない。

---

## 中小企業DXマップ（`/dx-map`）

ほかのページとは別に作った、惑星儀の形の 3D のページです。ページの JS・three.js・モデルは、このページを開いたときだけ読みます。

| 変えたいもの | 直す所 |
|---|---|
| 色・文字の大きさ | `src/pages/dxmap/theme.css`（3D の色は `src/three/dxmap/palette.ts`、金属は `metals.ts`、ガラスは `glass.ts`、光は `studio.ts`、業種の場面の台とレールは `mechanism.ts`） |
| 業種と業務の球の位置と大きさ、名前を出す側 | `src/three/dxmap/placement.ts`（入口の角度は `dxmap-place.mjs` で探す。直したら `dxmap-check.mjs` で重なりを測る） |
| 動きの時間・波・カメラ | `src/three/dxmap/score.ts`（1 本の時計で動かす本体は `engine.ts`、描く細かさは `pace.ts`） |
| 業種の名前と並び | `src/pages/dxmap/data.ts` |
| 業種ごとの業務と画面のデータ | `src/pages/dxmap/cases/<業種 id>.json`（業種共通は `common.json`）。型は `cases/types.ts` と `result/types.ts` |
| 画面の例と、押した結果（相手のスマホ・書類・画面の中の変化） | `src/pages/dxmap/result/`（ひな形 13 種類は `kinds/`、動きは `motion.ts`） |
| 建設の専用の 6 画面と、費用・期間の目安 | `src/pages/dxmap/built.ts`、`src/pages/dxmap/result/built/` |
| いまの紙（画面が置き換える、紙・ホワイトボード・台帳）と、紙から画面へ替えるつまみ | `src/pages/dxmap/paper/`（書く場所は `read.ts` が画面から測る。ひな形ごとの書き方は `kinds.tsx`、球から飛ぶ動きは `flight.ts`）。素材は `src/assets/dxmap/paper/`、手書きの書体は `fonts/hand/` |
| 3D モデル | `design-proposals/_tools/dxmap-models/`（Blender の台本。`bake.mjs` で圧縮した `*.glbz` を `src/assets/dxmap/` に置く） |

- 最初の表示: 題字・業種の一覧・入口の絵は、ビルドのときに `/dx-map` の HTML に書き込みます（`src/pages/dxmap/shell.tsx` を `scripts/prerender-meta.mjs` が読む）。3D が描けたら、絵の上に重ねて切り替えます。球の位置・モデル・光を変えたら、`dxmap-poster.mjs` で絵を撮り直します。
- WebGL が使えない・3D の読み込みが 15 秒進まない・途中で失われたとき: 一覧の版（`ListMap.tsx`）に切り替えます。
- 書体: 使う字だけを切り出して `src/assets/dxmap/fonts/` に置いています。文を足したり変えたりしたら、`node scripts/dxmap-fonts.mjs --make` を流します（足りない字があると、この道具が教えます）。
- 画面のデータを差し替えるとき: `node design-proposals/_tools/dxmap-cases.mjs <JSON のフォルダ> <検査の台本>`。取り込むのは画面に出す項目だけで、調べたときの記録は入れません。地の絵・印・書類の様式など、見せ方を決める欄は `dxmap-marks.mjs` が初期値を足します（合わないときは JSON を直します）。
- 画面のデータの検査: `npm run build` の始めに `scripts/dxmap-data.mjs` が全部の業種を調べ、欄が欠けたり名前が違ったりすると、そこで止めます。画面の側には、欠けたときの分岐を置きません。
- 紙の種類は、画面ごとの `stock`（ホワイトボードは `wb`、台帳は `note` など。一覧は `paper/stock.ts`）で決めます。
- 模型の首振りと目盛りの輪の回転は、「自動の動きは 5 秒以内」の例外です。代わりに、右上に動きを止めるボタンを置いています。
- three.js は、ほかのページと別に組みます（`vite.config.ts`）。共用にすると、マップで使う部品の分だけ、ほかのページの JS が重くなるためです。
- 画面のデータはすべて架空です。簡単な画面には費用も「開発実績あり」も付けず、参考にした公開事例の公開元と資料の名前だけを出します。取り組んだ会社の名前と効果の数字は書きません。

---

## 守ること

- 原稿は既存の日本語を使います。実績の数字、お客様の声、受賞歴、取引先、料金、ニュースを新しく書きません。例外は `/dx-map` の費用と期間の目安で、所有者が決めたものだけを載せます。
- プライバシーポリシーとセキュリティポリシーの条文は一字も変えません。
- 代表メッセージ・代表の写真は載せません。外部の画像は読み込みません。会社概要の「代表取締役 岩月 優樹」の行は残します。
- 新しい npm パッケージは入れません。色・文字の大きさは `tokens.css` の変数を使います（`/dx-map` の暗い面だけは `src/pages/dxmap/theme.css`）。
- 日本語の組版: 本文 16px 以上、行間 1.7〜2.0、見出しに `palt`。1〜2 文字だけ次の行に落ちる改行を残しません（`.wb`、`.nw`）。
- 390〜1920px で横スクロールを出しません。コントラストは AA 以上。キーボードのフォーカスは見える状態のままにします（`outline: none` を足さない）。
- `/privacy`、`/security` には 3D と `.rv`（スクロールで文章を出す仕組み）を付けません。

---

## 確かめ方

型チェックとビルドのほかに、`design-proposals/_tools/` の道具で画面を撮って確かめます。リポジトリの直下で実行します。

| 道具 | 使い方 | 撮るもの |
|---|---|---|
| `frames-metal.mjs` | `node design-proposals/_tools/frames-metal.mjs <url> <出力フォルダ> [desktop\|mobile\|both]` | 実際の GPU で、読み込み直後・マウスを動かしたあと・スクロールごとの画面。標準出力に WebGL の有無、fps、横はみ出し、エラー |
| `shot.mjs` | `node design-proposals/_tools/shot.mjs <url> <出力フォルダ>` | ページ全体（1440px と 390px）。高いページでは 3D が欠けることがある。そのときは `frames-metal.mjs` で見る |
| `dxmap-check.mjs` | `node design-proposals/_tools/dxmap-check.mjs <url> <出力フォルダ> [1280x720 1440x900 1920x1080 mobile modes sky:1440x810 jobs:1440x810]` | `/dx-map` の文字の重なり・切れ・大きさ、押せる高さ、fps、何も無い画面が出ないこと。`sky:` は入口の、`jobs:` は 24 業種すべての業務の置き方だけを速く測る。問題があれば終了コード 1 |
| `dxmap-results.mjs` | `node design-proposals/_tools/dxmap-results.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 pace:1440x810 keys] [--only=業種名の一部]` | `/dx-map` の全部の画面の例を開き、押す前・押した後・返事・書類・元に戻すまでの文字の切れ・重なり・明るさの比・読めるまでの時間・キーボードの操作。問題があれば終了コード 1 |
| `dxmap-paper.mjs` | `node design-proposals/_tools/dxmap-paper.mjs <url> <出力フォルダ> [layout:1440x810 contrast:1440x810 keys pace] [--only=業種名の一部]` | `/dx-map` の全部のいまの紙の、字の切れ・重なり・明るさの比、つまみの操作、飛ぶ間のコマ落ち。問題があれば終了コード 1（`dxmap-results.mjs` と共通の部分は `dxmap-tour.mjs`） |
| `dxmap-sharp.mjs` | `node design-proposals/_tools/dxmap-sharp.mjs <url> <出力フォルダ> [1920x1080@1 2560x1440@2 390x844@3] [--slow=4]` | `/dx-map` の 3D の細かさ（最初のコマからの移り変わり）と、待機・一覧をなぞる・業種へ入る・画面を開くときのコマ数、実寸の画面。`--slow=4` は CPU を 4 倍遅くする |
| `dxmap-poster.mjs` | `node design-proposals/_tools/dxmap-poster.mjs <本番ビルドの preview の /dx-map の URL>` | 3D が描けるまで敷く入口の絵 |
| `gif-metal.mjs` | `node design-proposals/_tools/gif-metal.mjs <url> <出力gif> [幅] [高さ]` | 動きの GIF |

- 道具は Playwright を `~/.npm/_npx/` から探します。無いときは先に `npx -y playwright@1.51.1 --version` を実行します。
- 本番ビルドで見るときは、`npm run build` のあと `npx vite preview --port 4173` を立ち上げ、`http://localhost:4173/…` を撮ります。終わったら preview を止めます。
- 「視差効果を減らす」は Playwright の `newContext({ reducedMotion: 'reduce' })`、WebGL なしは `chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] })` で確かめます。
- 撮影が急に何分も止まったら、まず Mac のスリープを疑います（`pmset -g log | grep Sleep`）。

### ビルドの大きさ（2026-10-17）

| ファイル | 大きさ | gzip | 読むとき |
|---|---|---|---|
| `index-*.js` | 267.93 kB | 85.75 kB | 最初に読む |
| `index-*.css` | 62.57 kB | 13.00 kB | 最初に読む |
| `logo-mask-*.webp` | 13.79 kB | | 最初に読む（ロゴ。全ページ） |
| `stage-*.js` | 620.11 kB | 163.38 kB | WebGL があり、3D のあるページを開いたときだけ（three.js と 3D のシーン） |

`vite.config.ts` の `chunkSizeWarningLimit: 700` は、`stage-*.js` が大きいという警告を出さないための値です。

---

## 詳しい資料（`design-proposals/`）

`.gitignore` で、`design-proposals/` のうち次のものだけを git に入れる設定にしています（使わなかった案、撮影した画像、GIF は入れない）。`_tools/`（確認の道具）、`_research/`（資料）、`final/index.html`・`final/DESIGN.md`・`final/stills/`（決まった試作）。

- `final/index.html`、`final/DESIGN.md` … トップページの試作と設計
- `_research/implementation-notes.md` … 共通部品・CSS 変数・3D の使い方（下層ページを作るときの手順）
- `_research/content-inventory.md` … 原稿の一覧と問題点
- `_research/tech-audit.md` … 技術の監査（ホスティング、ビルド、フォントなど）
- `_research/client-changes.md` … 依頼主からの追加の指示
