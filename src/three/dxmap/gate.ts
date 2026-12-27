/* 読み込みの間に見せる輪（24 目）。HTML の輪（pages/dxmap/Ring.tsx）と 3D の輪（gateRing.ts）が、同じ場所に重なるように、ここの値を両方が読む。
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

export const TICKS = 24;
/** 輪の中心と、目の内と外の半径・太さ（盤の長さ）。惑星儀の版は金の球の台のまわり、手のひらの版は手前の球の足元の輪と同じ */
export const RINGS = {
  orrery: { x: 0, z: 0, in: 0.8, out: 0.98, wide: 0.026 },
  palm: { ...HERO_AT, in: 0.93 * HERO.r, out: 1.09 * HERO.r, wide: 0.03 },
} as const;
export type Which = keyof typeof RINGS;

/** 盤の上の点を、拡大 1 の画面へ写す（view.ts の seen と同じ式） */
export function eyeOf({ fov, at, look }: Eye) {
  const f = look.map((v, i) => v - at[i]), n = Math.hypot(...f), [a, b, c] = f.map((v) => v / n), flat = Math.hypot(a, c), side = [-c / flat, 0, a / flat], up = [side[2] * -b, side[2] * a - side[0] * c, side[0] * b], zoom = 1 / Math.tan((fov * Math.PI) / 360);
  return (x: number, y: number, z: number) => { const p = [x - at[0], y - at[1], z - at[2]], dot = (v: readonly number[]) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2], depth = dot([a, b, c]); return { x: (dot(side) * zoom) / depth, y: (-dot(up) * zoom) / depth, depth, zoom }; };
}
/** 惑星儀の版の入口の拡大（1 が何 px か）。view.ts の fitSky が探す値と同じになる式。ring.css の --k と同じ。shell.tsx が文字にして HTML に書き込む（外の値を使わない） */
export function zoomOf(w: number, h: number) { const u = Math.min(w / 1440, h / 810); return Math.min(415.2 * u - 29.7, 376.5 * u + 0.556 * (h - 810 * u)); }
/** 入口で、細かい模型を使う球の直径（px） */
export const CLOSE = 140;
/** 24 目の四つ角 [x, y] × 4。奥の真ん中から左回り。orrery は拡大 1 で画面の正面から、palm は球の半径を 1 として、横は球の中心・縦は足元から測る（sky.ts の frameTo と同じ） */
export function ticksOf(which: Which) {
  const see = eyeOf(EYES[which]), { x, z, in: from, out, wide } = RINGS[which], foot = see(x, 0, z), ball = see(x, HERO.stem + HERO.r, z), palm = which === 'palm', k = palm ? ball.depth / (HERO.r * ball.zoom) : 1;
  return Array.from({ length: TICKS }, (_, i) => {
    const a = -Math.PI / 2 - (i / TICKS) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = wide / 2;
    return [[from, -h], [out, -h], [out, h], [from, h]].map(([r, w]) => { const p = see(x + c * r - s * w, 0.014, z + s * r + c * w); return palm ? [(p.x - ball.x) * k, (p.y - foot.y) * k] as const : [p.x, p.y] as const; });
  });
}
