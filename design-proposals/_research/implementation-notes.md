# 下層ページの担当への引き継ぎ（React 版の共通部品と 3D）

- 作成日: 2026-10-16
- ブランチ: `redesign-3d`（作業ツリーのみ。コミットはしていない）
- 対象: トップページ（`/`）の組み込みが終わった状態。下層ページ（`/ai-future`、`/identity`、`/privacy`、`/security`、404）はまだ古いデザインのまま。

---

## 1. 結論

- トップページは試作（`design-proposals/final/index.html`）と同じ見た目で動く。
  - 「視差効果を減らす」で撮った画面は、768 / 960 / 1024 / 1280 / 1920px で試作と画素単位で同じ（差 0.00%）。
  - ページの高さは 390〜1920px の 9 つの幅で試作と同じ。
  - 横のはみ出しは 0、1〜2 文字だけの最後の行は 0。
- 下層ページは、この文書の部品を組み合わせて作る。新しい部品を作る前に、まずここにあるものを使う。
- 3D はページに 1 つの `<StageProvider>` の中で `<StageView>` を置くだけで動く。WebGL の確認、three.js の遅延読み込み、「視差効果を減らす」、静止画への切り替えは部品の中で済んでいる。

---

## 2. ファイルの場所

```
src/
  main.tsx                    … 入口。CSS の読み込み順（index.css → tokens.css → base.css → 各部品）
  App.tsx                     … ルート。新しいデザインのページは <Route element={<Layout />}> の中に置く
  styles/tokens.css           … CSS 変数（色・文字・余白・角丸・影・動き）
  styles/base.css             … リセット、本文の組版、補助クラス（.wb .nw .pc .q .long-text .mono .glass .sec .h2 .lead）
  motion/                     … 「視差効果を減らす」の状態（MotionProvider）、文字の出現（useReveal、motion.css）
  components/layout/          … Layout、SiteHeader、SiteFooter、nav.ts（行き先の一覧）
  components/ui/              … Logo、Button / ArrowLink、SectionLabel / DotTitle、SectionHead、PageHeader、FigureFrame、Tags / Chip、Icon
  components/sections/        … Contact（お問い合わせの面。トップと下層で共通）
  components/stage/           … StageProvider、StageView、loadStage、webgl（3D を React から使う部品）
  three/                      … three.js 側（stage.ts、kit.ts、scenes/）。React からは型だけ import する
  pages/HomePage.tsx, pages/home/  … トップページ
public/stills/*.webp          … WebGL が使えないときに出す 3D の静止画（9 枚）
```

古いページ（`src/components/AIFuturePage.tsx` など）は、ヘッダーとフッターを自前で持ち、Tailwind のクラス（`src/index.css`）で組んである。

---

## 3. 下層ページの作り方

### 3.1 手順

1. `src/pages/` に新しいページを作る（例 `src/pages/IdentityPage.tsx`、CSS は `src/pages/identity/*.css`）。
2. `App.tsx` で、そのページのルートを `<Route element={<Layout />}>` の中へ移す。ヘッダー・フッター・本文へスキップ・6 段の縦線は `Layout` が出す。ページの中に自前のヘッダーやフッターを書かない。
3. 古いページのファイル（`src/components/IdentityPage.tsx` など）を消す。
4. 全部のページを移したら、`main.tsx` の `import './index.css'` を消し、`src/index.css`、`FadeInImage.tsx`、`figma/ImageWithFallback.tsx`、`lucide-react` を消す。
   - トップページは `index.css` が無くても見た目が変わらないことを確かめた（index.css の `<style>` を外して 1440px と 390px で 7 画面ずつ撮り、差 0.00%）。

### 3.2 ページの骨組み

```tsx
import SEO from '../components/SEO';
import { PageHeader } from '../components/ui/PageHeader';
import { Contact } from '../components/sections/Contact';
import { StageProvider } from '../components/stage/StageProvider';
import { StageView } from '../components/stage/StageView';

export default function IdentityPage() {
  return (
    <StageProvider>
      <SEO title="企業理念・ビジョン" description="…既存の文…" canonical="https://ouverse.co.jp/identity" ogUrl="https://ouverse.co.jp/identity" />
      <PageHeader
        ja="企業理念・ビジョン" en="Identity" no="01"
        title={<><span className="wb">…</span><span className="wb">…</span></>}
        lead={<>…既存の副題…</>}
        aside={<StageView scene="…" primary className="page-head__stage" still="/stills/….webp" label="図の中身をそのまま書いた説明" />}
      />
      <section className="sec" aria-labelledby="…">…本文…</section>
      <Contact no="02" />
    </StageProvider>
  );
}
```

- 3D を使わないページ（`/privacy`、`/security`）は `StageProvider` も `StageView` も置かない。お問い合わせの面（`Contact`）は 3D を含むので、置くなら `StageProvider` で包む。
- `SEO` は `title`（「| 株式会社オウバース」が自動で付く）、`description`、`canonical`、`ogUrl` を渡す。`/identity` の description に「代表メッセージ」を入れない。

---

## 4. 共通部品

| 部品 | ファイル | 使い方 |
|---|---|---|
| `Layout` | `components/layout/Layout.tsx` | ルートの親にする。中身は `<Outlet />`。`.site` の中だけに新しいデザインの組版が効く |
| `SiteHeader` / `SiteFooter` | `components/layout/` | Layout が出す。行き先は `nav.ts`（`SECTIONS`、`READS`、`CONTACT_PATH`、`CONTACT_FORM_URL`）で一元管理。下層ページでは章のリンクが `/#about` の形で出る |
| `Button` | `components/ui/LinkButton.tsx` | `to`（サイト内）か `href`（外部。新しいタブで開き、読み上げ文「新しいタブで開きます」と斜めの矢印が付く）。`variant`: `ink`（紺の主ボタン）/ `glass`（白い副ボタン）。`size`: `lg`（既定・高さ 62px）/ `md`（56px）/ `sm`（44px、アイコンなし）。`dot` で金の点 |
| `ArrowLink` | 同上 | 文字と丸い矢印のリンク（「企業理念・ビジョンを見る」） |
| `SectionLabel` | `components/ui/SectionLabel.tsx` | 章のラベル。`no`（"01"）、`ja`、`en`（小さな英語。章のラベルだけに付ける） |
| `DotTitle` | 同上 | 小見出し（コバルトの点＋日本語）。`as="h2" | "h3"`。英語は付けない |
| `SectionHead` | `components/ui/SectionHead.tsx` | 章の見出しの行（ラベル → h2 → リード文）。PC は 6 段の縦線にそろう。`titleId` を section の `aria-labelledby` に使う |
| `PageHeader` | `components/ui/PageHeader.tsx` | 下層ページの頭（5 章） |
| `FigureFrame` | `components/ui/FigureFrame.tsx` | 図版の枠（四隅のトンボ、点の地、下に「FIG. 01 説明」）。中身は `StageView`。キャプションは枠の下 28px にはみ出すので、下に余白を取る |
| `Tags` / `Chip` | `components/ui/Tags.tsx` | 白い小さなタグの列 / 紺のチップ |
| `Logo` | `components/ui/Logo.tsx` | 文字色で塗るロゴ。`label` を渡すと画像として読み上げる |
| `Icon` | `components/ui/Icon.tsx` | `arrow` / `external` の線のアイコン |
| `Contact` | `components/sections/Contact.tsx` | お問い合わせの面。`no` で章の番号を変える。`id="contact"` を持つので、1 ページに 1 つ |

---

## 5. CSS 変数（`src/styles/tokens.css`）

色の値・文字の大きさを直接書かない。必ず変数を使う。

| 種類 | 変数 |
|---|---|
| 地 | `--bg`（灰白 #F4F5F7）、`--bg-deep`（帯）、`--surface`（白い面） |
| 文字 | `--ink`（見出し・主ボタン）、`--ink-2`（本文、8.9:1）、`--ink-3`（補足、5.0:1） |
| 線 | `--line`、`--line-2`、`--col-line`（段組みの縦線・方眼） |
| 差し色 | `--cobalt`（番号・リンクのホバー、5.8:1）、`--cobalt-100`（選択範囲）、`--gold`（AI の色。点・部品・光だけ。文字に使わない） |
| 暗い面 | `--navy-deep`（フッターだけ）、`--on-navy`、`--on-navy-2` |
| 書体 | `--font-jp`（Noto Sans JP）、`--font-mono`（IBM Plex Mono。番号・FIG.・座標・小さな英語だけ） |
| 文字の大きさ | `--fs-hero`、`--fs-page`（下層の h1）、`--fs-h2`、`--fs-statement`、`--fs-h3`、`--fs-lead`、`--fs-body`（16px）、`--fs-sm`、`--fs-label` |
| 行間 | `--lh-body`（1.9）、`--lh-head`（1.38） |
| 余白 | `--gutter`、`--container`（1200px）、`--section-y`、`--header-h`（76px、899px 以下 64px）、`--stage-h` |
| 角丸 | `--r-sm` 10 / `--r-md` 18 / `--r-lg` 28 / `--r-xl` 40 / `--r-pill` |
| 影 | `--sh-glass`、`--sh-card`、`--sh-btn` |
| 動き | `--ease-out`、`--ease-io`、`--t-fast`（.22s）、`--t-base`（.6s）、`--t-slow`（1.1s） |

- ブレークポイントは 600 / 900 / 960 / 1600px。960px 以上が PC の段組み（6 段の縦線にそろえる）。ヘッダーは 899px 以下でメニューボタンになる。
- 各部品の CSS は、その部品の `.tsx` から import する。Tailwind は使わない。

---

## 6. 組版の補助クラス（`src/styles/base.css`）

| クラス | 意味 | 使う場所 |
|---|---|---|
| `.wrap` | 本文の段（最大 1200px＋左右の余白） | 章の中身 |
| `.sec` | 章の上下の余白（`--section-y`） | `<section className="sec">` |
| `.h2` / `.lead` | 章の見出しの大きさ / リード文（行間 1.95） | SectionHead・PageHeader が使う |
| `.wb` | 文節をひとまとまりにする（`inline-block`） | 見出し・リード・2 行までの文 |
| `.nw` | 折り返さない | 3 行以上の本文の最後の 4〜5 文字（「します。」） |
| `.pc` / `.sp` | 960px 以上だけ / 959px 以下だけ | `<br className="pc" />` |
| `.q` | カギ括弧を半角の幅に詰める（halt） | 本文の中の「…」 |
| `.long-text` | 3 行以上の本文。文節で折らず、600px 以上は両端そろえ | 本文の段落 |
| `.mono` | 等幅の欧文 | 番号・FIG.・座標 |
| `.glass` | 白いガラスの面 | 企業理念・パートナーの枠など |
| `.sr-only` | 読み上げだけ | ボタンの補足 |
| `.rv` | スクロールで下から出る（7 章） | ブロック単位 |

- 見出しには `palt` が自動で効く（`:where(.site) h1〜h4`）。
- 本文は 16px 以上、行間 1.7〜2.0。1〜2 文字だけ次の行に落ちる改行を残さない（`.wb` と `.nw` で直す）。
- `.sec`・`.h2`・`.lead` は SectionHead.css から base.css へ移した（2026-10-16）。PageHeader と Contact も使うため、どの部品を読み込んだかで効き方が変わらないようにした。トップの見た目は変わっていない。

---

## 7. ページ見出しの部品（`PageHeader`）

| props | 内容 |
|---|---|
| `ja` | ラベルの日本語（必須） |
| `no` / `en` | 章の番号と小さな英語。`no` を省くと、コバルトの点＋日本語の小見出しになる（規約のページ向け） |
| `title` | h1。ページに 1 つ。文節ごとに `<span className="wb">` で区切る |
| `lead` | リード文（既存の副題をそのまま使う） |
| `aside` | 右に置く小さな 3D。`<StageView className="page-head__stage" primary … />` を渡す（4:3）。規約のページでは渡さない |
| `titleId` | h1 の id（既定 `page-title`） |

- 上の余白は固定ヘッダーの高さの分を含む。ページの最初に置く。
- PC（960px 以上）で `aside` があるときは、文が 1〜4 段、3D が 5〜6 段になる。
- h1 の大きさは `--fs-page`（`--fs-h2` より一段大きい）。

---

## 8. 3D の部品

### 8.1 しくみ

- WebGL の文脈（描画の窓口）はページに 1 つ。画面に出さない canvas に描き、各領域の 2D canvas へ写す。
- `<StageProvider>` が、WebGL を確かめてから three.js を dynamic import（必要になったときに別ファイルを読む方法）で読み、ステージを 1 つ作る。ページを離れると `dispose()` と `forceContextLoss()` で文脈を消す。
- `<StageView>` は、ステージができたら自分の領域を `add()` し、unmount で `remove()` する。
- three.js は `stage-*.js`（gzip 約 160KB）に分かれ、最初の JS（`index-*.js`）には入らない。WebGL の無い端末では読まない。
- トップページだけは、`main.tsx` で React の描画と並行して `stage-*.js` を読み始める。3D を頭に置く下層ページでも早く出したいときは、`main.tsx` の条件（`pathname === '/'`）にそのパスを足す。

### 8.2 `StageView` の props

| props | 内容 |
|---|---|
| `scene` | シーンの名前（`src/three/types.ts` の `SceneKind`） |
| `label` | 読み上げ用の説明。図の中身をそのまま書く |
| `still` | WebGL が無いときの静止画（`/stills/xxx.webp`） |
| `className` / `style` | 領域の位置と大きさは使う側の CSS で決める（`.stage` の詳細度は 0） |
| `primary` | ページの主役。最初に作り、組み上がるまでほかのシーンを作らない。1 ページに 1 つ |
| `track` | 進み具合（スクロール）を測る要素の ref。既定は canvas |
| `cap` | devicePixelRatio の上限（地形は 1.25） |
| `children` | 領域の上に重ねる要素（キャプションなど）。`aria-hidden` にする。領域には `role="img"` と `label` が付くので、ボタンなどの操作部品は入れない |

### 8.3 新しいシーンを足す

1. `src/three/scenes/` に `buildXxx(kit): SceneHandle` を書く。形と材料は `kit.m`（porcelain / navy / cobalt / metal / gold / glass / glassBlue / frost / tick）と `kit.g` を使う。共通の部品は `baseScene`、`rig`、`add`、`dial`、`blob`、`parallax`、`addReveal`（`kit.ts`）、動きは `dropMotion`、`activity`、`damp`（`motion.ts`）。
2. `src/three/types.ts` の `SceneKind` に名前を足し、`src/three/scenes/index.ts` の `BUILDERS` に登録する。
3. `SceneHandle` の約束を守る。
   - `start()`（登場を始める）、`settle()`（登場を飛ばして完成形にする）、`isSettled()`、`update(dt, input)`、`resize(w, h)`。
   - ループする動き（回る・浮かぶ・流れる）は `activity(hold)` で hold 秒のあとに止める。カーソルが乗ったときだけ動かす。
   - 自動で動くもの（登場、そのあとの回転・浮遊、地形の太陽）は、画面に出てから 5 秒以内に目に見える動きを終える（WCAG 2.2.2。止めるボタンが無いため）。`activity` は hold のあと約 1 秒でほぼ止まり、約 1.8 秒で 0 になるので、hold は 3 秒前後にする。
   - 止まったら `frozen = true`、ゆっくり動くだけなら `idle = true` にする。ステージはこれを見て描画とループを止める。
   - 組み上げなどの場面の中の動きは、どの端末でも付ける。
   - `input.calm` のとき（OS の「視差効果を減らす」がオン）は、マウス・スクロールに連動する動きと、視点の回転・揺れを付けない。視点が動かないなら、組み上がった時点で `frozen = true` にしてよい。
4. 静止画を `public/stills/<名前>.webp` に書き出す（8.5）。

DESIGN.md の案: `/ai-future` はヒーローの縮小版（積み上がった部品に金の球）、`/identity` は地形を真上から見た構図で固定し、橋本市の印だけを光らせる。`/identity` の地図は `SceneKind` の `terrainTop`（`buildTerrain(kit, { top: true })`）。橋本市の印は 2026-10-27 に外した（8.6）。

### 8.4 「視差効果を減らす」と WebGL が無いとき

- 3D の場面の中の動き（組み上げ、金の球、サービス・取り組みのモデル、地形の太陽が昇る動き）は、「視差効果を減らす」の端末でも付ける。動きを止める・再生するボタンは無い（依頼主の指示、2026-10-26。前は「視差効果を減らす」の端末では完成形を 1 枚だけ描き、「3Dの動きを再生」を押した人だけ動かしていた）。
- 「視差効果を減らす」（OS の設定。依頼主の Mac はオン）の端末では、ステージを `scrollLinked: false` で作る。シーンには `input.calm = true`、`scrollOut = 0` が渡り、スクロール・マウスに連動する動き（ヒーローの視差と分解図、地形のカメラ、視点の回転・揺れ）は付かない。途中で OS の設定を変えたときは `setScrollLinked()` で切り替える。
- 動きは登場が済んだら止まる（`activity(hold)`、`frozen`）。トップの地形は、地形の立ち上がり（2.8 秒）と太陽が昇る動き（4.2 秒）のあと止まる。/identity の地図は立ち上がりのあと止まる。自動で動くものは、どれも画面に出てから 5 秒以内に目に見える動きを終える（止めるボタンが無いので、WCAG 2.2.2 の「5 秒を超えて動くものは止められること」に当たらないようにする）。カーソルが乗ったときだけ、また動く（「視差効果を減らす」の端末では動かない）。
- WebGL が無い・5 秒たっても 3D が始まらない・途中で文脈が失われた: `html.no-gl` / `html.gl-lost` が付き、各領域に `still` の画像が出る。画像はこのときだけ読み込む。
- html に付くクラスの一覧:

| クラス | 意味 | 付ける場所 |
|---|---|---|
| `js` | JS が動く | index.html の `<head>` |
| `motion` | OS の「視差効果を減らす」がオフ（文字の出現の動きを付ける） | `<head>` と MotionProvider |
| `prefers-still` | OS の「視差効果を減らす」がオン（文字の動き・マウスを乗せたときの位置の動き・なめらかなスクロールを付けない） | 同上 |
| `no-webgl` | WebGL が使えない（three.js を読まない） | `<head>` |
| `gl` / `no-gl` / `gl-lost` | 3D が動いている / 静止画にした / 途中で失われた | StageProvider |
| `menu-open` | スマホのメニューが開いている | SiteHeader |

- `<head>` の小さなスクリプトと `src/motion/MotionProvider.tsx` は同じ規則を持つ。変えるときは両方を直す。

### 8.5 静止画の書き出し

アプリの中に書き出し用の仕組みは入れていない（試作の `window.__stage.exportStill` は持ち込んでいない）。Playwright で「視差効果を減らす」の画面（カメラが正面で止まる）を開き、組み上げが済んでから 2D canvas を `toDataURL` で読む。2026-10-16 に、この方法で書き出したヒーローの画像が `public/stills/hero.webp` と同じ大きさ（1221×1277）・同じ見た目になることを確かめた。2026-10-26 から「視差効果を減らす」でも組み上げが動くので、動きが止まるまで待つ（どの 3D も画面に出てから約 5 秒で描き直しが止まる。余裕を見て 8 秒待つ）。組み上がった画面は、前の完成形と画素単位で同じだった（ヒーロー 390px、/ai-future 1440px で確認）。トップの地形の太陽は 4.2 秒で昇り終えるので、8 秒待って書き出すと昇り終えた位置の絵になる（2026-10-27 に `terrain.webp` と `terrain-top.webp` をこの方法で書き出し直した）。

```js
// /tmp などに置いて実行する（Playwright は ~/.npm/_npx/*/node_modules/playwright。読み込み方は design-proposals/_tools/frames.mjs）
const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.6, reducedMotion: 'reduce' });
const page = await ctx.newPage();
await page.goto('http://localhost:3000/identity');
await page.evaluate(() => document.querySelector('.idn-map canvas').scrollIntoView({ block: 'center' })); // /identity の地図。トップの地形は '.about__stage canvas'、/ai-future は '.page-head__stage canvas'
await page.waitForTimeout(8000); // 組み上げと太陽が止まるまで待つ
const url = await page.evaluate(() => document.querySelector('.idn-map canvas').toDataURL('image/webp', 0.9));
writeFileSync('public/stills/xxx.webp', Buffer.from(url.split(',')[1], 'base64'));
```

- 大きさの目安（試作と同じ）: ヒーロー 763×798 @1.6、サービスの図 600×450 @2、取り組みのカード 400×250 @2、お問い合わせ 414×414 @2、地形 1440×900 @1（`deviceScaleFactor: 1`）、/identity の地図 700×700（1440px・`deviceScaleFactor: 2`。上限の 1.75 倍で描かれる）。
- 実際の GPU（`--use-angle=metal`）で撮る。SwiftShader（CPU で描く）ではガラスの屈折が粗くなる。

### 8.6 トップの地形の太陽（2026-10-27）

- `terrain.ts` の `sunset`（`top` でないとき）だけに付ける。/identity の地図（`terrainTop`）は空が写らないので、太陽を描かず、色も昼のまま（`uSunOn = 0`）。
- 空の色: 天頂 `SKY_TOP`（淡い灰白）→ 地平線 `SKY_HOR`。太陽の方角の地平線ほど `SKY_GLOW`（杏色）。太陽のまわりに 2 段のにじみ（`haloF`）。遠くの地形は、この地平線の色に溶ける（`hazeC`。空と地形の境目が出ないように、同じ式を使う）。
- 線の色: 手前は紺（`uLine`）、奥ほど `LINE_FAR`（暖かい茶）。稜線の点も同じ。
- 太陽の位置: 横は、基準の構図（`STILL_P`）で画面の横 66%（PC 1200px 以上。960px で 71%、その間はなめらかに変える）/ 60%（959px 以下）に来る方角（`aimSun`）。大きな文の右端（PC で画面の約 51〜58%）を避ける。高さは 0.4° から 3.1° まで、4.2 秒（`SUN_T`）で昇って止まる。昇り始めは奥の稜線に下半分が隠れる。
- 谷の奥と太陽: PC のカメラは、注視点を川の左に置く（`K_PC.lx = -3`）。谷の奥（川の行き着く先）が太陽の下に来る。2026-10-27 の点検で直した（前は `lx = 1.2`・太陽 74% で、谷の奥が大きな文の右端の後ろに隠れ、太陽は右の山の上にあった）。スマホ（`K_LOW`）は前から谷の先に太陽がある。
- スクロールでカメラが向きを変えたときに、太陽が一緒に動く割合: PC（960px 以上）は 25%（`SUN_FOLLOW_PC`）。太陽はほぼ空に止まり、カメラが谷を進むと谷の奥と一緒に右へ動く。0 にすると、章に入ってすぐの位置で太陽が大きな文に近づく。スマホと 959px 以下は 70%（`SUN_FOLLOW_NARROW`。狭い画角でも画面の外へ出ないように）。
- 太陽の明るさ: 中心 `SUN_CORE` → 縁 `SUN_RIM` → にじみ `SUN_HALO` → 空 の順に、一方向に下がる。縁を空より濃い金にすると、金の輪の付いた円盤に見える（点検の指摘で直した）。にじみ（空のシェーダーの `glow`）は、半径の約 2 倍まで空より明るい。空はにじみを足す前の地平線の色（`horizonC`）から作り、にじみは 1 回だけ足す。遠くの地形の霞（`hazeC`）の色は `SUN_HAZE`（にじみより淡い。明るくすると、稜線の上に 2 つ目の円が見える）。
- 川の色: 夕陽の構図では `WATER_SUN`（#ABC4EF）を 0.74 混ぜる。奥の杏色（`far × uSkyGlow`）は川に乗せない。暖かい霧の中でも、川が灰色の道に見えないようにするため。/identity の地図は前のまま（#C7D6F3 を 0.5）。
- カーソル: カーソルが地形の上にある間も、カメラがカーソルへ寄り終えたら描き直さない（`update` で目標の値にそろえて `idle`・`frozen` にする）。ステージ（`stage.ts`）は、カーソルが動くたびに `ptrSeq` を 1 増やし、領域ごとに前に描いたときの値（`lastPtr`）とカーソルが中にあったか（`lastIn`）を覚える。`frozen` の領域は、カーソルが出入りしたときと、中で動いたときだけ描く。ほかのシーンは、カーソルが乗っている間は `frozen` にしないので、動きは変わらない。
- カメラ: 太陽と空が見えるように、注視点の高さ（`K_PC.lh`、`K_LOW.lh`）を 3.1 / 2.6 から 6.4 / 6.0 に上げた（地平線が画面の上から約 35% に来る）。
- 「視差効果を減らす」の端末: 太陽が昇る動きは付ける（場面の中の動き）。カメラは `STILL_P` で止めたまま。
- 文字の読みやすさ: 左の文章の後ろは `.about__veil`（灰白）で淡くする。空と山は明るい色だけで作っている。文字を透明にして撮った地の画素で測ったコントラスト比（1024・1200・1440・1920px と WebGL なし、通常と「視差効果を減らす」、章の上・中・下）は、最も低いところで大きな文 7.8:1、本文 5.0:1（1024px）、英字のラベル 5.1:1（どこも最も暗い地の画素で計算。2026-10-27 に太陽と谷の位置を変えたあとに測った）。
- WebGL が無いとき: `public/stills/terrain.webp`（1440×900）。959px 以下では、太陽が切れないように画像の右寄り（`background-position: 74%`）を見せる（太陽は画像の横 66% にある）。静止画にも canvas と同じ上下のぼかし（mask）を付けた。2026-10-27 の点検のあと、太陽・川・カメラを直したので書き出し直した。/identity の `terrain-top.webp` は、書き出した絵が今のファイルと画素単位で同じだったので、そのままにした。

---

## 9. 動きと文字の出現

- `useMotion()`（`src/motion/MotionProvider.tsx`）で `{ prefersStill }`（OS の「視差効果を減らす」がオン）を読む。アプリ全体で 1 つの状態。
- `.rv` を付けたブロックは、画面に入ると下から 22px 上がって出る。隠すのは `html.motion` のときだけ（「視差効果を減らす」の端末では最初から見える）。`--d`（例 `style={{ '--d': '.1s' }}`）で遅らせる。
- `.rv` は Layout の `useReveal` が見張る。2026-10-16 から、あとから描かれた `.rv`（`React.lazy` で遅れて読むページ、条件で出す部品）も拾う。前は最初の描画にあった要素だけを見ていたので、遅れて出た要素は動きのある端末で透明のまま残るおそれがあった。
- 規約のページ（`/privacy`、`/security`）には `.rv` を付けない（DESIGN.md「文字の出現の動きも付けない」）。

---

## 10. ページ内リンクとスクロール

- 章へのリンクは `/#about` の形で書く（`nav.ts`）。下層ページからも動く。
- `ScrollToTop`（`src/components/ScrollToTop.tsx`）が処理する。
  - 同じページの中: なめらかに動かし（`html.prefers-still` では瞬時）、移動先にフォーカスを移す。
  - 別のページから・最初の読み込み: 要素ができるまで最大 60 フレーム待ってから移動し、3 秒間は位置を合わせ直す。
  - 古い id（`/#works` → `approach`、`/#contact-form` → `contact`）を読み替える。
- 固定ヘッダーの下に隠れないよう、`html` に `scroll-padding-top: calc(var(--header-h) + 8px)` がある。章ごとに `scroll-margin` を書かない。
- 確かめた結果: `/#service`、`/#about`、`/#approach`、`/#company`、`/#contact`、`/#svc-2`、`/#works` を直接開くと、どれも見出しの上端がヘッダーの下 8px（PC 84px、スマホ 72px）に来た。3.6 秒後もずれない。`/privacy` から `/#company` へ移ったときも同じで、フォーカスも移った。

---

## 11. 守ること

- 原稿は既存の日本語を使う。実績の数字、お客様の声、受賞歴、取引先、料金、ニュースを新しく書かない。
- プライバシーポリシーとセキュリティポリシーの条文は一字も変えない（組み直すときは、条文をコピーして差分が無いことを確かめる）。
- 代表メッセージ・代表の写真（`7f8b555b…`）、セミナーの写真（`54d328c6…webp`）、サイバー都市の写真（`49d5b296…webp`）は使わない。外部の画像は読み込まない。会社概要の「代表取締役 岩月 優樹」の行は残す。
- ヒーローの「AI 新たな戦力」の吹き出しと「AI・DX支援｜和歌山県橋本市」のラベルは要らない（依頼主の指示、2026-10-15）。下層ページの頭にも似たものを足さない。
- 新しい npm パッケージは入れない。CSS は素の CSS（CSS 変数＋部品ごとの .css）。
- 3D は 1 ページに 1 つの `StageProvider`。`primary` は 1 つ。規約のページと 404 では 3D を動かさない（404 は静止画を `<img>` で出す案）。
- 色・大きさは変数を使う。金（`--gold`）を文字の色に使わない。コントラストは AA（本文 4.5:1 以上）。
- フォーカスは見える状態のままにする（`:focus-visible` のコバルト 3px。暗い面では金）。`outline: none` を足さない。
- 390〜1920px で横スクロールを出さない。絶対配置の要素は親に `overflow: clip` を付ける。
- 本文は 16px 以上、行間 1.7〜2.0。見出しには palt。1〜2 文字だけ次の行に落ちる改行を残さない。
- 試作の確認用の仕組み（`force-motion.js`、`?motion=on`、`window.__stage`、`exportStill`、`import.meta.hot`、`isTall`）を持ち込まない。今の `src/` と `build/` には無いことを確かめた。
- 動きを止める・再生するボタン（ヒーロー・フッター・下層ページの頭）と、その説明「この端末の設定に合わせて、動きを止めています」、ヒーローの進み具合（「組み上げ」「完成」「12 / 12」と棒）は付けない（依頼主の指示、2026-10-26）。
- 地図の札「和歌山県橋本市 34.32°N 135.60°E」（文字の箱と、札につながる線）は付けない。トップの地形と /identity の地図の両方（依頼主の指示、2026-10-26）。
- 地形の金の印（点と輪）と、川に沿って流れる光の筋も付けない。トップの地形と /identity の地図の両方（依頼主の指示、2026-10-27）。トップの地形には、代わりに奥の地平線の上に太陽を置く（8.6）。
- 依頼主の Mac は「視差効果を減らす」がオンだが、3D の組み上げなどはそのまま見える（2026-10-26 から。React 版には `?motion=on` は無い）。

---

## 12. 確かめ方

- `npm run typecheck`、`npm run build`。
- `node design-proposals/_tools/frames-metal.mjs <url> <出力dir> [desktop|mobile|both]` で動きを撮る（実際の GPU）。
- 「視差効果を減らす」は Playwright の `newContext({ reducedMotion: 'reduce' })`、WebGL なしは `chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] })`。
- 長いタスク（50ms を超える処理）は `PerformanceObserver` の `longtask` を `addInitScript` で仕込んで測る。
- WebGL の文脈の数は、`HTMLCanvasElement.prototype.getContext` を包んで数え、`isContextLost()` で生きているものを数える。
- このマシンはふたを閉じる・電池で放っておくと眠る（`pmset -g log` に 8〜17 分の Sleep が何度も出ている）。眠っている間は撮影も止まる。撮影が急に何分も止まったら、まず `pmset -g log | grep Sleep` を見る。

---

## 13. 今回の確認結果（2026-10-16、トップページ）

| 項目 | 結果 |
|---|---|
| 試作との比較（frames-metal、1440px・390px） | 動きの途中の違い（3D の時間・文字の出現の途中）だけ。部品・配置・文言の違いなし |
| 「視差効果を減らす」の画面（768〜1920px の 5 幅） | 試作と差 0.00% |
| ページの高さ（390〜1920px の 9 幅） | 試作と同じ。横はみ出し 0、1〜2 文字の最後の行 0 |
| 吹き出し・ラベル（client-changes.md） | どちらも無い |
| 長いタスク（本番ビルド、PC 1440px、実際の GPU。5 回） | 読み込み時に 1〜4 本、最大 105〜185ms。組み上げ後・スクロール中は 0 本 |
| 長いタスク（本番ビルド、スマホ 390px、CPU 4 倍遅く） | 読み込み時に 7 本、最大 170ms。スクロール中は 0 本 |
| メインスレッドの占有 | 組み上げ中 31〜37%、スクロール中 17〜20%、組み上げ後 2〜15%（PC はカメラの往復が 20 秒続くので高め） |
| WebGL の文脈 | ページを 4 往復しても、生きている文脈は最大 1 つ。下層ページでは 0。開発サーバー（StrictMode あり）で確認 |
| 「視差効果を減らす」 | 完成形「完成 12 / 12」、静止中の描画 0 回。ボタン 171×44px・14px。押すと 00 から組み上げ、5 秒後に 12 / 12。h1 と副文は消えない。視差なし。再読み込みで続く。フッターのボタンで止まる |
| WebGL なし | `html.no-gl.no-webgl`、three.js のリクエスト 0 本、静止画 9 枚、動きのボタン・進み具合・札は隠れる。エラー 0 |
| スマホのメニュー | 開くと最初のリンクにフォーカス、Esc で閉じてボタンにフォーカスが戻る。リンクを押すと閉じて移動する |

- 2026-10-26 に、動きのボタン・進み具合・地図の札を外し、「視差効果を減らす」の端末でも 3D の組み上げを動かすようにした（8.4）。上の表の「視差効果を減らす」と「WebGL なし」の行にあるボタン・進み具合・札の結果は、その前の作りのもの。同じ日に、自動で動くものを画面に出てから 5 秒以内に止まるようにした（ヒーローのカメラの往復 20 秒は、2.2 秒で 1 回だけ回して戻す動きにした）。「メインスレッドの占有」の行の「組み上げ後」も、その前の作りのもの。

- 読み込み時の最も長い処理は、環境光（PMREM: 金属やガラスに映る周りの光を前もって焼いた画像）を作るときのシェーダーの準備（M3 で約 90ms）。three.js の `PMREMGenerator` は準備を待つ作りで、非同期にする公開の方法が無い。Windows（ANGLE の Direct3D）ではシェーダーの準備が遅いことがあるので、実機で測ることを勧める。

---

## 13.5 取り組みの実績とパートナー（2026-10-27）

- 取り組みの章は 2 つのまとまりにした。`Work.tsx` の `GroupHead`（日本語の見出し h3 → 小さな英語 → 細い線 → 短い説明）と `WorkPanel`（実績の面）を使う。
  - 自社プロダクト（Product）: カオアリ。
  - 共創プロジェクト（Co-creation）: 牛力屋 EC・HP。その下に「支援の取り組み」（`DotTitle as="h4"`）としてカード 3 枚（見出しは h5。文言は前のまま）。
- 実績の面: 白いガラス（`.glass`、角丸 `--r-xl`）。1024px 以上は文（5）と図（8）を横に並べ、牛力屋は図を左に置く（`flip`）。1023px 以下は 見出し → 図 → 文 の順。
- 図: 点の地の上に、ブラウザ枠（上の帯に 3 つの丸と URL の欄）とスマホ枠（紺の枠）を重ねる。大きさは図の幅に合わせる（`container-type: inline-size` と `cqw`）。スマホ枠は少し遅れて下から出る（`.rv`）。
- 画面は `src/assets/works/` の webp（`width`・`height`・`loading="lazy"`・`alt` 付き）。図の下の `figcaption` に URL とどの画面かを書く。
- リンクは `Button` の `href`（新しいタブ。読み上げに「新しいタブで開きます」）。
- 見出しの段: h2（章）→ h3（まとまり）→ h4（実績・支援の取り組み）→ h5（カード）。`base.css` の見出しの規則に h5 を足した（palt が効く）。
- パートナー: `partners__item--stack`（縦に積んだ形のロゴ）は、枠の高さを変えずにロゴを高く出す。PC は 3 つ横に並べるので、枠の内側の左右の余白を 14px に詰めた。

## 14. 残っていること

- 下層ページ（`/ai-future`、`/identity`、`/privacy`、`/security`、404）はまだ古いデザイン。開発サーバーで古いページを開くと、React の警告「`fetchPriority` を認識しない」が出る（`FadeInImage.tsx`。ページを作り直すと消える）。
- 404 ページは `App.tsx` で Layout の外にある。新しいデザインにするときは Layout の中へ移す。
- JS が動かない端末では、React のページなので本文も出ない（試作は静的な HTML なので読めた）。必要なら、ビルド時に HTML を書き出す仕組み（プリレンダリング）を別に検討する。
- 下層ページで 3D を足したら、そのシーンの静止画（8.5）と、`main.tsx` の先読みの条件（8.1）を忘れない。
