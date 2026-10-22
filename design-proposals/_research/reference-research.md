# 参考調査（株式会社オウバース コーポレートサイト刷新）

- 作成日: 2026-10-08
- 目的: 刷新の実装とデザイン判断の根拠になる材料を集める。
- 調べ方:
  - Web 検索と公式ドキュメントの閲覧。
  - 参考サイトの HTML / CSS を直接取得し、フォント・ライブラリ・色の指定を読んだ（取得日 2026-10-08）。
  - 参考サイトをブラウザ（幅 1280px）で開き、最初の画面を目視した。
  - ワンキャリアは `design-proposals/_reference/onecareer/` の画像（幅 1440px）も使った。
- 書き方の約束:
  - 出典のある事実は「出典:」として URL を付けた。
  - 自分で取得・目視して確かめたことは「本調査で確認」と書いた。
  - 確認できなかったことは「未確認」と書いた。
  - 「示唆」「案」と書いた部分は、事実ではなく、この調査からの提案である。
- オウバースの事実（料金、相談の流れ、実績など）は、この文書では作っていない。2 章で「原稿が必要な要素」として分けた。

---

## 0. 結論

1. 日本のテック企業サイトで共通するのは「明るい背景、大きな日本語コピー、英語ラベル＋日本語見出しの組み合わせ、控えめな動き」である。黒背景＋ネオン色は、海外の開発者向けツール（Linear など）に多く、日本の企業サイトでは少数派だった（1 章）。
2. ワンキャリアが「おしゃれ」に見える理由は、装飾ではなく「引き算」にある。色は紺 1 色（#00202f）と薄い灰色 2 段階（#f8f8f8 / #f2f2f2）だけ。最初の画面は文字だけ。欧文の見出しを大きく、日本語の小見出しを小さく添える。余白が広い。動きは「文字が線状に現れる」程度に抑えている（1.3）。
3. オウバースのロゴの紺（#133455 付近）は、ワンキャリアの紺（#00202f）や Preferred Networks の紺背景と同じ系統である。紺＋生成り色（オフホワイト）＋アクセント 1 色という構成は、参考例と矛盾しない（1.6）。
4. 地方の中小企業経営者向けの信頼要素で、根拠（NN/g、BtoB サイトチェックリスト 180 項目）が示すのは「料金の目安を隠さない」「相談の前に分かることを増やす」「連絡先を複数出す」「電話番号を出す」「事例に数字を添える」である。ただし料金・流れ・実績はすべてオウバースの原稿が必要になる（2 章）。
5. 日本語タイポグラフィで今すぐ安全に使えるのは `lang="ja"`、`line-height` 1.7〜2.0（本文）、`font-feature-settings: "palt"`（見出しのみ）、`text-wrap: balance`（日本語は要確認）、`word-break: auto-phrase`（Chrome のみ、無害）である。`text-spacing-trim` は Safari / Firefox 未対応、`hanging-punctuation` は Safari のみ（3 章）。
6. Vite + React の SPA のままでも Google はインデックスできる。ただし Google 自身が「サーバー側レンダリング（プリレンダリング）も検討せよ」と書いている。ページが 6 本で全部静的なので、ビルド時にルートごとの HTML を作る「プリレンダリング」を勧める。Netlify の旧プリレンダリング機能は 2026 年 1〜3 月に停止済みで、拡張機能（Prerender extension）に置き換わった（4 章）。
7. 日本語 Web フォントの実測: Google Fonts の Noto Sans JP は 400 と 700 の 2 ウェイトで 248 個の分割ファイルになる。1 ファイルは 32〜83KB。ブラウザは使う文字の分だけ読む。tech-audit.md の実測ではトップページで約 730KB 増える。ウェイトを 2 つに絞り、`preconnect` を入れ、見出し用はサブセット化するのが現実的である（3.1、4.4）。

---

## 1. 日本の AI / DX 系・テック企業サイトの傾向（2025〜2026）

### 1.1 直接確認した対象

下の表はすべて本調査で確認した内容である（HTML / CSS 取得と幅 1280px での目視、2026-10-08）。「評価が高い」の根拠は、受賞歴がある場合はそれを 1.5 に書いた。それ以外は、業界で参照されることが多いサイトを選んだ。選定は本調査の判断である。

| サイト | URL | 最初の画面 | 背景 | 見出しの言語 | フォント（HTML で確認） | 技術（HTML で確認） |
|---|---|---|---|---|---|---|
| ワンキャリア | https://onecareer.co.jp/ | 文字だけ。「人の数だけ、キャリアをつくる。」右寄せ。ロゴのアニメーション動画を preload | #f8f8f8 | 欧文見出し大 ＋ 日本語小見出し | Google Fonts Noto Sans JP 400/500、Adobe Fonts「jaf-bernina-sans」400/600/700、本文は游ゴシック系のシステムフォント指定 | WordPress + WPML、jQuery 1.12.4、Swiper、GSAP、Splitting |
| PKSHA Technology | https://www.pkshatech.com/ | 薄い灰色の質感背景に巨大な欧文「COEVOLUTION OF PEOPLE & SOFTWARE」、右に小さく「人とソフトウエアの共進化」 | 薄灰 | 欧文大 ＋ 日本語小 | 自社フォント「pksha」「Europa-Bold」の指定 | Gatsby 4 |
| LayerX | https://layerx.co.jp/ | 白地に大きな日本語「未来の希望を、実装しよう。」、下に灰色の英語「Creating a Future Full of Hope.」。読み込み直後は文字が消えていて、数秒後に現れる | 白 | 日本語大 ＋ 英語小 | Google Fonts Noto Sans JP 400/500/700、FONTPLUS | WordPress |
| SmartHR | https://smarthr.co.jp/ | オフィスの実写（全面）に白文字のミッション。次に巨大な英語「well-working」と日本語ラベル「ミッション」 | 写真 → 白 | 日本語 ＋ 英語大見出し | 指定なし（システムフォント） | Astro（`data-astro` 属性 831 個） |
| Sakana AI | https://sakana.ai/ja/ | 白地中央にロゴ、「日本から、フロンティアAIを」、ボタン 2 つ（お問い合わせ / Sakana Chat を試す） | 白 | 日本語 | Google Fonts Poppins 400〜700 ＋ Noto Sans JP 400〜700 | 静的 HTML（フレームワーク痕跡なし） |
| Preferred Networks | https://www.preferred.jp/ja/ | 紺一色に白の大きな日本語「現実世界を計算可能にし、共に未来を創り出す」 | 紺 | 日本語 | 指定なし | Next.js |
| Sansan | https://jp.corp-sansan.com/ | 実写動画（全面）に白の欧文「CEO & AI」、「Play Movie」 | 動画 | 欧文 | Adobe Fonts（typekit） | WordPress |
| Ubie | https://ubie.life/ | ピンク→青のグラデーションに日本語コピー、相手別のボタン 3 つ（医療機関 / 製薬企業 / 採用） | グラデーション | 日本語 | Material Symbols を `text=` パラメータで最小化して読込 | Next.js |
| Goodpatch | https://goodpatch.com/ja | 青一色のローディング画面が 10 秒以上続いた（本調査の環境） | 青 | - | CSS 変数 `--font-japanese`、`font-feature-settings` 指定あり | Next.js + GSAP |
| エクサウィザーズ | https://exawizards.com/ | 都市上空の CG 波形（全面）に白の日本語「その情熱に、AIの力を」、Cookie バナー | 写真 CG | 日本語 | 指定なし | WordPress + Swiper |
| Ridgelinez | https://www.ridgelinez.com/ | 暗い画像のカルーセルに「トピックス」、Cookie バナー | 暗色 | 日本語 | FONTPLUS ＋ Google Fonts Prompt | WordPress + Swiper + Lottie |
| ABEJA | https://www.abejainc.com/ | （目視せず） | - | - | Montserrat / Avenir / Barlow | Wix |

注:
- LayerX の HTML には `generator` として「WordPress 7.1.3」とある。本調査ではその値をそのまま記録した。
- フォントは `<link>` と CSS の `font-family` 指定から読んだ。実際の描画で使われているかは別である。

### 1.2 共通する傾向

本調査で確認した 12 サイトから読み取れる傾向。出典のある一般論は後ろに付けた。

**情報設計**
- トップページの順番は「ミッション → 事業 / サービス → ニュース → 採用 → 問い合わせ」がほぼ共通（ワンキャリア、LayerX、PKSHA、SmartHR、PFN）。
- 見出しは「英語ラベル（小）＋ 日本語見出し（大）」か、その逆の組み合わせが多い。ワンキャリアは英語を大、日本語を小にしている。LayerX は日本語を大、英語を小にしている。
- ナビゲーションは日本語表記が多数派（LayerX、SmartHR、PFN、Sansan、Ubie）。英語のみは PKSHA とワンキャリア。
- 問い合わせの文言は「お問い合わせ」か「CONTACT」。PFN は「未掲載事例、プロダクト・ソリューション、研究開発についてお気軽にお問い合わせください」と一文を添えている。
- BtoB サイトチェックリスト（ベイジ・才流・WACUL）は「英語のメッセージや抽象的なメッセージをファーストビューに置かない」「英語や専門用語を使わない」と書いている。欧文を大きく使うワンキャリアや PKSHA は、この原則とは逆の選択をしている。地方の経営者が相手なら、チェックリスト側に寄せたほうがよい（示唆）。出典: https://www.100inc.co.jp/hubfs/100inc-corp/image/service/package-service/b2b_website_checklist_ver1.0.pdf

**ヒーロー（最初の画面）の作り方**
- 型は 4 つあった。
  1. 文字だけ（ワンキャリア、LayerX、Sakana AI、PFN）。
  2. 巨大な欧文 ＋ 小さな日本語（PKSHA）。
  3. 実写の写真・動画の全面敷き ＋ 白文字（SmartHR、Sansan、エクサウィザーズ）。
  4. グラデーション背景 ＋ 相手別ボタン（Ubie）。
- 文字だけの型は、写真の権利や品質の問題が出ない。asset-audit.md で「そのまま使える写真が 1 枚もない」と判定されたオウバースには、この型が合う（示唆）。
- 「ローディング画面で待たせる」（Goodpatch）、「Cookie バナーで最初の画面を隠す」（PFN、エクサウィザーズ、Ridgelinez）は、チェックリストの「ローディングやアニメーションなどでユーザーを待たせない」「ファーストビューに多くのユーザーが必要としない PR やバナーを設置しない」に反する。
- 海外の 2025 年の解説でも「大きく自信のある見出し＋広い行間」「余白を広く」「色は抑え、CTA だけに 1 色」が傾向として挙がっている。出典: https://seahawkmedia.com/?p=362923 、 https://www.figma.com/ja-jp/resource-library/web-design-trends/

**配色**
- 日本のサイトは明るい背景が多数。白または #f8f8f8 のような生成り（ワンキャリア、LayerX、Sakana AI、Vercel）。紺一色は PFN。
- 色数は少ない。ワンキャリアは紺 1 色＋灰色。LayerX は青 1 色のボタン。Ubie はグラデーション 1 面。
- 黒背景は Linear（海外）と Ridgelinez の画像部分だけだった。海外の AI スタートアップでは 7 割超がダークモードという記事があるが、日本の企業サイトでは少数派である。出典: https://www.vezadigital.com/post/best-ai-website-design-examples
- 「脳や回路のイラストでAIらしさを出す」のは避けるよう勧める記事がある。出典: 同上

**タイポグラフィ**
- 日本語本文は Noto Sans JP（Google Fonts）が多い（ワンキャリア、LayerX、Sakana AI）。欧文は別フォントを重ねる（ワンキャリア: jaf-bernina-sans、Sakana AI: Poppins、Ridgelinez: Prompt）。
- 有料の和文 Web フォント（FONTPLUS、Adobe Fonts）を使うサイトもある（LayerX、Sansan、Ridgelinez）。
- 見出しは大きい。ワンキャリアの欧文見出しは幅 1440px で高さ約 70px、ミッションの日本語は約 65px だった（画像から目測）。

**動きの使い方**
- 文字が現れる演出（ワンキャリア: `c-lineShow`、`c-sectMaskTitle`、`c-fadeInUp` というクラス名）、スクロールに応じた表示（`js-inView`）が中心。派手な 3D や常時動く背景は少ない。
- 2025 年の解説は「動きは添えるが主張させない」方向を示す。実装は `prefers-reduced-motion` を前提にする。Lenis はこの設定を自動で尊重する。出典: https://docsearch.algolia.com/mcp/docs/repo/darkroomengineering/lenis 、 https://www.ui-skills.com/skills/iart-ai/accessible-animation/
- CSS だけのスクロール連動アニメーション（scroll-driven animations）は Chrome / Edge 115 以降に加えて Safari 26 で使えるようになった。出典: https://ics.media/en/entry/230718/ 、 https://conffab.com/elsewhere/start-using-scroll-driven-animations-today/
- チェックリストは「アニメーションなどの余計な演出をつけて、コンテンツに没入する邪魔をしない」と書いている。出典: 1.2 冒頭の PDF

### 1.3 ワンキャリアはなぜ「おしゃれ」と言われるのか

以下は本調査の分析である。根拠は `_reference/onecareer/` の画像の画素測定と、取得した HTML / CSS（`assets/styles/app.css`、243KB）。

**色（画素と CSS の両方で確認）**
- 背景: #f8f8f8（ページ）、#f2f2f2（交互のセクション）。真っ白ではない。
- 文字: #00202f（紺）。黒ではない。CSS 内で最も多く使われる色（81 回）。
- 罫線: #dcdcdc。薄い文字: #a5b0b5。
- サービスロゴの青 #0085ce 以外に、強い色がない。
- 結果として「紺 1 色＋灰 3 段階」で画面が成り立つ。色が少ないので上品に見える。

**最初の画面**
- 写真も図もない。「Our Mission」という小さなラベルと、ミッションの 2 行だけ。右寄せ。周囲に広い余白。
- 唯一の動きはロゴのアニメーション動画（`key-logo_animation.mp4`、`<link rel="preload">` で先読み）。
- スマホでも同じ構成（画像 `mobile-01.png`）。

**見出しの組み方**
- 欧文の大きな見出し（Services、News、Recruit、Investors Relations）に、灰色の小さな日本語（サービス、ニュース、採用情報、投資家情報）を添える。
- 5 Core Values の一覧は「日本語（紺・太）＋英語（灰・細）」を 1 行に並べ、罫線で区切るだけ。
- 欧文見出しは Adobe Fonts の「jaf-bernina-sans」（JAF Bernina Sans）。やや丸みのあるヒューマニスト系サンセリフで、Helvetica 系より柔らかい。
- 日本語本文は CSS で `游ゴシック体, YuGothic, 游ゴシック, Yu Gothic, Hiragino Kaku Gothic Pro, Meiryo, Noto Sans JP, sans-serif` の順。つまりシステムフォント優先で、Noto Sans JP は保険。Google Fonts から読むのは 400 と 500 の 2 ウェイトだけ。
- 字間: `letter-spacing: -.01em` が 80 か所（欧文を少し詰める）。`.05em` が 5 か所（日本語の小さなラベル）。
- 行間: 本文は 1.7〜2.0（`line-height: 1.8` 16 か所、`2` 22 か所、`1.7` 12 か所）。見出しは 1〜1.4。

**部品**
- ボタンは「丸い影付きの錠剤型＋左の小さな点＋View more」で統一（クラス `c-btn__circle`）。7 か所すべて同じ。
- ニュースはタグ（紺のピル）と日付、1 行見出しだけ。
- フッターは紺の文字と SNS の丸いボタン。

**動き**
- クラス名から、文字が線状に現れる演出（`c-lineShow__item`、`js-lineShowItemPc/Sp`）、見出しのマスク（`c-sectMaskTitle__textLayerA/B`）、フェードアップ（`c-fadeInUp--box`）、画面内判定（`js-inView`）を使っている。
- 「JOIN OUR TEAM」の円形テキストが回る部品がある（画像 `desktop-04.png`）。
- ライブラリは Swiper、GSAP、Splitting（文字分割）。jQuery 1.12.4 も読んでいる。

**まとめ（分析）**
- 「おしゃれ」の正体は、色数・要素数・動きの量を減らし、残した文字と余白の質を上げていることにある。
- 技術は特別ではない（WordPress + jQuery）。再現は Tailwind + React でも可能である。
- 弱点もある。チェックリストの「ファーストビューに CTA を置く」「英語のメッセージをファーストビューに置かない」には反する。採用・IR が主目的の上場企業だから成り立つ構成で、問い合わせを取りたい中小企業向けサイトではそのまま真似しないほうがよい（示唆）。
- リニューアルの時期と制作会社: 未確認。検索では見つからなかった。

### 1.4 海外の代表例との違い

本調査で幅 1280px で目視した（2026-10-08）。

| サイト | 最初の画面 | 背景 | 特徴 |
|---|---|---|---|
| Linear https://linear.app/ | 白の大きな英語見出し「The product development system for teams and agents」の下に、製品 UI のスクリーンショット | 黒 | 技術は Next.js。製品画面そのものが主役 |
| Vercel https://vercel.com/ | 「Agentic Infrastructure」＋ 黒い三角形 ＋ 顧客ロゴの列 | 純白 | 技術は Next.js。幾何学図形と顧客ロゴ |
| Stripe https://stripe.com/jp | 上部にグラデーション帯、日本語見出しの一部をグラデーション色に、下に顧客ロゴ | 白 | 技術は Next.js。日本語版でも英語版と同じ構成 |

違い（分析）:
1. 海外の 3 社は「製品」か「顧客ロゴ」を最初の画面に出す。日本のサイトは「ミッションの言葉」を出す。
2. Linear の黒背景は開発者向けという前提がある。「ブランドに合わなくても真似されている」という批評がある。出典: https://anthonyhobday.com/blog/20230119.html 。2025 年の解説では Linear 自身が色を減らし白黒寄りに動いたとされる。出典: https://blog.logrocket.com/ux-design/linear-design
3. Stripe の強みは「グラデーション」より「文字の階層と余白の規律」だという再構成資料がある。出典: https://opendesigner.io/de/blog/recreating-stripe-linear-vercel-design-systems-with-design-md （第三者の再構成であり公式資料ではない）
4. 日本語は欧文より字面が重い。海外の「極太の欧文見出し」をそのまま日本語に置き換えると黒く見える。ワンキャリアや LayerX が欧文を灰色で小さく添えるのは、この重さを調整する手法と解釈できる（分析）。
5. 現状のオウバースのサイト（黒＋ネオン緑＋サイバー都市）は Linear 型の表層だけを借りた形で、日本のサイトの多数派とも、紺のロゴとも合っていない。

### 1.5 受賞サイト（評価の根拠として）

第 13 回 Web グランプリ（2025 年、日本アドバタイザーズ協会 Web 広告研究会）企業グランプリ部門。出典: https://webtan.impress.co.jp/n/2025/12/11/51852 、 https://award.dmi.jaa.or.jp/pdf/wgp2025_release_20251113.pdf

- コーポレートサイト賞 グランプリ: 集英社「2026年度 採用サイト」 https://www.shueisha.co.jp/2026saiyo/
- コーポレートサイト賞 優秀賞: ニッカウヰスキー https://www.nikka.com 、竹中庭園緑化 https://www.takenaka-teienryokka.com/ 、日清食品グループ https://www.nissin.com/jp/
- 企業 BtoB サイト賞 グランプリ: NTT 東日本「Lumiarch」 https://lumiarch.ntt-east.co.jp/
- 企業 BtoB サイト賞 優秀賞: 日本ガイシ https://www.ngk.co.jp/yamasakishigeru/ 、岩崎電気 https://www.iwasaki.co.jp/
- アクセシビリティ賞 グランプリ: 中外製薬 創業 100 周年サイト https://www.chugai-pharm.co.jp/100th/

AI / DX 専業の企業は受賞していない。AI 企業サイトのデザインを評価した記事は検索では見つからなかった（未確認）。

### 1.6 オウバースへの示唆（提案）

- 色: ロゴの紺（#133455 付近）を文字色と主色に使う。背景は #f8f8f8 前後の生成り。アクセントは 1 色（現状のネオン緑 #42ea95 は紺と合わないため置き換える）。
- 最初の画面: 写真を使わず、日本語の一文を大きく置く。英語は小さく灰色で添えるか、使わない。CTA（相談ボタン）を最初の画面に置く。
- 見出し: 「英語ラベル小＋日本語見出し大」。ナビは日本語。
- 動き: 文字のフェードアップと画面内判定だけ。`prefers-reduced-motion` で止める。
- 写真: asset-audit.md の判定どおり、残すのはセミナーの実写だけ。他は図・画面モック・文字組みで作る。

---

## 2. 地方の中小企業経営者向け B2B サイトで信頼につながる要素

### 2.1 根拠

**NN/g（Nielsen Norman Group）「What B2B Designers Can Learn from B2C About Building Trust」（2019）**
出典: https://www.nngroup.com/articles/b2b-trust-from-b2c/
- B2B の買い手の不安: 乗り換えの費用、予算（後から想定外の費用が出ないか）、営業担当の押しの強さ、個人情報の入力、社内説明。
- 価格: 「価格を示す最初のサイトが、ユーザーの期待の基準になる（the first site to show a price can anchor users' expectations）」。価格を隠すと「高すぎる」「何か隠している」と受け取られる。正確な金額が出せないなら、開始価格や価格帯、価格例を出す。
- 営業との接触: 連絡する前に分かる情報を増やす（仕組みの説明、FAQ）。情報を求めるときは理由を書く。連絡手段はメールと電話を最低限用意し、フォームやチャットも検討する。
- 社内説明: 平易な言葉で書く。専門用語はその場で定義する。事例は数字付きで。推薦の声には肩書と所属を付ける。会社の所在地と「人」を見せる（About / チームページ）。

**BtoB サイト・チェックリスト ver1.0（ベイジ・才流・WACUL、180 項目）**
出典: https://www.100inc.co.jp/hubfs/100inc-corp/image/service/package-service/b2b_website_checklist_ver1.0.pdf
本調査で PDF を文字化して読んだ。関係する項目を原文のまま抜く。
- CTA: 「ホームのファーストビューに CTA もしくはフォーム（全部/一部）が設置してある」「CTA には電話番号など、オンラインに限らず重要なアクションが記載されている」「CTA には登録にかかる費用、時間、締切り、キャンペーン情報など、クリック率を高める情報が含まれている」
- ナビゲーション: 「日本語で、一目見て内容が想像できるラベリングとする」「英語や専門用語を使わない」「グローバルナビゲーションのメニューはできれば 7 つ以内にまとめ、CTA を含める」
- ホーム: 「企業やサービス、製品を端的に表現するコピーが真っ先に目に入る」「英語のメッセージや抽象的なメッセージをファーストビューに置かない」「初めて来た人、よく知らない人を優先した設計がなされている」「ローディングやアニメーションなどでユーザーを待たせない」「ホームの文字量を 3000 文字以上にする」
- 特徴ページ: 「問題提起→結果→実証→信頼→安心の基本的な枠組みでコンテンツ構成されている」「見出しは 20 字程度、多くても 40 字未満」「本文は 100〜200 字程度」「『ソリューション』『価値提案』などの中身がない抽象語は使わない」
- 事例: 「事例は 10 件以上掲載する」「信頼に繋がる著名企業の実績と、自分事化できる身近な実績の、両方を掲載する」「元々どういう悩みがあり、どういうプロセスで、どう解決したかを、可能であれば数字を添えて提示する」「事例インタビューの写真は、プロのカメラマンに依頼し、良質な写真を掲載する」
- 価格: 「オーダーメイド型で価格体系が曖昧な場合でも、価格例などで金額の目安を伝える」「価格を掲載できない場合も、価格ページは用意する」「価格に関するよくある質問と回答を用意する」「専門用語を使わず、できるだけ分かりやすく説明する」
- 会社情報: 「組織規模、上場の有無、売上規模、主要取引先、資本関係などを掲載し、信頼できる企業であることを証明する」「経営者や役員の経歴を掲載し、経営層に対し、信頼感や共感を生む可能性を高める」「コンサル系の仕事など、人が提供するサービスの場合、窓口に立つ社員の顔写真を載せて、安心感を与える」
- フォーム: 「1 ページで完結させる」「急いでいるユーザー向けにフォーム内に電話番号を表示する」「自動回答メールは、人の温かみを感じさせる文面にする」
- その他: 「文字サイズは、PC では 16px 以上とし、小さく読みにくい文字は使わない」

**調査データ（買い手が何を見るか）**
- KoMarketing / Huff Industrial Marketing「B2B Web Usability Report 2015」（回答 262 人）: 信頼を最も高める要素は「詳しい連絡先情報」。64% がトップページに連絡先を求める。出典: https://marketingprofs.com/charts/2015/27454/what-b2b-buyers-value-most-on-vendor-websites （2015 年の調査。古い）
- NN/g の 2006 年研究の報道: 「正確な価格でなくても価格帯を示すと商談が進む」。出典: https://www.destinationcrm.com/Articles/CRM-News/CRM-Featured-Articles/B2B-Web-Sites-Are-Dropping-the-Ball-42449.aspx

**中小企業側の状況（相手が何に困っているか）**
- 中小機構「中小企業の DX 推進に関する調査」（2025 年 12 月実施、1,000 社、2026 年 2 月公表）: DX に取り組む・検討中は 39.1%。AI 活用は 28.4%（前回比 +14.1pt）。課題は専門人材の不足と予算の確保。出典: https://sogyotecho.jp/news/20260209dx-research/ （二次情報。原典は中小機構）
- Leach 社「中小企業 AI 導入実態調査 2026」: 導入率 12%、最大の障壁は「何から始めればいいか分からない」62%。ただし支援事業者による発表で、母数は 40 社超。出典: https://prtimes.jp/main/html/rd/p/000000045.000153035.html
- IPA の資料: DX を進めない理由は「知識や情報の不足」「人材不足」「技術不足」「予算不足」。出典: https://www.ipa.go.jp/digital/chousa/discussion-paper/dx-talent-shortage.html
- 埼玉県の調査: 課題は「DX を担う人材がいない」「何をどう進めていいか分からない」。出典: https://zenkyo.or.jp/chiiki/docs/jigyou2025/11_saitama_p2025.pdf
- 示唆: サイトは「何から始めるか」「いくらかかるか」「誰が来るのか」に先に答えると、相談の心理的な障壁が下がる。

### 2.2 要素の一覧（原稿が不要なものと必要なものを分ける）

**A. 原稿がなくても実装で決められる要素**
- CTA を最初の画面、各セクション末、フォーム内に置く。
- ナビを日本語 7 項目以内にし、「相談する」を含める。
- 連絡手段を複数出す（フォーム、メール、電話）。電話番号は会社概要に載っている既存の事実のみ使う（content-inventory.md 参照）。
- 本文 16px 以上、専門用語の初出に補足。
- フォームは 1 ページ。必須項目だけ。送信後の自動返信文は「原稿が必要」。
- 404 ページを作る（現状はない）。
- 「DX」「AI」「PoC」「RPA」の用語に短い説明を添える。

**B. オウバースの原稿が必要な要素（この文書では内容を作らない）**

| 要素 | 必要な事実 | 根拠 |
|---|---|---|
| 相談の流れ | 初回相談の有無・費用・所要時間、何回目で何を出すか、返信までの日数、オンライン / 訪問の可否、対応地域 | NN/g（連絡前に分かることを増やす）、チェックリスト（登録にかかる費用・時間を CTA に書く） |
| 対応範囲 | 何をやるか、何をやらないか（例: 業種、企業規模、開発の有無、保守の有無）。得意な業務の種類 | チェックリスト（特徴ページ、抽象語を使わない） |
| 料金の考え方 | 金額そのものが出せなくても「月額か都度か」「初期費用の有無」「価格例」「何で金額が変わるか」 | NN/g（開始価格・価格帯・価格例）、チェックリスト（価格ページは用意する、価格の FAQ） |
| よくある質問 | 質問の候補は下に列挙。回答はすべて原稿が必要 | NN/g（FAQ で営業接触前の不安に答える） |
| 事例・実績 | 顧客名の掲載許可、業種、規模、悩み、やったこと、結果の数字。現状の素材で使えるのはセミナーの実写のみ（asset-audit.md） | チェックリスト（10 件以上、数字を添える） |
| 会社情報 | 既存の会社概要（content-inventory.md）に加え、人数、取引先、所属団体、取得資格があれば | チェックリスト（組織規模、主要取引先） |
| 「人」の見せ方 | 代表メッセージは削除が決まっている。チェックリストは「窓口に立つ社員の顔写真」を勧める。代替（担当者の写真、名前だけ、載せない）は判断が必要 | チェックリスト（会社情報の項） |
| 補助金 | 「デジタル化・AI 導入補助金 2026」（旧 IT 導入補助金）は、登録された IT 導入支援事業者との連携が原則。オウバースが登録事業者かどうかは未確認。登録していなければ書かない | 出典: https://j-net21.smrj.go.jp/news/nskto6000001ifzj.html 、 https://it-shien.smrj.go.jp/ |
| セキュリティ・契約 | 秘密保持契約の可否、データの扱い。既存の「情報セキュリティ基本方針」ページと矛盾しないこと | NN/g（データ要求の理由を書く） |

**FAQ の質問候補（回答は原稿が必要）**
- 何から相談すればよいか。
- 相談に費用はかかるか。
- 小さな会社でも依頼できるか。
- 和歌山県外でも対応するか。
- 料金はどのように決まるか。
- どのくらいの期間がかかるか。
- 導入後の運用や保守はどうなるか。
- 社内に IT 担当がいなくても大丈夫か。
- 補助金は使えるか。
- データや秘密情報はどう扱うか。

### 2.3 相談の流れの「型」（内容は原稿待ち）

チェックリストと NN/g から、流れの見せ方だけを整理する。各ステップの内容・日数・費用は原稿が必要。

1. 問い合わせ（フォーム / 電話 / メール）→ 返信の目安を書く。
2. 初回の相談（オンラインか訪問か、所要時間、費用の有無）。
3. 現状の整理と提案（何を出すか、費用の有無）。
4. 契約・着手。
5. 伴走・運用（頻度、連絡手段）。

自治体の伴走支援事業は「キックオフ → 現状把握 → 課題整理 → 戦略策定 → 実行支援」の 4〜5 段階で説明している例が多い。出典: https://www.saitama-j.or.jp/wp-content/uploads/2025/04/R7DX_chirashi.pdf 、 https://www.pref.akita.lg.jp/uploads/public/archive_0000070900_00/03_デジタルイノベーション戦略室_地域密着DX支援チラシ.pdf 。これは「見せ方の参考」であり、オウバースの流れではない。

---

## 3. 日本語 Web タイポグラフィの実務上の要点

### 3.1 和文 Web フォントの選び方

**Google Fonts で使える和文フォント（本調査で CSS API に問い合わせて 200 を確認、2026-10-08）**
Noto Sans JP、Zen Kaku Gothic New、BIZ UDPGothic、IBM Plex Sans JP、Murecho、M PLUS 2、LINE Seed JP、Noto Serif JP、Shippori Mincho、Zen Old Mincho。いずれも 400 / 700 の 2 ウェイトで 238〜248 個の分割ファイル（unicode-range）になる。

**実測（Noto Sans JP、Google Fonts、本調査）**
- `wght@400;700` の CSS は 229KB、`@font-face` が 248 個（1 ウェイトあたり 124 分割）。
- 分割ファイル 1 個は 32〜83KB（最初の 5 個を測定）。
- 248 個を全部足すと 10.9MB。ただしブラウザはページで使う文字を含む分割だけを読む。
- 可変フォント指定（`wght@100..900`）は 124 分割で 1 ファイルに全ウェイトが入る。
- tech-audit.md の実測では、日本語 Web フォントを入れるとトップページ初回で約 730KB 増える。

**Google Fonts の仕組み**
- 日本語は文字の出現頻度で分割し、必要な分割だけを配信する。出典: https://developers.googleblog.com/en/google-fonts-launches-japanese-support/
- `text=` パラメータで、指定した文字だけのフォントを返せる。「最大 90% 削減」と公式に書かれている。文字が固定の見出し専用。指定外の文字は正しく表示されない。出典: https://developers.google.com/fonts/docs/getting_started?hl=ja 、 https://web.dev/articles/api-for-fast-beautiful-web-fonts 。Ubie はアイコンフォントにこの方法を使っている（本調査で確認）。

**自前でサブセット化する場合**
- GUI ツールは字詰め情報（GPOS）を落とすことがある。fontTools の `pyftsubset` で `--layout-features='*'` を付けると保持できる。出典: https://uhiyama-lab.com/ja/blog/webdev/optimize-subset-fonttools/
- 静的な Noto Sans JP は Regular / Bold 各約 4MB（WOFF）。出典: 同上

**選び方（提案）**
- 本文: Noto Sans JP か BIZ UDPGothic（可読性重視）。ワンキャリアのようにシステムフォント（ヒラギノ、游ゴシック）を先に書き、Web フォントを保険にする構成もある。
- 見出し: 本文と同じ書体のウェイト違い（700）が最も安全。欧文を目立たせたい場合だけ Inter などを重ねる。
- ウェイトは 400 と 700 の 2 つ（必要なら 500 を追加）に絞る。
- `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>` を入れる。`display=swap` を付ける。
- 現状のコードの Space Grotesk / Orbitron は読み込まれていない（tech-audit.md）。刷新では指定を消す。

### 3.2 行間・字間

- WCAG 2.1 達成基準 1.4.12（テキストの間隔）は「利用者が行間 1.5、字間 0.12em、語間 0.16em、段落後 2em に変えても崩れないこと」を求める。推奨値ではない。出典: https://www.w3.org/WAI/WCAG21/Understanding/text-spacing
- JLReq（W3C「日本語組版処理の要件」）は、日本語本文の基本を「ベタ組」（字間を空けない）とする。出典: https://w3c.github.io/jlreq/docs/line-composition/
- 字間を広げると行末に余白が残り、両端揃えが乱れる問題が W3C i18n で指摘されている。出典: https://lists.w3.org/Archives/Public/public-i18n-archive/2021AprJun/0204.html
- 実務の目安（出典のある数値ではなく、本調査で確認したワンキャリアの CSS と慣行）: 本文 `line-height` 1.7〜2.0、見出し 1.2〜1.4。字間は本文 0〜0.02em、小さなラベル 0.05em 程度、欧文の大見出しは -0.01〜-0.03em。
- 本文サイズは PC で 16px 以上（チェックリスト）。

### 3.3 `palt`（プロポーショナルメトリクス）

出典: https://ics.media/entry/14087/
- `font-feature-settings: "palt" 1;` で字間を詰める。カタカナの「ォ」「ト」などで効果が大きい。
- 効くフォント: ヒラギノ角ゴ・明朝、游ゴシック・明朝、Noto Sans CJK JP。メイリオは等幅設計のため効かない。
- 字間が詰まりすぎたら `letter-spacing` を足す。両方同時に使える。
- 本文への影響が大きいと感じたら見出しだけに使う。
- 注意: Windows の Yu Gothic UI（`system-ui`）は `palt` / `halt` のデータに欠陥があり、`text-spacing-trim` と組み合わせると描画が崩れる議論があった（2024〜2025 年）。出典: https://lists.w3.org/Archives/Public/public-css-archive/2025Sep/0977.html 。`system-ui` を和文の第一候補にしない（提案）。

### 3.4 禁則処理

- `line-break: strict` は小書き仮名と長音記号の行頭配置も禁止する。`normal` でも句読点の行頭配置はほぼ防げる。出典: https://developer.mozilla.org/ja/docs/Web/CSS/line-break
- `<html lang="ja">` が前提。現状の `index.html` は `lang="ja"` になっている（本調査で確認）。
- `hanging-punctuation`（句読点のぶら下げ）は Safari のみ対応。他は無視される。出典: https://developer.mozilla.org/docs/Web/CSS/hanging-punctuation

### 3.5 `text-wrap: balance` / `pretty`

- `balance`: Chrome / Edge 114、Firefox 121、Safari 17.5 以降。Chromium は 6 行以下、Firefox は 10 行以下に限る。出典: https://developer.chrome.com/blog/css-text-wrap-balance?hl=ja 、 https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/text-wrap-style
- `pretty`: Chrome / Edge 117、Safari 26 以降。Firefox は未対応。出典: https://caniuse.com/mdn-css_properties_text-wrap_pretty
- 日本語で `balance` を見出しに当てると意図しない改行が起きたという WordPress コアの報告がある。修正では英語のみ `balance`、他は `pretty` にした。出典: https://core.trac.wordpress.org/changeset/58979 、 https://lists.wordpress.org/pipermail/wp-trac/2024-July/526767.html
- 提案: 日本語見出しは `balance` を当てる前に実機で確認する。意図した位置で改行したい見出しは `<br>` か `<wbr>` を手で入れる。

### 3.6 `word-break: auto-phrase`（文節改行）

- Chrome 119 以降（Edge も）。Firefox、Safari は未対応（caniuse、2026 年時点の表）。出典: https://caniuse.com/mdn-css_properties_word-break_auto-phrase 、 https://developer.chrome.com/blog/css-i18n-features?hl=ja
- `lang="ja"` が必要。判定は機械学習（BudouX）なので外れることがある。`<wbr>` やゼロ幅スペースで補正できる。出典: 同上
- 未対応ブラウザでは無視されるだけで崩れない。見出しに付けておいて損はない。

### 3.7 `text-spacing-trim` / `text-autospace`

- `text-spacing-trim`（約物の詰め）: Chrome 123 以降。Safari、Firefox は未対応。出典: https://caniuse.com/mdn-css_properties_text-spacing-trim 、 https://developer.mozilla.org/en-US/docs/Web/CSS/text-spacing-trim
- `text-autospace`（和欧間の自動アキ）: Chrome 139、Safari 18.4 以降で使えるとする解説がある。MDN は 2025 年 11 月以降の主要ブラウザで利用可能としている。Firefox は 146 で実装済みとのコミュニティ情報がある。細かいバージョンは資料で食い違いがあるため、使う前に MDN と caniuse で確認する（未確認）。出典: https://developer.mozilla.org/en-US/docs/Web/CSS/text-autospace 、 https://scrapbox.io/petamoriken/日本語の_CSS_タイポグラフィ 、 https://connect.mozilla.org/t5/ideas/please-support-css-text-autospace/idi-p/94569
- 提案: どちらも「付けても崩れない」範囲で付ける。約物の詰めは Safari で効かないので、見た目を揃えたいなら `palt` と `letter-spacing` で調整する。

### 3.8 CSS の例（提案。未検証）

```css
html { font-family: "Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", sans-serif; }
body { font-size: 1rem; line-height: 1.9; letter-spacing: 0.01em; }
h1, h2, h3 {
  line-height: 1.3;
  font-feature-settings: "palt" 1;
  letter-spacing: 0.02em;
  word-break: auto-phrase;      /* Chrome のみ。他は無視される */
  overflow-wrap: anywhere;
}
:lang(ja) h1, :lang(ja) h2 { text-wrap: wrap; } /* balance は実機確認後に */
p { text-wrap: pretty; }       /* Firefox は無視 */
.num { font-feature-settings: "tnum" 1; } /* 数字の桁揃え（欧文フォントで） */
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
```

---

## 4. Vite + React の SPA のまま SEO と表示速度を保つ

### 4.1 Google 公式の立場

出典: https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics?hl=ja
- 「Google は、JavaScript ベースのウェブアプリを 3 つの主要なフェーズで処理します」（クロール、レンダリング、インデックス登録）。
- 「ページはこのキューで数秒間（またはそれ以上）待機することがあります」。
- 「`<title>` 要素とメタ ディスクリプションは、JavaScript で設定または変更できます」。
- canonical は「正規 URL を設定する最善の方法は HTML を使用することです」。
- ソフト 404 の回避: エラーページに JavaScript で `<meta name="robots" content="noindex">` を足すか、404 を返す URL へリダイレクトする。
- 「サーバー側でのレンダリング（プリ レンダリング）も有効な方法として検討してみてください」。
- web.dev「Rendering on the Web」は、静的レンダリング（ビルド時に URL ごとの HTML を作る）を「一貫して速い TTFB」「CDN に置ける」と評価し、「静的レンダリングかサーバーサイドレンダリングでほぼ賄えないか検討せよ」と書いている。出典: https://web.dev/articles/rendering-on-the-web
- Core Web Vitals の基準: LCP 2.5 秒以内、INP 200ms 以内、CLS 0.1 以下。いずれも 75 パーセンタイル。出典: https://web.dev/articles/vitals

### 4.2 プリレンダリングの要否と手段

**要否（判断）**
- 現状は 6 ルート、すべて静的。問い合わせフォーム以外に動的なものはない。
- SPA のままでも Google はインデックスする。ただし OGP を読む SNS や、JavaScript を実行しないボットには、`react-helmet-async` が書く `<title>` / OGP が見えない。`index.html` のフォールバック（content-inventory.md 10 章）だけになる。
- 結論: ビルド時プリレンダリング（ルートごとの HTML を生成）を勧める。ページ数が少ないので、費用は小さい。

**手段の比較（本調査で 2026-10-08 に確認）**

| 手段 | 状況 | 現状の構成との相性 |
|---|---|---|
| Netlify Prerender extension | 2025-12-16 に GA。旧プリレンダリング機能は Free が 2026-01-20、Personal / Pro が 2026-02-17、Enterprise が 2026-03-17 に停止済み。クローラーとプレビュー用サービスにだけ事前描画 HTML を返す。出典: https://www.netlify.com/changelog/2025-12-16-prerender-extension-ga/ | コードを変えずに済む。ただし人間の訪問者には SPA のまま。管理画面での設定が必要（未確認） |
| vite-react-ssg 0.9.2 | peerDependencies が `react-router-dom ^6.14.1`。README は「React Router v7 なら公式 SSG を使え」と案内。出典: https://github.com/Daydreamer-riri/vite-react-ssg | 現状は react-router-dom 7.13.0（本調査で node_modules を確認）。合わない |
| React Router framework mode の `prerender` | `react-router.config.ts` に `prerender: true` または配列。`ssr: false` と組み合わせると静的ファイルだけを出力。残りのパスは `__spa-fallback.html`。出典: https://reactrouter.com/how-to/pre-rendering | `routes.ts` と route module への書き換えが必要。react-router の最新は 8.4.0、react-router-dom は 7.18.4（npm、本調査で確認）。v8 では `react-router-dom` が廃止され `react-router` に統合されたとの変更履歴がある。出典: https://reactrouter.com/8.0.0/changelog.md |
| 自前スクリプト（`react-dom/server` の `renderToString` ＋ `StaticRouter` ＋ `react-helmet-async`）で 6 ルート分の HTML を書き出す | ライブラリ追加なし。ビルド後に Node で実行する | 現状の構成を変えずに済む。6 ページなら保守できる。ただし自前なので動作確認が必要（未検証） |
| Astro へ移行 | SmartHR が Astro を使っている（本調査で確認） | 作り直しに近い。今回の範囲を超える |

- `react-helmet-async` は 3.0.0 で React 19 に対応した（React 19 では `<title>` 等をネイティブに hoist する）。現状は 2.0.5 と React 18.3.1。React 18 のままなら現状で動く。出典: https://cdn.jsdelivr.net/npm/react-helmet-async@3.0.0/README.md
- 404 ページ: 現状は存在しない（content-inventory.md）。Netlify の `_redirects` で `/* /index.html 200` にしている場合、存在しない URL でも 200 を返す。404 用のページを作り `noindex` を付ける（Google 公式の方法）。

### 4.3 画像

- WebP は主要ブラウザで使える。AVIF は Chrome 85、Firefox 93、Safari 16.4 以降。出典: https://caniuse.com/avif
- `<picture>` で AVIF → WebP → JPEG の順に出し分け、`<img>` には `width` / `height` を必ず付ける（CLS 対策）。出典: https://frontendchecklist.io/rules/images/image-optimization
- 最初の画面の画像（使うなら）は `fetchpriority="high"`、`loading="lazy"` を付けない。それ以外は `loading="lazy"`。出典: https://www.marfeel.com/docs/site-technology/cwv-sitetech/lcp-cls-and-inp-optimization-quick-wins （二次情報）
- 現状の `FadeInImage.tsx` は `width` / `height` 指定がない（content-inventory.md）。刷新で直す。
- 変換は既に devDependencies にある `sharp` で足りる。
- 1.6 の示唆どおり、最初の画面を文字だけにすれば、LCP は見出しの文字になる。その場合はフォント読み込みが LCP を左右する（4.4）。

### 4.4 フォント

- 文字が LCP 要素のとき、Web フォントの到着が LCP を遅らせる。`font-display: swap` で先にシステムフォントを出す。出典: https://web.dev/articles/api-for-fast-beautiful-web-fonts
- 入れ替わりによる CLS は `size-adjust` などでフォールバックの寸法を合わせて抑える（和文フォント同士は寸法差が小さいので影響は欧文より小さい。本調査の見解）。
- Google Fonts を使うなら `preconnect` を 2 本（googleapis、gstatic）。自前配信なら本文用 woff2 を `<link rel="preload" as="font" crossorigin>` で先読みする。
- 分割配信（Google Fonts）は「最初の表示に必要な分割だけ」を読むので、実際の転送量はページの文字種で決まる。tech-audit.md の実測（約 730KB 増）を基準に、ウェイトを 2 つに絞って再計測する。
- Lighthouse の数値は、Chrome DevTools か PageSpeed Insights で刷新後に測る（本調査では測っていない）。

### 4.5 その他（tech-audit.md と合わせて）

- CSS は Tailwind v4 を正式に入れる（tech-audit.md 2 章）。今の `index.css` には新しいクラスが無い。
- ルートごとに `React.lazy` で分割すると、トップページの JS が減る（現状 280KB / gzip 83KB、tech-audit.md）。
- 未使用の依存（Radix UI 等 39 個）を外す（tech-audit.md）。
- `ScrollToTop.tsx` はハッシュを見ていない。下層からトップのセクションへ飛べない（content-inventory.md 5 項）。ハッシュ対応を入れる。
- `sitemap.xml`、`robots.txt`、JSON-LD、Search Console の verification タグは残す（content-inventory.md 10 章）。
- `theme-color` は現状 `#42ea95`。新しい主色に変える。

---

## 5. 未確認・注意

- ワンキャリアのサイトのリニューアル時期、制作会社: 未確認（検索で見つからず）。
- 「評価が高い AI / DX 企業サイト」を客観的に選んだ一覧は見つからなかった。1.1 の選定は本調査の判断である。
- Web グランプリ 2025 の受賞一覧は Web 担当者 Forum の記事と公式 PDF の表紙で確認した。PDF 本文の全文照合はしていない。
- `text-autospace` の対応バージョンは資料で食い違う。使う前に MDN / caniuse を確認する。
- Netlify Prerender extension の設定手順と料金: 未確認。
- 自前プリレンダリング用スクリプトの動作: 未検証。
- 中小企業の調査データのうち、中小機構と中小企業白書の数値は二次情報経由。引用するときは原典を確認する。
- 「デジタル化・AI 導入補助金 2026」の補助率（1/2、上限 450 万円）は民間ポータルの情報。公式の公募要領で確認する。オウバースが IT 導入支援事業者として登録されているかは未確認。
- 参考サイトの目視は幅 1280px の 1 画面のみ。スクロール後の構成は HTML のテキストから読んだ。
- LayerX は読み込み直後に文字が表示されない時間があった。Goodpatch はローディング画面が 10 秒以上続いた。本調査の環境（ブラウザ拡張の画面）による可能性がある。

---

## 6. 出典一覧

**1 章（サイト傾向）**
- ワンキャリア https://onecareer.co.jp/ （HTML、`assets/styles/app.css`、`assets/scripts/vendor.js`、Adobe Fonts `use.typekit.net/cty4acf.css` を 2026-10-08 に取得）
- PKSHA https://www.pkshatech.com/ 、LayerX https://layerx.co.jp/ 、SmartHR https://smarthr.co.jp/ 、Sakana AI https://sakana.ai/ 、Preferred Networks https://www.preferred.jp/ja/ 、Sansan https://jp.corp-sansan.com/ 、Ubie https://ubie.life/ 、Goodpatch https://goodpatch.com/ 、エクサウィザーズ https://exawizards.com/ 、Ridgelinez https://www.ridgelinez.com/ 、ABEJA https://www.abejainc.com/
- Linear https://linear.app/ 、Vercel https://vercel.com/ 、Stripe https://stripe.com/jp
- A critique of the Linear website https://anthonyhobday.com/blog/20230119.html
- The rise of Linear style design https://blog.logrocket.com/ux-design/linear-design
- Stripe / Linear / Vercel の再構成（第三者） https://opendesigner.io/de/blog/recreating-stripe-linear-vercel-design-systems-with-design-md
- Best AI Startup Website Design Examples (2026) https://www.vezadigital.com/post/best-ai-website-design-examples
- Top Corporate Web Design Trends for 2026 https://seahawkmedia.com/?p=362923
- Figma Web design trends https://www.figma.com/ja-jp/resource-library/web-design-trends/
- Web グランプリ 2025 受賞 https://webtan.impress.co.jp/n/2025/12/11/51852 、 https://award.dmi.jaa.or.jp/pdf/wgp2025_release_20251113.pdf
- Lenis と reduced motion https://docsearch.algolia.com/mcp/docs/repo/darkroomengineering/lenis
- CSS scroll-driven animations https://ics.media/en/entry/230718/ 、 https://conffab.com/elsewhere/start-using-scroll-driven-animations-today/

**2 章（B2B の信頼）**
- NN/g B2B trust https://www.nngroup.com/articles/b2b-trust-from-b2c/
- BtoB サイト・チェックリスト ver1.0 https://www.100inc.co.jp/hubfs/100inc-corp/image/service/package-service/b2b_website_checklist_ver1.0.pdf
- B2B Web Usability Report 2015 https://marketingprofs.com/charts/2015/27454/what-b2b-buyers-value-most-on-vendor-websites
- NN/g 2006 研究の報道 https://www.destinationcrm.com/Articles/CRM-News/CRM-Featured-Articles/B2B-Web-Sites-Are-Dropping-the-Ball-42449.aspx
- 中小機構調査（2026-02） https://sogyotecho.jp/news/20260209dx-research/
- 中小企業 AI 導入実態調査 2026 https://prtimes.jp/main/html/rd/p/000000045.000153035.html
- IPA DX 人材不足 https://www.ipa.go.jp/digital/chousa/discussion-paper/dx-talent-shortage.html
- 埼玉県 DX 伴走支援 https://zenkyo.or.jp/chiiki/docs/jigyou2025/11_saitama_p2025.pdf 、 https://www.saitama-j.or.jp/wp-content/uploads/2025/04/R7DX_chirashi.pdf
- 秋田県 地域密着 DX 支援 https://www.pref.akita.lg.jp/uploads/public/archive_0000070900_00/03_デジタルイノベーション戦略室_地域密着DX支援チラシ.pdf
- デジタル化・AI 導入補助金 https://j-net21.smrj.go.jp/news/nskto6000001ifzj.html 、 https://it-shien.smrj.go.jp/ 、 https://hojyokin-portal.jp/subsidies/82026

**3 章（タイポグラフィ）**
- Google Fonts 日本語対応 https://developers.googleblog.com/en/google-fonts-launches-japanese-support/
- Google Fonts `text=` https://developers.google.com/fonts/docs/getting_started?hl=ja 、 https://web.dev/articles/api-for-fast-beautiful-web-fonts
- fontTools サブセット https://uhiyama-lab.com/ja/blog/webdev/optimize-subset-fonttools/
- WCAG 1.4.12 https://www.w3.org/WAI/WCAG21/Understanding/text-spacing
- JLReq https://w3c.github.io/jlreq/docs/line-composition/
- W3C i18n 字間と両端揃え https://lists.w3.org/Archives/Public/public-i18n-archive/2021AprJun/0204.html
- ICS MEDIA palt https://ics.media/entry/14087/
- Yu Gothic UI と text-spacing-trim の議論 https://lists.w3.org/Archives/Public/public-css-archive/2025Sep/0977.html
- MDN line-break https://developer.mozilla.org/ja/docs/Web/CSS/line-break
- MDN hanging-punctuation https://developer.mozilla.org/docs/Web/CSS/hanging-punctuation
- Chrome text-wrap: balance https://developer.chrome.com/blog/css-text-wrap-balance?hl=ja
- MDN text-wrap-style https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/text-wrap-style
- caniuse text-wrap: pretty https://caniuse.com/mdn-css_properties_text-wrap_pretty
- WordPress 日本語と balance https://core.trac.wordpress.org/changeset/58979 、 https://lists.wordpress.org/pipermail/wp-trac/2024-July/526767.html
- Chrome CSS 国際化機能 https://developer.chrome.com/blog/css-i18n-features?hl=ja
- caniuse word-break: auto-phrase https://caniuse.com/mdn-css_properties_word-break_auto-phrase
- caniuse text-spacing-trim https://caniuse.com/mdn-css_properties_text-spacing-trim
- MDN text-spacing-trim https://developer.mozilla.org/en-US/docs/Web/CSS/text-spacing-trim
- MDN text-autospace https://developer.mozilla.org/en-US/docs/Web/CSS/text-autospace
- 日本語の CSS タイポグラフィ（個人メモ） https://scrapbox.io/petamoriken/日本語の_CSS_タイポグラフィ
- Mozilla Connect text-autospace https://connect.mozilla.org/t5/ideas/please-support-css-text-autospace/idi-p/94569

**4 章（SEO・速度）**
- Google JavaScript SEO の基本 https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics?hl=ja
- web.dev Rendering on the Web https://web.dev/articles/rendering-on-the-web
- web.dev Web Vitals https://web.dev/articles/vitals
- Netlify Prerender extension GA https://www.netlify.com/changelog/2025-12-16-prerender-extension-ga/
- vite-react-ssg https://github.com/Daydreamer-riri/vite-react-ssg （package.json は jsDelivr で確認）
- React Router Pre-Rendering https://reactrouter.com/how-to/pre-rendering
- React Router SPA mode https://reactrouter.com/how-to/spa
- React Router 8 changelog https://reactrouter.com/8.0.0/changelog.md
- react-helmet-async 3.0.0 README https://cdn.jsdelivr.net/npm/react-helmet-async@3.0.0/README.md
- caniuse AVIF https://caniuse.com/avif
- 画像最適化チェックリスト https://frontendchecklist.io/rules/images/image-optimization
- LCP / CLS の対策（二次情報） https://www.marfeel.com/docs/site-technology/cwv-sitetech/lcp-cls-and-inp-optimization-quick-wins
