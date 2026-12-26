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

/** 業種を続けて替えるとき、前の業務がたたまれるのを待つ時間 */
export const SWITCH = 0.32;

/** ばね [硬さ, 止まりやすさ] */
export const SPRINGS = {
  push: [40, 12], home: [46, 13], away: [60, 15], knock: [420, 22], glow: [900, 56], job: [110, 14], aside: [90, 19], drag: [30, 9],
} as const satisfies Record<string, readonly [number, number]>;

/** 押している間のへこみ（大きさと、下がる高さ）と、離したときの勢い（1 を少し超えて戻る） */
export const PRESS = { down: 0.925, dip: 0.07, kick: 2.4 };
/** 触れたときに大きくなる割合。小さい球は、中の模型が見えるように大きめにする */
export const GROW = { big: 0.055, small: 0.16, job: 0.12 };
/** ほかの球に触れている間の、名前の薄さ */
export const SINK = 0.24;

/** 惑星がひとりでに行き来する幅（ラジアン）と、1 往復の時間。名前と球が重ならない幅にする（dxmap-place.mjs の SWAY と同じ値） */
export const DRIFT = { swing: 0.045, period: 26, ease: 0.6 };
/** 模型のゆっくりした首振り（業務の球は rest の向きを中心に） */
export const TURN = { rest: 0.25, swing: 0.2, period: 38, crane: 0.45, cranePeriod: 21 };

/** 業種に入ったときに中央へ来る惑星の半径と、ほかの惑星が退く距離 */
export const PLANET = { open: 1.6, retreat: 3.4 };
/** 画面を開いたときの、惑星の中心と半径（1440×810 の px。y は画面の高さの真ん中から）。左の業務の並び（JobRail.tsx）の弧は、この球に沿う */
export const PLANET_ASIDE = { x: 80, y: -33, radius: 148 };

/** カメラ（位置、見る所）。どの場面でも同じ画角で撮り、画面への合わせ方（拡大と移動）は engine.ts の goal で決める */
export const CAMERA = {
  fov: 24,
  /** 30 度見下ろす。盤の奥まで見える */
  sky: { position: [-0.6, 11.35, 19.153], target: [0, 0.35, 0.1] },
  /** 盤を少し下げて、奥の弧と題字のための場所を空ける（down: 1440×810 の px） */
  industry: { position: [0, 10.9, 19.3], target: [0, 0.35, 0.1], down: 40.5 },
} as const;
/** 入口の球と名前を並べる範囲。左は一覧の右から、ほかは画面の端から（1440×810 で決めた px） */
export const SKY_AREA = { left: 36, right: 28, top: 98, bottom: 34 };
/** 名前と相手の間（px）。below: 台座の下、side: 球の右、number: 小さい球の台座と番号 */
export const LABEL_GAP = { below: 11, side: 12, number: 7 };
/** 業務の名前と、球（下に置くものは台座）の間 */
export const JOB_GAP = { left: 14, right: 14, above: 7, below: 17 };
