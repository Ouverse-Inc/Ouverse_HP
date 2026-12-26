/* 業種に入ると、盤からせり上がる計器の機構: 中央の台、流れのレールと台車、業務をつなぐ腕と歯車、奥の弧の帯。
   位置は placement.ts から計算する */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Mirror } from './orrery';
import { BANDS, JOB_STRETCH, ORBITS, RAIL, jobPlace } from './placement';

type Metal = 'gilt' | 'brass' | 'steel' | 'ink';
interface Point { x: number; z: number }
const rad = THREE.MathUtils.degToRad;

/** 弧（横に長い円）の上の点。off: 弧から外へ離す距離 */
function onArc(radius: number, degrees: number, off = 0): Point & { /** 弧に直角な向き */ normal: number } {
  const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)), nx = c / JOB_STRETCH, q = Math.hypot(nx, s);
  return { x: c * radius * JOB_STRETCH + (nx / q) * off, z: s * radius + (s / q) * off, normal: Math.atan2(s, nx) };
}
const slab = (shape: THREE.Shape, height: number, bevel = 0.01) =>
  new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }).rotateX(-Math.PI / 2);
const turned = (top: number, bottom: number, height: number, p: Point, y: number) => new THREE.CylinderGeometry(top, bottom, height, 48).translate(p.x, y + height / 2, p.z);

/** 弧に沿った帯 */
function band(radius: number, from: number, to: number, width: number, height: number, y: number) {
  const n = Math.ceil((to - from) / 1.5), edge = (off: number) => Array.from({ length: n + 1 }, (_, i) => { const p = onArc(radius, from + ((to - from) * i) / n, off); return new THREE.Vector2(p.x, -p.z); });
  return slab(new THREE.Shape([...edge(width / 2), ...edge(-width / 2).reverse()]), height).translate(0, y, 0);
}
/** 根元 a から先端 b の軸受けまでの腕。真ん中を抜いて軽くした形 */
function arm(a: Point, b: Point, root: number, tip: number, eye: number, y: number) {
  const length = Math.hypot(b.x - a.x, b.z - a.z), open = Math.asin(tip / eye), shape = new THREE.Shape();
  shape.moveTo(0, -root);
  shape.lineTo(length - Math.cos(open) * eye, -tip);
  shape.absarc(length, 0, eye, Math.PI + open, Math.PI - open, false);
  shape.lineTo(0, root);
  shape.closePath();
  const from = 0.22, to = length - eye - 0.16, q0 = root * 0.5, q1 = tip * 0.42;
  if (to - from > 0.3) shape.holes.push(new THREE.Path([[from, -q0], [from, q0], [to, q1], [to, -q1]].map(([x, z]) => new THREE.Vector2(x, z))));
  return slab(shape, 0.045, 0.008).rotateY(-Math.atan2(b.z - a.z, b.x - a.x)).translate(a.x, y, a.z);
}
function gear(radius: number, p: Point, y: number) {
  const TEETH = 26;
  const rim = Array.from({ length: TEETH * 4 }, (_, i) => { const a = (i / (TEETH * 4)) * Math.PI * 2, r = i % 4 < 2 ? radius : radius * 0.9; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });
  return slab(new THREE.Shape(rim), 0.04, 0.006).translate(p.x, y, p.z);
}

export interface Mechanism {
  /** 工程ごとの台車。画面の無い業務は小さくする */
  setDark(step: number, dark: boolean): void;
  /** inside: 業種に入った割合。aside: 画面を開いた割合（中央の台だけを残す） */
  update(inside: number, aside: number): void;
}

/** 盤から出る高さと濃さは、update で決める */
export function buildMechanism(scene: THREE.Scene, mirror: Mirror): Mechanism {
  const metal = (color: number, metalness: number, roughness: number) => new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent: true });
  const palette = (): Record<Metal, THREE.MeshStandardMaterial> => ({ gilt: metal(0xd9a03c, 1, 0.28), brass: metal(0xb98a3e, 1, 0.38), steel: metal(0x93a4bd, 1, 0.32), ink: metal(0x0b1830, 0.6, 0.45) });
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material) => { const m = new THREE.Mesh(geometry, material); m.castShadow = m.receiveShadow = true; m.renderOrder = 1; return m; };
  /** 同じ材質の部品を 1 つの形にまとめる */
  const assemble = (parts: Record<Metal, THREE.BufferGeometry[]>, metals: Record<Metal, THREE.Material>) => {
    const group = new THREE.Group();
    for (const name of Object.keys(parts) as Metal[]) {
      if (!parts[name].length) continue;
      const flat = parts[name].map((g) => (g.index ? g.toNonIndexed() : g));
      group.add(mesh(mergeGeometries(flat)!, metals[name]));
      [...parts[name], ...flat].forEach((g) => g.dispose());
    }
    return group;
  };

  /* ---- 中央の台 ---- */
  const lathe = (points: readonly (readonly [number, number])[]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 128);
  const seat: Record<Metal, THREE.BufferGeometry[]> = { gilt: [], brass: [], steel: [], ink: [] };
  seat.gilt.push(lathe([[1.26, 0.05], [1.24, 0.085], [1.2, 0.1], [0.9, 0.1], [0.84, 0.075], [0.8, 0.012]]));
  seat.ink.push(lathe([[1.47, 0], [1.46, 0.02], [1.42, 0.045], [1.26, 0.05]]), new THREE.CircleGeometry(0.86, 64).rotateX(-Math.PI / 2).translate(0, 0.01, 0));
  for (let i = 0; i < 72; i++) {
    const length = i % 6 ? 0.07 : 0.15;
    seat.ink.push(new THREE.BoxGeometry(length, 0.006, 0.012).translate(1.17 - length / 2, 0.104, 0).rotateY((i / 72) * Math.PI * 2));
  }
  // 球の帯を支える 6 本の柱
  for (let i = 0; i < 6; i++) {
    const a = rad(30 + i * 60), p = { x: Math.cos(a), z: Math.sin(a) };
    seat.brass.push(turned(0.035, 0.035, 0.56, p, 0.1));
    seat.ink.push(turned(0.07, 0.08, 0.035, p, 0.1));
  }

  /* ---- 業務をつなぐ機構 ---- */
  const work: Record<Metal, THREE.BufferGeometry[]> = { gilt: [], brass: [], steel: [], ink: [] };
  work.brass.push(band(ORBITS[1], RAIL[0], RAIL[1], 0.2, 0.035, 0.012));
  work.ink.push(band(ORBITS[1], RAIL[0] + 1, RAIL[1] - 1, 0.06, 0.006, 0.056));
  for (const a of RAIL) work.brass.push(turned(0.09, 0.1, 0.11, onArc(ORBITS[1], a), 0.01));
  for (const [a, b] of BANDS) work.steel.push(band(ORBITS[3], a, b, 0.1, 0.02, 0.01));
  const cost = jobPlace.cost(), core = jobPlace.core(), billing = jobPlace.common(0), payables = jobPlace.common(1);
  const rim = (p: Point) => { const d = Math.hypot(p.x, p.z); return { x: (p.x / d) * 1.2, z: (p.z / d) * 1.2 }; };
  for (const p of [cost, core]) work.brass.push(arm(rim(p), p, 0.15, 0.07, 0.2, 0.05));
  for (const p of [billing, payables]) work.brass.push(arm(core, p, 0.08, 0.05, 0.17, 0.055));
  work.steel.push(gear(0.27, core, 0.11));
  for (const p of [cost, billing, payables]) work.ink.push(gear(0.24, p, 0.11));
  for (const p of [cost, core, billing, payables]) work.brass.push(turned(0.1, 0.11, 0.05, p, 0.15));

  const seatMetals = palette(), workMetals = palette(), seatGroup = assemble(seat, seatMetals), workGroup = assemble(work, workMetals);
  const wagons = Array.from({ length: 5 }, (_, n) => {
    const at = jobPlace.step(n), wagon = new THREE.Group();
    wagon.add(mesh(new THREE.BoxGeometry(0.4, 0.1, 0.46).translate(0, 0.1, 0), workMetals.ink), mesh(new THREE.BoxGeometry(0.3, 0.015, 0.36).translate(0, 0.155, 0), workMetals.brass));
    wagon.position.set(at.x, 0, at.z);
    wagon.rotation.y = -onArc(ORBITS[1], at.angle).normal;
    workGroup.add(wagon);
    return wagon;
  });
  scene.add(seatGroup, workGroup);
  const twins = [mirror.add(seatGroup), mirror.add(workGroup)];
  const twinWagons = twins[1].children.slice(-wagons.length);
  const show = (group: THREE.Object3D, twin: THREE.Object3D, metals: Record<Metal, THREE.Material>, k: number) => {
    group.visible = twin.visible = k > 0.01;
    group.scale.y = twin.scale.y = Math.max(0.01, k);
    for (const m of Object.values(metals)) m.opacity = Math.min(1, k * 1.6);
  };
  return {
    setDark(step, dark) { for (const w of [wagons[step], twinWagons[step]]) w.scale.set(dark ? 0.78 : 1, 1, dark ? 0.62 : 1); },
    update(inside, aside) {
      show(seatGroup, twins[0], seatMetals, inside);
      show(workGroup, twins[1], workMetals, Math.min(inside, 1) * Math.max(0, 1 - aside * 1.6));
    },
  };
}
