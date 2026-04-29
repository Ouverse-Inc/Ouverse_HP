import sharp from 'sharp';
import { readdir, stat } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';

const ASSETS_DIR = new URL('../src/assets/', import.meta.url).pathname;

const files = await readdir(ASSETS_DIR);
const pngs = files.filter((f) => extname(f).toLowerCase() === '.png');

let totalBefore = 0;
let totalAfter = 0;

for (const f of pngs) {
  const src = join(ASSETS_DIR, f);
  const dst = join(ASSETS_DIR, basename(f, '.png') + '.webp');
  const before = (await stat(src)).size;

  // ロゴなどの小さい画像も含めて品質82で変換（透過保持）
  await sharp(src).webp({ quality: 82, effort: 6 }).toFile(dst);

  const after = (await stat(dst)).size;
  totalBefore += before;
  totalAfter += after;
  const pct = ((1 - after / before) * 100).toFixed(1);
  console.log(`${f}: ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB (-${pct}%)`);
}

console.log('\n--- Total ---');
console.log(`Before: ${(totalBefore / 1024 / 1024).toFixed(2)}MB`);
console.log(`After:  ${(totalAfter / 1024 / 1024).toFixed(2)}MB`);
console.log(`Saved:  ${((1 - totalAfter / totalBefore) * 100).toFixed(1)}%`);
