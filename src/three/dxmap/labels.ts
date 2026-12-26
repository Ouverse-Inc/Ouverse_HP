/* 名前（DOM のボタン）を、球の位置に合わせて置く。重なるときは、先に置いた方を残す */

import type * as THREE from 'three';

interface State { w: number; h: number; mode: string; opacity: number }
export type Box = readonly [left: number, top: number, right: number, bottom: number];
export interface Spot {
  /** 名前を付ける相手の、画面での位置と半径 */
  x: number; y: number; radius: number;
  /** 相手のどちら側に出すか。下と上は中央そろえ */
  at: 'below' | 'above' | 'left' | 'right';
  gap: number;
}
/** 左右に置くとき、球の中心より上に出す割合（番号の行の分だけ上げると、名前が球の中心にそろって見える） */
export const ABOVE = 0.62;

export function createLabels(stage: HTMLElement, wallLeft: () => number, calm: boolean) {
  const states = new Map<HTMLElement, State>();
  let taken: Box[] = [];
  const measure = (el: HTMLElement): State => {
    let l = states.get(el);
    if (!l) states.set(el, l = { w: 0, h: 0, mode: '', opacity: 0 });
    const mode = stage.dataset.view ?? '';
    if (!l.w || l.mode !== mode) { l.w = el.offsetWidth; l.h = el.offsetHeight; l.mode = mode; }
    return l;
  };
  const boxOf = (el: HTMLElement, s: Spot): Box => {
    const l = measure(el);
    const left = s.at === 'right' ? s.x + s.radius + s.gap : s.at === 'left' ? s.x - s.radius - s.gap - l.w : s.x - l.w / 2;
    const top = s.at === 'below' ? s.y + s.gap : s.at === 'above' ? s.y - s.radius - s.gap - l.h : s.y - l.h * ABOVE;
    return [left, top, left + l.w, top + l.h];
  };
  return {
    begin() { taken = []; },
    /** 文字の大きさや中身が変わったとき */
    forget() { states.forEach((l) => { l.w = 0; }); },
    measure,
    boxOf,
    /** いま出ている名前の四角 */
    shown: (): readonly Box[] => taken,
    /** keep: ほかの名前と重なっても出す */
    place(el: HTMLElement, spot: Spot, opacity: number, keep: boolean) {
      const box = boxOf(el, spot), l = states.get(el)!;
      if (opacity > 0.02) {
        const hidden = !keep && (box[0] < wallLeft() || taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]));
        if (hidden) opacity = 0; else taken.push(box);
      }
      l.opacity += (opacity - l.opacity) * (keep || calm ? 1 : 0.2);
      const visible = l.opacity > 0.02;
      el.style.visibility = visible ? 'visible' : 'hidden';
      el.style.opacity = String(Math.min(1, l.opacity));
      el.style.pointerEvents = l.opacity > 0.4 ? 'auto' : 'none';
      if (visible) el.style.transform = `translate(${box[0].toFixed(1)}px, ${box[1].toFixed(1)}px)`;
    },
  };
}
export type Labels = ReturnType<typeof createLabels>;

/** 画面での位置（px） */
export function toScreen(at: THREE.Vector3, camera: THREE.Camera, stage: HTMLElement, out: THREE.Vector3): { x: number; y: number } {
  out.copy(at).project(camera);
  return { x: ((out.x + 1) / 2) * stage.clientWidth, y: ((1 - out.y) / 2) * stage.clientHeight };
}
