/* 業務の球の中の紙が手前へ飛んで盤に収まり、金の線が通って画面になるまで。
   紙は 1 枚の板として、位置・大きさ・3 方向の傾きを 1 つの進み（0〜1）から決める。動かすのは transform と opacity だけで、合成の側（WAAPI）に渡す */
import { bezier } from '../../../three/dxmap/time';
import { first } from './once';

/** 球の今の場所（画面の px） */
export interface Ball { x: number; y: number; r: number }
/** map: 業務の輪から盤を開く / rail: 盤を開いたまま隣の業務へ。秒: 着く・線が走る・終わる */
const TIME = { map: { land: 0.83, line: 0.73, end: 1.23 }, rail: { land: 0.42, line: 0.36, end: 0.6 } };
export type Route = keyof typeof TIME;
/** 2 回目から速くする倍率 */
const AGAIN = 0.7, SEEN = 'dxm-flown';
/** 1 秒を何 ms にするか */
const pace = () => 1000 * (first('sessionStorage', SEEN) ? 1 : AGAIN);
/** 紙が飛ばない版（スマホ・タブレット・低い窓）で、紙を見せておく秒。つまみは、球から飛んできたときと同じ速さで動く */
const LOOK = 0.9;
export function turnTime() { const k = pace(); return { look: LOOK * k, line: (TIME.map.end - TIME.map.line) * k }; }
const EASE = bezier(0.5, 0, 0.12, 1), mix = (a: number, b: number, t: number) => a + (b - a) * t;

interface Pose { x: number; y: number; s: number; rx: number; ry: number; rz: number; /** 浮いている高さ 0〜1 */ z: number }
/** from: 球の中の姿勢（盤の中心から見た px・倍率・度） */
function pose(from: Pose, e: number, lift: number): Pose {
  const u = 1 - e, cx = from.x * 0.58, cy = from.y * 0.7 - lift, up = Math.sin(Math.PI * e);
  return {
    x: u * u * from.x + 2 * u * e * cx, y: u * u * from.y + 2 * u * e * cy, z: up,
    s: Math.exp(Math.log(from.s) * u) * (1 + 0.055 * up ** 2 * e),
    rx: mix(from.rx, 0, e) - 13 * up * e, ry: mix(from.ry, 0, e) + 15 * up * u * Math.sign(-from.x || 1), rz: mix(from.rz, 0, e) - 3.5 * up * u,
  };
}
function matrix({ x, y, s, rx, ry, rz }: Pose, far: number) {
  const m = new DOMMatrix().translateSelf(x, y, 0), eye = new DOMMatrix();
  eye.m34 = -1 / far;
  return m.multiplySelf(eye).rotateAxisAngleSelf(0, 0, 1, rz).rotateAxisAngleSelf(1, 0, 0, rx).rotateAxisAngleSelf(0, 1, 0, ry).scaleSelf(s, s, 1).toString();
}

export interface Flight { end(): void; /** 主ボタンが押せる所まで来た */ readonly ready: boolean }
/** line: 金の線を ms かけて走らせる / done: 着いた（途中でやめたときも） */
export function fly(route: Route, from: Ball, { paper, shade, gloss, plain, line, done }: { paper: HTMLElement; shade: HTMLElement; gloss: HTMLElement; plain: HTMLElement; line(ms: number): void; done(): void }): Flight {
  const box = paper.getBoundingClientRect(), w = box.width, time = TIME[route], k = pace(), steps = 36, lift = w * (route === 'map' ? 0.13 : 0.06), start = performance.now(), all: Animation[] = [];
  const at: Pose = { x: from.x - box.x - w / 2, y: from.y - box.y - box.height / 2, s: Math.max(0.03, (from.r * 1.15) / w), rx: 8, ry: -16, rz: 4, z: 0 };
  const poses = Array.from({ length: steps + 1 }, (_, i) => pose(at, EASE(i / steps), lift));
  const run = (el: HTMLElement, frames: Keyframe[]) => all.push(el.animate(frames, { duration: time.land * k, fill: 'both', easing: 'linear' }));
  run(paper, poses.map((p) => ({ transform: matrix(p, w * 2.1) })));
  // 影は、紙が浮いているほど離れて薄い
  run(shade, poses.map((p) => ({ transform: `translate3d(${(p.x + w * 0.02 * p.z).toFixed(1)}px,${(p.y + w * (0.012 + 0.07 * p.z)).toFixed(1)}px,0) rotate(${p.rz.toFixed(2)}deg) scale(${(p.s * (1 + 0.03 * p.z)).toFixed(4)})`, opacity: (0.62 * p.z).toFixed(3) })));
  run(gloss, [{ transform: 'translate3d(-70%,0,0)', opacity: 0 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0.5, offset: 0.75 }, { transform: 'translate3d(70%,0,0)', opacity: 0 }]);
  // 小さいうちは、字の代わりに帯だけの紙を重ねる（小さい手書きがざらつかない）
  run(plain, poses.map((p) => ({ opacity: Math.max(0, Math.min(1, (0.34 - p.s) / 0.2)).toFixed(3) })));
  let over = false;
  const lineTimer = window.setTimeout(() => line((time.end - time.line) * k), time.line * k), endTimer = window.setTimeout(() => end(), time.end * k + 40);
  function end() {
    if (over) return;
    over = true;
    clearTimeout(lineTimer);
    clearTimeout(endTimer);
    for (const a of all) a.cancel();
    done();
  }
  return { end, get ready() { return performance.now() - start >= time.land * k; } };
}
