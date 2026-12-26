/* 置き場所の表。盤の上の角度は、手前（+z）が 90 度。配置を変えるときは、このファイルだけを直す。
   入口の角度は design-proposals/_tools/dxmap-place.mjs で探した（球・名前・番号が、行き来の両端でも重ならない組） */

/** 軌道は横に長い円。x だけこの倍率で広げる */
export const STRETCH = 1.2;
export const ORBITS = [2.6, 4.05, 5.5, 6.95] as const;

/** 名前を出す所。below: 台座の下 / side: 球の右 / number: 台座の下に番号だけ（名前は触れたときに出す） */
export type LabelAt = 'below' | 'side' | 'number';
export interface Place { /** ラジアン */ angle: number; radius: number; label: LabelAt; /** 模型の向き */ yaw: number }

/** どこに置いても、模型の正面が見る人を向く角度 */
const facing = (angle: number) => 0.25 - Math.cos(angle) * 0.35;
/** turn: 模型ごとの、いちばん形の分かる向き（正面からの差） */
const big = (angle: number, radius: number, turn: number, label: LabelAt = 'below'): Place => ({ angle, radius, label, yaw: facing(angle) + turn });
const small = (angle: number): Place => ({ angle, radius: 0.336, label: 'number', yaw: facing(angle) });

/** 24 業種。data.ts の INDUSTRIES と同じ順（6 つで 1 つの軌道） */
export const PLACES: readonly Place[] = [
  small(1.697), small(0.588), big(2.199, 1.14, 0), big(6.203, 0.8, 0.4, 'side'), small(5.455), small(5.122),
  big(5.15, 0.82, 0, 'side'), big(3.723, 0.82, 0), big(0.546, 0.8, -0.3), big(1.37, 0.86, 0.1), small(3.209), big(4.331, 0.8, -0.4, 'side'),
  small(1.016), big(2.104, 0.88, -0.2), small(1.238), small(0.743), small(1.621), small(1.871),
  small(5.49), small(5.695), small(1.046), small(3.961), small(4.294), big(4.736, 0.8, -0.7, 'side'),
];

const JOB_STRETCH = 1.4;
export interface JobPlace { x: number; z: number; radius: number }
const on = (degrees: number, distance: number, radius: number): JobPlace => {
  const a = (degrees / 180) * Math.PI;
  return { x: Math.cos(a) * distance * JOB_STRETCH, z: Math.sin(a) * distance, radius };
};
/** 芯の業務と会計が乗る輪の半径 */
export const CORE_RING = 1.95;

/** 業務。流れの 5 つは手前の弧に左から順に、芯の業務と会計は惑星の足元の輪に、共通の業務は奥の弧に置く */
export const jobPlace = {
  step: (n: number) => on(160 - n * 35, 3.15, 0.42),
  cost: () => on(126, CORE_RING, 0.36),
  core: () => on(54, CORE_RING, 0.3),
  common: (n: number) => on(196 + n * 16.4, 4.3, 0.3),
};
/** 画面の無い業務の、暗い球の半径 */
export const DARK_RADIUS = 0.15;
