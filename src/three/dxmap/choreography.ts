/* 演出の値（時間・間・ばね・波の強さ・構図）。動きの印象を変えるときは、このファイルだけを直す。単位は秒 */

import { smoothE } from '../motion';

/** 業種に入る 2 回目からは、この倍率で速くする */
export const REPEAT = 0.72;

/** カメラの移動にかける時間 */
export const FLY = { enter: 1.35, home: 1.05, open: 0.95, close: 0.85 };

/** カメラの進み（0〜1 → 0〜1） */
export const easeFly = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
/** 画面を開くときの横ずらし。先に惑星と業務が左へ寄ってから、画面が広がる */
export const easeShift = (x: number) => (x >= 1 ? 1 : 1 - (1 - x) ** 3);

/** 画面（パネル）の開き具合。カメラと同じ進みから計算する。別々に動かすと、惑星が画面の下に隠れて左が空になる */
export const panelOpening = (x: number) => smoothE(0.18, 1, x);
export const panelClosing = (x: number) => smoothE(0, 0.7, x);

export const WAVE = {
  arrive: 1, enterLit: 1.3, enterDim: 0.7, home: 0.9, job: 0.8, jobDim: 0.6, touch: 0.6,
};

/** 業種に入る: 波が届いた順に、ほかの惑星が退き、業務が開く */
export const ENTER = {
  planetLeave: (distance: number, speed: number) => (distance / speed) * 0.7,
  jobAppear: (distance: number, speed: number) => 0.26 + (distance / speed) * 1.1,
};
/** 全業種に戻る: 業務がたたまれるのと同時に、惑星が戻り始める */
export const HOME = {
  planetReturn: (distance: number) => distance * 0.02,
  jobFold: (distance: number) => Math.max(0, 4.6 - distance) * 0.03,
};

/** ばね [硬さ, 止まりやすさ] */
export const SPRINGS = {
  push: [40, 12], knock: [160, 13], glow: [120, 18], job: [70, 10], arc: [46, 12],
} as const satisfies Record<string, readonly [number, number]>;

/** 惑星がひとりでに流れる速さ、流れ始めるまでの間 */
export const DRIFT = { speed: 0.022, after: 1.5 };

/** 惑星の大きさ。grow: 触れたとき、enter: 業種に入ったとき */
export const PLANET = {
  open: { radius: 0.5, grow: 0.22 }, lit: { radius: 0.42, grow: 0.22 }, dim: { radius: 0.24, grow: 0.5 }, enter: 1.5,
  /** ほかの惑星が退く距離 */
  retreat: 3.4,
};

/** 業務の星 */
export const JOB_ORBIT = {
  stretch: 1.5,
  step: { radius: 2.4, size: 0.22 }, common: { radius: 3.5, size: 0.17 }, cost: { radius: 1.5, size: 0.15 }, dimSize: 0.1,
};

/** カメラ（位置、見る所）。横幅が足りない画面では、fit の比で遠ざける */
export const CAMERA = {
  fov: 38,
  sky: { position: [0, 9.6, 13.6], target: [0, -0.2, 0.55], fit: 2.02 },
  industry: { position: [0, 7.4, 7.3], target: [0, 0.35, 0.3], fit: 1.86 },
  /** 画面を開いたとき、惑星を左へずらす量（画面の幅に対する割合） */
  panelShift: 0.44,
} as const;
