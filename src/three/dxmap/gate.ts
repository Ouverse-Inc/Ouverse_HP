/* 読み込みの盤（pages/dxmap/dial.ts）と 3D が、同じ場所に重なるように、ここの値を両方が読む。
   three.js を読まない（ページの JS と HTML に入る） */

type Point = readonly [x: number, y: number, z: number];
/** カメラの画角と置き場所と、見る所 */
export interface Eye { fov: number; at: Point; look: Point }
/** 入口のカメラ。orrery: 惑星儀の版 / palm: 手のひらの版 */
export const EYES = {
  orrery: { fov: 24, at: [-0.6, 11.35, 19.153], look: [0, 0.35, 0.1] },
  palm: { fov: 34, at: [0, 7.6, 18.6], look: [0, 1.75, 2.4] },
} as const satisfies Record<string, Eye>;

/** 手のひらの版の、手前の球。r: 半径 / stem: 足の長さ / turn: 輪の向き（度） / far: 中心からの距離 */
export const HERO = { r: 1.25, stem: 0.32, turn: 11, far: 6.05 } as const;
const facing = ((90 + HERO.turn) * Math.PI) / 180;
export const HERO_AT = { x: Math.cos(facing) * HERO.far, z: Math.sin(facing) * HERO.far } as const;

export type Which = keyof typeof EYES;
/** 手のひらの版の輪。inner: 内の 2 本 / ring: 業種の載る輪 / r: 輪の上の球の半径 / gap: 手前の両脇に空ける角度 / near: 大きくなる幅（球の数） */
export const LOOP = { inner: [2.6, 4.05], ring: 5.5, r: 0.56, gap: 10.5, near: 0.62, n: 24 } as const;
/** 手のひらの版の、輪の上の位置。d: 手前から何番目か（小数） */
export function placeOf(d: number) {
  const a = ((90 + HERO.turn - (((360 - 2 * LOOP.gap) / LOOP.n) * d + LOOP.gap * Math.tanh(d * 1.35))) * Math.PI) / 180, front = Math.exp(-((d / LOOP.near) ** 2)), far = LOOP.ring + (HERO.far - LOOP.ring) * front;
  return { a, x: Math.cos(a) * far, z: Math.sin(a) * far, r: LOOP.r + (HERO.r - LOOP.r) * front, front };
}

/** 盤の上の点を、拡大 1 の画面へ写す（view.ts の seen と同じ式） */
export function eyeOf({ fov, at, look }: Eye) {
  const f = look.map((v, i) => v - at[i]), n = Math.hypot(...f), [a, b, c] = f.map((v) => v / n), flat = Math.hypot(a, c), side = [-c / flat, 0, a / flat], up = [side[2] * -b, side[2] * a - side[0] * c, side[0] * b], zoom = 1 / Math.tan((fov * Math.PI) / 360);
  return (x: number, y: number, z: number) => { const p = [x - at[0], y - at[1], z - at[2]], dot = (v: readonly number[]) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2], depth = dot([a, b, c]); return { x: (dot(side) * zoom) / depth, y: (-dot(up) * zoom) / depth, depth, zoom }; };
}
/** 惑星儀の版の入口の拡大（1 が何 px か）。view.ts の fitSky が探す値と同じになる式。ring.css の --k と同じ。shell.tsx が文字にして HTML に書き込む（外の値を使わない） */
export function zoomOf(w: number, h: number) { const u = Math.min(w / 1440, h / 810); return Math.min(415.2 * u - 29.7, 376.5 * u + 0.556 * (h - 810 * u)); }
/** 入口で、細かい模型を使う球の直径（px） */
export const CLOSE = 140;
