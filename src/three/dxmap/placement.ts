/* 置き場所の表。盤の上の角度は、手前（+z）が 90 度。配置を変えるときは、このファイルだけを直す。
   入口の角度は design-proposals/_tools/dxmap-place.mjs で探した（球・名前・番号が、行き来の両端でも重ならない組） */

/** 軌道は横に長い円。x だけこの倍率で広げる */
export const STRETCH = 1.2;
export const ORBITS = [2.6, 4.05, 5.5, 6.95] as const;

/** 名前を出す所。below: 台座の下 / side: 球の右 / number: 台座の下に番号だけ（名前は触れたときに出す） */
export type LabelAt = 'below' | 'side' | 'number';
export interface Place { /** ラジアン */ angle: number; radius: number; label: LabelAt; /** 模型の向き。入口と、業種に入って中央に来たとき */ yaw: number; front: number }

/** どこに置いても、模型の正面が見る人を向く角度 */
const facing = (angle: number) => 0.25 - Math.cos(angle) * 0.35;
/** turn: 模型ごとの、いちばん形の分かる向き（正面からの差） */
const big = (angle: number, radius: number, turn: number, label: LabelAt = 'below'): Place => ({ angle, radius, label, yaw: facing(angle) + turn, front: facing(Math.PI / 2) + turn });
const small = (angle: number): Place => ({ angle, radius: 0.336, label: 'number', yaw: facing(angle), front: facing(Math.PI / 2) });

/** 24 業種。data.ts の INDUSTRIES と同じ順（6 つで 1 つの軌道） */
export const PLACES: readonly Place[] = [
  small(1.697), small(0.588), big(2.199, 1.14, 0), big(6.203, 0.8, 0.4, 'side'), small(5.455), small(5.122),
  big(5.15, 0.82, 0, 'side'), big(3.723, 0.82, 0), big(0.546, 0.8, -0.3), big(1.37, 0.86, 0.1), small(3.209), big(4.331, 0.8, -0.4, 'side'),
  small(1.016), big(2.104, 0.88, -0.2), small(1.238), small(0.743), small(1.621), small(1.871),
  small(5.49), small(5.695), small(1.046), small(3.961), small(4.294), big(4.736, 0.8, -0.7, 'side'),
];

/** 業種に入ると、軌道をこの倍率まで横に広げて、業務を載せる */
export const JOB_STRETCH = 1.3;
/** 業務の名前を出す所（球の左・右・上、台座の下） */
export type JobLabelAt = 'left' | 'right' | 'above' | 'below';
export interface JobPlace { x: number; z: number; /** 度 */ angle: number; distance: number; radius: number; label: JobLabelAt }
const on = (angle: number, distance: number, radius: number, label: JobLabelAt): JobPlace => {
  const a = (angle / 180) * Math.PI;
  return { x: Math.cos(a) * distance * JOB_STRETCH, z: Math.sin(a) * distance, angle, distance, radius, label };
};
const STEP_ANGLES = [158, 124, 93, 62, 31], COMMON_ANGLES = [207, 221.5, 237.5, 250, 290, 302.5, 318.5, 333];
/** 業務。流れの 5 つは手前のレールに左から順に、芯の業務と会計は中央の台から出る腕の先に、
    請求・入金と支払は会計から出る腕の先に、ほかの業種共通の業務は奥の弧に置く。
    角度は、24 業種の一番長い名前でも、名前・球・機構が重ならない組を計算で探した */
export const jobPlace = {
  step: (n: number): JobPlace => on(STEP_ANGLES[n], ORBITS[1], 0.6, n === 0 ? 'left' : n === 4 ? 'right' : 'below'),
  cost: (): JobPlace => on(194, ORBITS[0], 0.6, 'left'),
  core: (): JobPlace => on(-8, ORBITS[0], 0.46, 'below'),
  common: (n: number): JobPlace => (n === 0 ? on(-33.5, 4.7, 0.52, 'right') : n === 1 ? on(0, 4.7, 0.52, 'right') : on(COMMON_ANGLES[n - 2], ORBITS[3], 0.44, 'above')),
};
/** 流れのレールと、奥の弧の帯の範囲（度） */
export const RAIL = [STEP_ANGLES[4] - 4, STEP_ANGLES[0] + 4] as const;
export const BANDS = [[COMMON_ANGLES[0] - 4, COMMON_ANGLES[3] + 4], [COMMON_ANGLES[4] - 4, COMMON_ANGLES[7] + 4]] as const;
/** 画面の無い業務の、暗い球の半径 */
export const DARK_RADIUS = 0.15;
