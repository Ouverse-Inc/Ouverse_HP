/* 光の通る道。業務から業務へ、レール・腕・中央の台・軌道をなぞる点の並びを作る。
   角度は手前が 90 度。真後ろ（270 度）は中央の球に隠れるので、またがずに必ず手前を回る */

import * as THREE from 'three';
import { JOB_STRETCH, ORBITS, RAIL, jobPlace } from './placement';
import { mix, smooth } from './time';

/** step: 流れのレール / cost: 芯の業務 / core: 会計 / bill・pay: 会計から出る腕の先 / arc: 奥の弧 / free: 盤の上のどこか */
export type Part = 'step' | 'cost' | 'core' | 'bill' | 'pay' | 'arc' | 'free';
export interface Stop { part: Part; /** 度 */ angle: number; distance: number }
/** stops: それぞれの業務に着くまでの長さ */
export interface Route { points: THREE.Vector3[]; stops: number[]; length: number }

const RAIL_R = ORBITS[1], HEIGHT = { rail: 0.082, deck: 0.03, arm: 0.125, hub: 0.215 }, SEAT = 1.08;
const ease = (x: number) => smooth(0, 1, x);
/** −90〜270 度にそろえる */
export const front = (deg: number) => (deg > 270 ? deg - 360 : deg);
export const onDeck = (deg: number, r: number, y = 0) => { const a = (deg / 180) * Math.PI; return new THREE.Vector3(Math.cos(a) * r * JOB_STRETCH, y, Math.sin(a) * r); };
/** 盤の上の (x, z) を、角度と半径に直す */
export const polar = (x: number, z: number) => ({ angle: front(((Math.atan2(z, x / JOB_STRETCH) * 180) / Math.PI + 360) % 360), distance: Math.hypot(x / JOB_STRETCH, z) });

/** 弧。レールの上ではレールを走り、降りてから相手の半径へ移る */
function arc(a: Stop, b: Stop) {
  const A = front(a.angle), B = front(b.angle), span = Math.max(1, Math.abs(B - A)), n = Math.max(6, Math.ceil(Math.abs(B - A) / 1.4));
  const railA = a.distance === RAIL_R, railB = b.distance === RAIL_R, end = B < A ? RAIL[0] : RAIL[1], start = B < A ? RAIL[1] : RAIL[0], off = Math.abs(end - A);
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, deg = A + (B - A) * t, gone = Math.abs(deg - A);
    let k = ease(t);
    if (railA && !railB) k = b.distance < RAIL_R ? ease(gone / Math.min(span, 34)) : ease(off >= span ? t : (gone - off) / (span - off));
    if (railB && !railA) k = a.distance < RAIL_R ? ease(1 - (span - gone) / Math.min(span, 34)) : ease(Math.abs(start - A) >= span || (start - A) * (B - A) <= 0 ? t : gone / Math.abs(start - A));
    const r = mix(a.distance, b.distance, k), onRail = deg >= RAIL[0] - 1 && deg <= RAIL[1] + 1;
    return onDeck(deg, r, onRail ? mix(HEIGHT.rail, HEIGHT.deck, ease(Math.abs(r - RAIL_R) / 0.25)) : HEIGHT.deck);
  });
}
/** まっすぐな腕の上。両端は軸の高さ、途中は腕の高さ */
const line = (p: THREE.Vector3, q: THREE.Vector3, y0: number, y1: number) => Array.from({ length: 25 }, (_, i) => {
  const t = i / 24;
  return new THREE.Vector3().lerpVectors(p, q, t).setY(HEIGHT.arm + (y0 - HEIGHT.arm) * (1 - ease(t / 0.3)) + (y1 - HEIGHT.arm) * ease((t - 0.7) / 0.3));
});
const flat = (p: { angle: number; distance: number }) => onDeck(p.angle, p.distance), rim = (p: { angle: number; distance: number }) => flat(p).normalize().multiplyScalar(SEAT);
const core = jobPlace.core(), RIGHT: readonly Part[] = ['core', 'bill', 'pay'];
/** 会計の軸と、その先の腕 */
const arm = (p: Stop) => (p.part === 'core' ? [] : line(flat(core), flat(p), HEIGHT.hub, HEIGHT.hub));
/** 右の腕の先から、会計の軸を通って、中央の台の縁まで */
const toSeat = (b: Stop) => [...arm(b).reverse(), ...line(flat(core), rim(core), HEIGHT.hub, HEIGHT.arm)];
/** 台の縁を手前へ回って、芯の業務まで */
function toCost(c: Stop) {
  const p = rim(core), q = rim(c), a = Math.atan2(p.z, p.x), b = Math.atan2(q.z, q.x), to = b < a ? b + Math.PI * 2 : b;
  const round = Array.from({ length: 41 }, (_, i) => { const t = mix(a, to, i / 40); return new THREE.Vector3(Math.cos(t) * SEAT, HEIGHT.arm, Math.sin(t) * SEAT); });
  return [...round, ...line(q, flat(c), HEIGHT.arm, HEIGHT.hub)];
}
function leg(a: Stop, b: Stop): THREE.Vector3[] {
  const ra = RIGHT.includes(a.part), rb = RIGHT.includes(b.part);
  if (ra && rb) return [...arm(a).reverse(), ...arm(b)];
  if (ra && b.part === 'cost') return [...toSeat(a), ...toCost(b)];
  if (rb && a.part === 'cost') return leg(b, a).reverse();
  return arc(a, b);
}
/** 業務を順に通る道 */
export function route(places: readonly Stop[]): Route {
  const points: THREE.Vector3[] = [], stops = [0];
  let length = 0;
  const push = (p: THREE.Vector3) => { const last = points[points.length - 1], d = last ? last.distanceTo(p) : 1; if (d < 1e-3) return; if (last) length += d; points.push(p); };
  if (places.length === 1) push(onDeck(places[0].angle, places[0].distance, HEIGHT.deck));
  for (let i = 1; i < places.length; i++) { leg(places[i - 1], places[i]).forEach(push); stops.push(length); }
  return { points, stops, length };
}
