import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const LOGO = fileURLToPath(new URL('../public/ouverse-logo-9のコピー.png', import.meta.url));
const OUT = fileURLToPath(new URL('../public/ogp.png', import.meta.url));

// 1200x630 白背景にロゴを中央配置（Twitter/FB大カード対応サイズ）
const W = 1200;
const H = 630;
const LOGO_SIZE = 520;

const bg = await sharp({
  create: { width: W, height: H, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
})
  .png()
  .toBuffer();

const logo = await sharp(LOGO)
  .resize(LOGO_SIZE, LOGO_SIZE, { fit: 'inside' })
  .toBuffer();

await sharp(bg)
  .composite([{ input: logo, gravity: 'center' }])
  .png({ compressionLevel: 9 })
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
console.log(`Generated: ${OUT}`);
console.log(`Size: ${meta.width}x${meta.height}, ${(meta.size / 1024).toFixed(1)}KB`);
