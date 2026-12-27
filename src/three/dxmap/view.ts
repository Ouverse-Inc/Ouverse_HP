/* カメラと、画面での位置の計算。遠近は変えず、写した絵を拡大して動かすだけにする */

import * as THREE from 'three';
import type { Box } from './field';
import { EYES } from './gate';

const { fov: FOV, look: LOOK, at: SKY_AT } = EYES.orrery;
/** 画角から決まる、奥行き 1 での大きさ */
const FOCAL = 1 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

/** 見る所は、どの段でも同じ。x・y・z: カメラの位置 / scale: 正方形の画面の半分が何 px か / left・top: 正面が画面のどこに来るか（px） */
export interface Shot { x: number; y: number; z: number; scale: number; left: number; top: number }
export const SHOT_KEYS = ['x', 'y', 'z', 'scale', 'left', 'top'] as const satisfies readonly (keyof Shot)[];

/** 1440×810 の 1px（unit）で決めた、業種と画面の例の構図。入口は fitSky が測って決める */
export const SKY_EYE = { x: SKY_AT[0], y: SKY_AT[1], z: SKY_AT[2] };
export const shots = {
  /** 盤を右へ寄せて、左の欄（問い・業態）の場所を空ける */
  industry: (w: number, h: number, u: number): Shot => ({ x: 0, y: 10.9, z: 19.3, scale: 372 * u, left: w / 2 + 118 * u, top: h / 2 + 14 * u }),
  /** 業種の段で、左に「目的と測り方」を開いている間 */
  beside: (w: number, h: number, u: number): Shot => ({ x: 0, y: 10.9, z: 19.3, scale: 298 * u, left: w / 2 + 218 * u, top: h / 2 + 14 * u }),
  screen: (_: number, h: number, u: number): Shot => ({ x: 0, y: 11.35, z: 19.153, scale: 348.3 * u, left: 76.3 * u, top: h / 2 + 129.6 * u }),
};
/** 入口の球と名前を並べる範囲（u）。左は一覧の右から、ほかは画面の端から */
const AREA = { left: 36, right: 28, top: 98, bottom: 34 };

export const newCamera = () => new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
export function aim(cam: THREE.PerspectiveCamera, s: Shot, w: number, h: number) {
  cam.position.set(s.x, s.y, s.z);
  cam.lookAt(...LOOK);
  cam.setViewOffset(s.scale * 2, s.scale * 2, s.scale - s.left, s.scale - s.top, w, h);
  cam.updateMatrixWorld();
}

const scratch = new THREE.Vector3();
export interface Seen { x: number; y: number; r: number }
/** 球の、画面での中心と半径（px） */
export function seen(cam: THREE.PerspectiveCamera, scale: number, w: number, h: number, x: number, y: number, z: number, radius = 0): Seen {
  scratch.set(x, y, z);
  const depth = -scratch.applyMatrix4(cam.matrixWorldInverse).z;
  scratch.applyMatrix4(cam.projectionMatrix);
  return { x: ((scratch.x + 1) / 2) * w, y: ((1 - scratch.y) / 2) * h, r: (radius * FOCAL * scale) / depth };
}
/** 画面の点を、カメラから奥行き depth の所の世界座標へ */
export function unproject(cam: THREE.PerspectiveCamera, w: number, h: number, x: number, y: number, depth: number, out: THREE.Vector3) {
  out.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(cam).sub(cam.position);
  return out.multiplyScalar(depth / out.dot(cam.getWorldDirection(scratch))).add(cam.position);
}
/** 奥行き depth で 1px になる長さ */
export const pixelAt = (scale: number, depth: number) => depth / (FOCAL * scale);
/** 盤を突く点。盤の外なら null */
export function onPlate(cam: THREE.PerspectiveCamera, w: number, h: number, x: number, y: number) {
  const v = new THREE.Vector3((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(cam).sub(cam.position), k = -cam.position.y / v.y;
  return k > 0 ? { x: cam.position.x + v.x * k, z: cam.position.z + v.z * k } : null;
}

/* ---- 名前 ---- */
export interface Spot { x: number; y: number; r: number; /** 相手のどちら側に出すか */ at: 'below' | 'above' | 'left' | 'right'; gap: number }
export interface Size { w: number; h: number }
/** 左右に置くとき、球の中心より上に出す割合（番号の行の分だけ上げると、名前が球の中心にそろって見える） */
const ABOVE = 0.62;
export function boxOf(size: Size, s: Spot): Box {
  const left = s.at === 'right' ? s.x + s.r + s.gap : s.at === 'left' ? s.x - s.r - s.gap - size.w : s.x - size.w / 2;
  const top = s.at === 'below' ? s.y + s.gap : s.at === 'above' ? s.y - s.r - s.gap - size.h : s.y - size.h * ABOVE;
  return [left, top, left + size.w, top + size.h];
}
export const overlaps = (a: Box, b: Box, pad = 0) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;
export const touches = (b: Box, c: Seen, pad = 0) => Math.hypot(Math.max(b[0] - c.x, 0, c.x - b[2]), Math.max(b[1] - c.y, 0, c.y - b[3])) < c.r + pad;

export interface SkyItem { x: number; z: number; y: number; radius: number; side: boolean; gap: number; size: Size }
/** 入口の構図: 球と名前がすべて範囲に入る、一番大きい拡大を探して、範囲の中央へ置く */
export function fitSky(items: readonly SkyItem[], w: number, h: number, u: number, listRight: number): Shot | null {
  const area = { l: listRight + AREA.left * u, r: w - AREA.right * u, t: AREA.top * u, b: h - AREA.bottom * u };
  if (area.r - area.l < 50 || area.b - area.t < 50) return null;
  const cam = newCamera();
  aim(cam, { ...SKY_EYE, scale: 1, left: 0, top: 0 }, 1, 1);
  // 拡大 1・原点が左上のときの位置。拡大を掛ければ、そのまま画面の px になる
  const see = (x: number, y: number, z: number, r = 0) => seen(cam, 1, 1, 1, x, y, z, r);
  const parts = items.map((p) => ({ ...p, c: see(p.x, p.y, p.z, p.radius), f: see(p.x, 0, p.z) }));
  const bounds = (k: number) => {
    let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity;
    for (const { c, f, side, gap, size } of parts) {
      const x = c.x * k, y = c.y * k, q = c.r * k;
      l = Math.min(l, x - q, side ? x : f.x * k - size.w / 2);
      r = Math.max(r, x + q, side ? x + q + gap + size.w : f.x * k + size.w / 2);
      t = Math.min(t, y - q);
      b = Math.max(b, y + q, side ? y + size.h * (1 - ABOVE) : f.y * k + gap + size.h);
    }
    return { l, r, t, b };
  };
  let low = 50, high = 4000;
  for (let i = 0; i < 32; i++) { const k = (low + high) / 2, b = bounds(k); if (b.r - b.l <= area.r - area.l && b.b - b.t <= area.b - area.t) low = k; else high = k; }
  const b = bounds(low);
  return { ...SKY_EYE, scale: low, left: (area.l + area.r - b.l - b.r) / 2, top: (area.t + area.b - b.t - b.b) / 2 };
}
