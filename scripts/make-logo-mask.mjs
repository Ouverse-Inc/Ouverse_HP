// ロゴの mask 画像（src/assets/logo-mask.webp）を作る。
// 元の画像（scripts/assets/logo-mask-master.webp、3232×1312 の白い透過ロゴ）を、表示に足りる幅（640px）に縮める。
// ロゴの表示は高さ 28〜38px（Logo.css、SiteFooter.css、IdentityPage.css）。画像の表示幅は最大でも約 102px なので、
// 640px あれば dpr 3（約 306px）の端末でも足りる。mask は透明度だけを使うので、色は白で埋めて小さくする。
// 縦横比を変えないので、Logo.css の mask-size・mask-position（%）はそのまま使える。
// 使い方: node scripts/make-logo-mask.mjs
import sharp from 'sharp';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('./assets/logo-mask-master.webp', import.meta.url));
const DST = fileURLToPath(new URL('../src/assets/logo-mask.webp', import.meta.url));
const WIDTH = 640;

const alpha = await sharp(SRC).resize({ width: WIDTH }).extractChannel(3).toBuffer();
const { width, height } = await sharp(alpha).metadata();
await sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
  .joinChannel(alpha)
  .webp({ quality: 90, alphaQuality: 100, effort: 6 })
  .toFile(DST);

const before = (await stat(SRC)).size, after = (await stat(DST)).size;
console.log(`${width}×${height}  ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(1)}KB`);
