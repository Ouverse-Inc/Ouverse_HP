/* 3D の動きの計算（three.js に依存しない） */

import type { StageInput } from './types';

export const PI = Math.PI;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const smoothE = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeOutBack = (t: number, s = 1.7) => { t = clamp(t, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
/** 追従: 1 - exp(-λ dt)。フレームの間隔が変わっても同じ速さで近づく */
export const damp = (cur: number, target: number, lambda: number, dt: number) => lerp(cur, target, 1 - Math.exp(-lambda * dt));

export interface DropState { y: number; sy: number; sxz: number; visible: boolean; landed: boolean }

/** 落ちて、弾んで、止まる。t: 開始からの秒。y は静止位置からの高さ、sy / sxz は着地のつぶれ */
export function dropMotion(t: number, H: number, dur = 0.5): DropState {
  if (t < 0) return { y: H, sy: 1, sxz: 1, visible: false, landed: false };
  if (t < dur) { const p = t / dur; return { y: H * (1 - p * p), sy: 1, sxz: 1, visible: true, landed: false }; }
  const tau = t - dur;
  let y = 0;
  if (tau < 0.22) { const q = tau / 0.22; y = 0.12 * 4 * q * (1 - q); }
  else if (tau < 0.34) { const q = (tau - 0.22) / 0.12; y = 0.035 * 4 * q * (1 - q); }
  const sq = 0.12 * Math.exp(-tau * 10) * Math.cos(tau * 22);
  return { y, sy: 1 - sq, sxz: 1 + sq * 0.5, visible: true, landed: true };
}

export interface Activity {
  /** 0〜1 の勢い */
  act: number;
  /** 勢いを掛けて進む時間（act が 0 なら止まったまま） */
  lt: number;
  /** この秒数を過ぎたら、ループする動きを止め始める */
  hold: number;
  /** このフレームでカーソルが入った */
  entered: boolean;
  step(t: number, dt: number, input: StageInput): number;
}

/**
 * 登場のあとに続く動き（回る・浮かぶ・流れる）は、hold 秒を過ぎたらゆっくり止める（約 1 秒でほぼ止まり、約 1.8 秒で 0 になる）。
 * カーソルが乗っている間だけ再開する（本文の横で動き続けないように）。
 * 止めるボタンは無いので、目に見える動きが画面に出てから 5 秒以内に終わるように hold を決める（WCAG 2.2.2。hold は 3 秒前後にする）。
 */
export function activity(hold: number): Activity {
  let was = false;
  const a: Activity = {
    act: 1, lt: 0, hold, entered: false,
    step(t, dt, input) {
      const hover = input.inside && !input.calm;
      a.entered = hover && !was; was = hover;
      const want = t < a.hold || hover ? 1 : 0;
      a.act = damp(a.act, want, want ? 4 : 2.2, dt);
      // 0.02 を下回ったら 0 にする（ここから先の動きは目に見えないので、早く止めて描き直しを減らす）
      if (!want && a.act < 0.02) a.act = 0;
      a.lt += dt * a.act;
      return a.act;
    },
  };
  return a;
}

/** 影を n フレームに 1 回だけ描き直すための数え役 */
export function everyNth() {
  let f = 0;
  return (n: number) => { f++; return n <= 1 || f % n === 0; };
}
