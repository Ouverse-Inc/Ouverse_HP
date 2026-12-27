/* QR コード。文字列をバイトで入れ、誤り訂正は M、版は長さに合わせて 1〜20。外の部品は使わない（ISO/IEC 18004） */

/** 版ごとの、1 つの塊の誤り訂正の数と、塊の数（誤り訂正 M。0 は使わない） */
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const LAST = 20;

/* ---- 誤り訂正（リード・ソロモン） ---- */
const EXP: number[] = [], LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 285 : 0); }
const mul = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function generator(n: number) {
  let g = [1];
  for (let i = 0; i < n; i++) { const next = Array<number>(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; }
  return g;
}
function remainder(data: number[], g: number[]) {
  const r = [...data, ...Array<number>(g.length - 1).fill(0)];
  data.forEach((_, i) => { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); });
  return r.slice(data.length);
}

/** 版 v に入るビットの数（位置合わせなどの決まった所を除く） */
function room(v: number) {
  let n = (16 * v + 128) * v + 64;
  if (v >= 2) { const k = Math.floor(v / 7) + 2; n -= (25 * k - 10) * k - 55; if (v >= 7) n -= 36; }
  return n;
}
const capacity = (v: number) => (room(v) >> 3) - ECC[v] * BLOCKS[v];

/** 中身を塊に分け、誤り訂正を付けて、置く順に並べる */
function codewords(bytes: Uint8Array, v: number) {
  const bits: number[] = [], put = (x: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); }, full = capacity(v) * 8;
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach((x) => put(x, 8));
  put(0, Math.min(4, full - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let pad = 236; bits.length < full; pad ^= 253) put(pad, 8);
  const data = Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8).join(''), 2));
  const blocks = BLOCKS[v], total = room(v) >> 3, short = blocks - (total % blocks), size = Math.floor(total / blocks) - ECC[v], g = generator(ECC[v]);
  let at = 0;
  const made = Array.from({ length: blocks }, (_, i) => { const part = data.slice(at, at += size + (i < short ? 0 : 1)); return { part, check: remainder(part, g) }; });
  const out: number[] = [];
  for (let i = 0; i <= size; i++) for (const { part } of made) if (i < part.length) out.push(part[i]);
  for (let i = 0; i < ECC[v]; i++) for (const { check } of made) out.push(check[i]);
  return out;
}

const MASKS: ((x: number, y: number) => number)[] = [
  (x, y) => (x + y) % 2, (_, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

/** 読みにくさ。続きの長い線・目印に似た並び・同じ色の四角・白黒の偏り */
function penalty(m: number[][]) {
  const n = m.length;
  let score = 0, dark = 0;
  for (const lines of [m, m[0].map((_, x) => m.map((r) => r[x]))]) for (const r of lines) {
    let run = 1;
    for (let x = 1; x <= n; x++) { if (r[x] === r[x - 1]) run++; else { if (run >= 5) score += run - 2; run = 1; } }
    const text = r.join('');
    for (const p of ['10111010000', '00001011101']) for (let k = text.indexOf(p); k >= 0; k = text.indexOf(p, k + 1)) score += 40;
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) score += 3; }
  return score + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}

/** 1 が黒。まわりの余白は付けない */
export function qrMatrix(text: string): number[][] {
  const bytes = new TextEncoder().encode(text);
  let v = 1;
  while (capacity(v) * 8 < 4 + (v < 10 ? 8 : 16) + bytes.length * 8) if (++v > LAST) throw new Error('QR に入らない長さ');
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array<number>(n).fill(0)), fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const fix = (x: number, y: number, on: boolean | number) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = on ? 1 : 0; fixed[y][x] = true; } };
  const square = (cx: number, cy: number, r: number, on: (d: number) => boolean) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) fix(cx + x, cy + y, on(Math.max(Math.abs(x), Math.abs(y)))); };

  /* 決まった所: 目盛り・3 つの目印・位置合わせ・形式・版 */
  for (let i = 0; i < n; i++) { fix(6, i, i % 2 === 0); fix(i, 6, i % 2 === 0); }
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) square(x, y, 4, (d) => d !== 2 && d !== 4);
  if (v > 1) {
    const k = Math.floor(v / 7) + 2, step = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2, at = [6, ...Array.from({ length: k - 1 }, (_, i) => n - 7 - (k - 2 - i) * step)];
    at.forEach((y, i) => at.forEach((x, j) => { if (!((i === 0 && (j === 0 || j === k - 1)) || (i === k - 1 && j === 0))) square(x, y, 2, (d) => d !== 1); }));
  }
  const format = (mask: number) => {
    let r = mask;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 1335);
    const f = ((mask << 10) | r) ^ 21522, bit = (i: number) => (f >> i) & 1;
    for (let i = 0; i <= 5; i++) fix(8, i, bit(i));
    fix(8, 7, bit(6)); fix(8, 8, bit(7)); fix(7, 8, bit(8));
    for (let i = 9; i < 15; i++) fix(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) fix(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) fix(8, n - 15 + i, bit(i));
    fix(8, n - 8, 1);
  };
  format(0);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 7973);
    const w = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const a = n - 11 + (i % 3), b = Math.floor(i / 3), on = (w >> i) & 1; fix(a, b, on); fix(b, a, on); }
  }

  /* 中身を、右下から 2 列ずつ上下に折り返しながら置く */
  const code = codewords(bytes, v);
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) for (const x of [right, right - 1]) {
      const y = ((right + 1) & 2) === 0 ? n - 1 - k : k;
      if (!fixed[y][x]) { m[y][x] = i < code.length * 8 ? (code[i >> 3] >> (7 - (i & 7))) & 1 : 0; i++; }
    }
  }
  /* 一番読みやすい模様を重ねる */
  const flip = (mask: number) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[mask](x, y) === 0) m[y][x] ^= 1; };
  let best = 0, low = Infinity;
  MASKS.forEach((_, mask) => { flip(mask); format(mask); const s = penalty(m); if (s < low) { low = s; best = mask; } flip(mask); });
  flip(best);
  format(best);
  return m;
}
