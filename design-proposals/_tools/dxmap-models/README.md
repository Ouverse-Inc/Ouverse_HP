# DX マップのモデル

`/dx-map` のガラスの球に入れる 24 業種と、業務の小さな 16 個の 3D モデルを、Blender の台本から作る。外の素材・画像・フォントは使わない。

| ファイル | 役目 |
|---|---|
| `kit.py` | 共通の道具（箱・角材・円柱・押し出し・トラス・回転体・球・顔の無い人形 `person()`）、材質の名前、大きさの枠の検査 |
| `industries/<id>.py` | 1 業種 1 本の台本。見本は `construction.py` |
| `jobs/job-<名前>.py` | 業務の球に入れる小さな模型。40px に縮めても見分けがつく形にする。軽い版だけを使う |
| `build.mjs` | Blender での書き出しと、下の `bake.mjs`。`node build.mjs <id …>`。`--install` を付けると `src/assets/dxmap/` へ写す |
| `bake.mjs` | `out/` の `*.raw.glb` を、1 体 3 枚にまとめて圧縮した `<id>.<kind>.glbz` にする。Blender を流さずに作り直すなら `node bake.mjs [--install] <id …>` |
| `view.html`・`view.ts` | サイトと同じ材質・同じガラスの惑星に入れて描く |
| `shots.mjs` | 画面の写しを撮る。`node shots.mjs <vite dev の URL> <出力フォルダ> <id …>` |

## サイトが読む形（`*.glbz`）

材質ごとに 10 個前後に分かれたメッシュを、1 体あたり最大 3 枚にまとめ、読み込み後の計算もビルドのときに済ませた形。`bake.mjs` が作る。

- 中身は GLB を gzip -9 した物。拡張子を `.gz` にしないのは、サーバーが勝手に `Content-Encoding` を付けるのを避けるため。**読む側が自分で gunzip してから `GLTFLoader.parse` に渡す**（`DecompressionStream('gzip')`）
- 節は `body`、動くクレーンのある模型だけ、その下に `crane`（`translation` が軸の位置。頂点は軸からの相対。回すのは `crane.rotation.y`）。gltfpack が量子化の変換を付けた無名の節が、`body`・`crane` の下に 1 枚ずつ入る。`body` 自身には変換が付かない
- 各節の下に、材質の名前が `solid`（不透明）・`veil`（半透明）・`clear`（ガラスと網）のメッシュが最大 1 枚ずつ。空なら無い
- 頂点の属性は `POSITION`・`NORMAL`・`COLOR_0` だけ。`COLOR_0.r × 255` を丸めるとパレット（`src/three/dxmap/palette.ts`）の番号。`g`・`b` は 0、`a` は 1。1 枚の三角形の 3 頂点は必ず同じ番号
- `body` の `extras.fit` に `{ scale, sink }`（`GLTFLoader` では `body.userData.fit`）。球の内側いっぱいに入る倍率と、床を沈める深さ。圧縮した後の頂点で解く
- `EXT_meshopt_compression` のまま。`GLTFLoader` に `MeshoptDecoder` を渡す
- **パレットの並びを変えたら、模型を焼き直す**（`node bake.mjs --install`）。色・粗さ・金属・透け具合だけの変更なら、焼き直しは要らない

## 決まり

- 座標: 地面の円盤は半径 1.12、上が z、手前が −y。最初に `base()`、最後に `finish()` を呼ぶ。1 が実物の約 10〜15m（題材に合わせてよい）
- 大きさの枠: `finish()` の `fit` が 0.97 以下。球の中なので、高いもの（z 1.6〜2.1）は中央に寄せる。主役の高さは 1.1 以上にして、球の中を小さく見せない
- 細かさ: 細かい版で 4〜5 万三角形（`tris=`）。大きさは細かい版 260KB・業種の軽い版 70KB・業務の軽い版 32KB 以内で、入口で読む 24 体の合計が 1.4MB 以内
- 主役を 1 つ、中央に大きく置く。70px に縮めても、輪郭だけでその業種だと分かるものを選ぶ。周りは、仕事の途中だと分かる細かい部品で埋める
- 材質は `kit.py` の `MATERIALS` の名前だけ。名前と並びは `src/three/dxmap/palette.ts` と揃える（並びの番号を頂点に焼き込む）。ガラスの球の中で少し透けるので、大きな面は `concrete`・`white`・`glass`、目を引く主役は `yellow`（夜の金）、差し色は `blue`。`red`・`green`・`orange` は小さく使う。1 体が 1 色に見えないように、主役と背景の明るさを離す
- 大きさの基準は `person()`（身長 1.7m）。扉・車・棚を人形と見比べて決める
- 軽い版は三角形を半分に減らす。平らな大きい面は減らすと角が崩れて黒く見えるので、軽い版の写しも必ず見る（防ぎ方は `jobs/` の `spare()`）
- 箱を積んだだけに見えるものは作り直す。車体は `prof` の輪郭で、丸いものは `lathe`・`ball` で作る。面には目地・枠・取っ手・配管を付ける
- 文字・社名・ロゴ・実在の商品に見える形・宗教や救護の標章は入れない
