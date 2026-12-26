/* 演出の値（時間・間・ばね・波の強さ・構図）。動きの印象を変えるときは、このファイルだけを直す。単位は秒 */

import { smoothE } from '../motion';

/** 業種に入る 2 回目からは、この倍率で速くする */
export const REPEAT = 0.7;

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
  arrive: 0.8, enter: 1.1, home: 0.8, job: 0.7, dark: 0.5, touch: 0.5,
  /** 何もしていないとき、この間隔（秒）で弱い波を出す */
  idle: 0.15, idleEvery: 14,
};
/** 波で持ち上がる高さ（波の高さに対する倍率） */
export const BOB = { planet: 0.22, job: 0.16, line: 0.3 };

/** 業種に入る: 波が届いた順に、ほかの惑星が退き、業務が開く */
export const ENTER = {
  planetLeave: (distance: number, speed: number) => (distance / speed) * 0.7,
  jobAppear: (distance: number, speed: number) => 0.2 + (distance / speed) * 0.9,
};
/** 全業種に戻る: 業務がたたまれるのと同時に、惑星が戻り始める */
export const HOME = {
  heart: 0.06,
  planetReturn: (distance: number) => 0.06 + distance * 0.02,
  jobFold: (distance: number) => Math.max(0, 4.6 - distance) * 0.03,
};

/** ばね [硬さ, 止まりやすさ] */
export const SPRINGS = {
  push: [40, 12], away: [60, 15], knock: [260, 16], glow: [700, 50], job: [110, 14], arc: [46, 12], drag: [30, 9],
} as const satisfies Record<string, readonly [number, number]>;

/** 押している間のへこみと、離したときの勢い（1 を少し超えて戻る） */
export const PRESS = { down: 0.94, kick: 2.4 };
/** 触れたときの大きさ */
export const GROW = 0.12;

/** 惑星がひとりでに行き来する幅（ラジアン）と、1 往復の時間。名前と球が重ならない幅にする */
export const DRIFT = { swing: 0.07, period: 26, ease: 0.6 };
/** 模型の向き（正面を手前の右に向ける）と、ゆっくりした首振り */
export const TURN = { rest: 0.25, swing: 0.3, period: 38, crane: 0.45, cranePeriod: 21 };

/** 業種に入ったときの惑星の半径と、ほかの惑星が退く距離 */
export const PLANET = { open: 1.32, retreat: 3.4 };

/** カメラ（位置、見る所）。16:9 で決めた構図。横が足りない画面では遠ざける。shift: 画面の中での寄せ（幅・高さに対する割合） */
export const CAMERA = {
  fov: 24, aspect: 16 / 9,
  sky: { position: [-0.6, 9.9, 19.6], target: [0, 0.35, 0.1], shift: [-0.108, -0.012] },
  industry: { position: [-0.3, 8.6, 16.6], target: [0, 0.62, -0.35], shift: [0, 0] },
  /** 画面を開いたとき、惑星を左へずらす量（画面の幅に対する割合） */
  panelShift: 0.44,
} as const;
