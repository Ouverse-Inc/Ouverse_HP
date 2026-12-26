/* 置き場所の表。盤の上の角度は、手前（+z）が 90 度。配置を変えるときは、このファイルだけを直す */

/** 軌道は横に長い円。x だけこの倍率で広げる */
export const STRETCH = 1.3;
export const ORBITS = [2.6, 4.05, 5.5, 6.95] as const;

/** 名前を出す所。below: 台座の下 / side: 球の右 / none: 左の一覧だけに出す */
export type LabelAt = 'below' | 'side' | 'none';
export interface Place { /** ラジアン */ angle: number; radius: number; label: LabelAt }

const big = (angle: number, label: LabelAt, radius = 0.76): Place => ({ angle, radius, label });
const small = (angle: number): Place => ({ angle, radius: 0.34, label: 'none' });

/** 24 業種。data.ts の INDUSTRIES と同じ順（6 つで 1 つの軌道） */
export const PLACES: readonly Place[] = [
  small(0.42), small(1.55), big(2.12, 'below', 1.12), big(5.78, 'side', 0.74), small(4.5), small(5.16),
  big(0.1, 'below'), big(3.02, 'side'), big(4.44, 'side'), big(1.3, 'below'), small(5.55), big(5.02, 'side'),
  small(1.68), big(2.2, 'below', 0.78), small(3.3), small(3.62), small(4.72), small(0.75),
  small(1.2), small(1.78), small(3.72), small(5.62), small(5.3), big(4.04, 'side', 0.68),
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
