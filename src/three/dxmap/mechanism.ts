/* 業種に入ると、盤からせり上がる計器の機構: 中央の台と柱、流れのレールと台車、業務をつなぐ腕と歯車、奥の弧の帯。
   位置は placement.ts から計算する。出入りの進みは engine.ts が渡す */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cut, type Uniforms } from './field';
import { GLOW, type Metals } from './metals';
import { BANDS, JOB_STRETCH, ORBITS, RAIL, jobPlace, standing, type JobPlace } from './placement';
import { LAYER } from './studio';
import { mix, smooth } from './time';

interface Point { x: number; z: number }
const rad = THREE.MathUtils.degToRad;
/** 腕の根元（中央の台の縁の内側）。この内側は台に隠れる */
const RIM = 1.2;

/** 弧（横に長い円）の上の点。off: 弧から外へ離す距離 */
function onArc(radius: number, degrees: number, off = 0): Point & { /** 弧に直角な向き */ normal: number } {
  const c = Math.cos(rad(degrees)), s = Math.sin(rad(degrees)), nx = c / JOB_STRETCH, q = Math.hypot(nx, s);
  return { x: c * radius * JOB_STRETCH + (nx / q) * off, z: s * radius + (s / q) * off, normal: Math.atan2(s, nx) };
}
const slab = (shape: THREE.Shape, height: number, bevel = 0.01) =>
  new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 24 }).rotateX(-Math.PI / 2);
const turned = (top: number, bottom: number, height: number, y = 0) => new THREE.CylinderGeometry(top, bottom, height, 48).translate(0, y + height / 2, 0);
const lathe = (points: readonly (readonly [number, number])[]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 128);

/** 弧に沿った帯 */
function band(radius: number, from: number, to: number, width: number, height: number, y: number) {
  const n = Math.ceil((to - from) / 1.5), edge = (off: number) => Array.from({ length: n + 1 }, (_, i) => { const p = onArc(radius, from + ((to - from) * i) / n, off); return new THREE.Vector2(p.x, -p.z); });
  return slab(new THREE.Shape([...edge(width / 2), ...edge(-width / 2).reverse()]), height).translate(0, y, 0);
}
/** 長さ length の腕。根元が原点、先端の軸受けが +x。真ん中を抜いて軽くした形 */
function armShape(length: number, root: number, tip: number, eye: number) {
  const open = Math.asin(tip / eye), shape = new THREE.Shape();
  shape.moveTo(0, -root);
  shape.lineTo(length - Math.cos(open) * eye, -tip);
  shape.absarc(length, 0, eye, Math.PI + open, Math.PI - open, false);
  shape.lineTo(0, root);
  shape.closePath();
  const from = 0.22, to = length - eye - 0.16, q0 = root * 0.5, q1 = tip * 0.42;
  if (to - from > 0.3) shape.holes.push(new THREE.Path([[from, -q0], [from, q0], [to, q1], [to, -q1]].map(([x, z]) => new THREE.Vector2(x, z))));
  return slab(shape, 0.045, 0.008);
}
function gear(radius: number) {
  const TEETH = 26;
  return slab(new THREE.Shape(Array.from({ length: TEETH * 4 }, (_, i) => { const a = (i / (TEETH * 4)) * Math.PI * 2, r = i % 4 < 2 ? radius : radius * 0.9; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); })), 0.04, 0.006);
}

export interface Mechanism {
  /** base: 中央の台がせり上がった割合。pillar: 柱が伸びた割合 */
  setBase(base: number, pillar: number): void;
  /** 業務の下の台車と歯車。k: せり上がった割合 */
  setCart(job: number, k: number, dark: boolean): void;
  /** cost・core: 台から腕が伸びた割合。fan: 請求・入金と支払の腕が開いた割合 */
  setArms(cost: number, core: number, fan: number): void;
  /** 流れのレールと奥の帯。from: 出る波、away: 引き込む波（中心と先端の半径）、folded: 奥の帯だけをたたんだ割合 */
  setRails(from: { x: number; z: number; R: number }, away: { x: number; z: number; R: number }, folded: number): void;
}

export function buildMechanism(world: THREE.Group, metals: Metals, u: Uniforms, heart: number, jobs: readonly { kind: 'step' | 'cost' | 'core' | 'common'; place: JobPlace; index: number }[]): Mechanism {
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = world) => {
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = m.receiveShadow = true;
    m.renderOrder = material.transparent ? 1 : 0;
    parent.add(m);
    return m;
  };
  const bright = cut(metals.bright, u), brass = cut(metals.brass, u), steel = cut(metals.steel, u), ink = cut(metals.ink, u);

  /* ---- 中央の台と、球の帯を支える 6 本の柱 ---- */
  const base = new THREE.Group();
  add(lathe([[1.26, 0.05], [1.24, 0.085], [1.2, 0.1], [0.9, 0.1], [0.84, 0.075], [0.8, 0.012]]), bright, base);
  const marks = Array.from({ length: 72 }, (_, i) => { const l = i % 6 ? 0.07 : 0.15; return new THREE.BoxGeometry(l, 0.006, 0.012).translate(1.17 - l / 2, 0.104, 0).rotateY((i / 72) * Math.PI * 2); });
  add(lathe([[1.47, 0], [1.46, 0.02], [1.42, 0.045], [1.26, 0.05]]), ink, base);
  add(mergeGeometries(marks)!, ink, base).renderOrder = 2;
  marks.forEach((g) => g.dispose());
  const well = add(new THREE.CircleGeometry(0.86, 64).rotateX(-Math.PI / 2).translate(0, 0.01, 0), new THREE.MeshStandardMaterial({ color: 0x0a1222, roughness: 0.6 }), base);
  well.layers.set(LAYER.models);
  world.add(base);
  /** 柱の上端 = 球の帯の高さ */
  const top = standing(heart) - heart * 0.8, pillar = turned(0.035, 0.035, 1), shoe = turned(0.07, 0.08, 0.035);
  const pillars = Array.from({ length: 6 }, (_, i) => {
    const a = rad(30 + i * 60), pair = [add(pillar, brass), add(shoe, ink)];
    for (const m of pair) m.position.set(Math.cos(a), 0.02, Math.sin(a));
    return pair;
  });

  /* ---- 台車（流れ）と歯車（台から出る腕の先） ---- */
  const cartGeometry = { body: new THREE.BoxGeometry(0.4, 0.1, 0.46).translate(0, 0.1, 0), lid: new THREE.BoxGeometry(0.3, 0.015, 0.36).translate(0, 0.155, 0), hub: turned(0.1, 0.11, 0.05, 0.15) };
  const isHub = (j: { kind: string; index: number }) => j.kind !== 'step' && (j.kind !== 'common' || j.index < jobs.findIndex((q) => q.kind === 'common') + 2);
  const carts = jobs.map((j) => {
    const g = new THREE.Group();
    g.position.set(j.place.x, 0, j.place.z);
    if (j.kind === 'step') {
      g.rotation.y = -onArc(ORBITS[1], j.place.angle).normal;
      add(cartGeometry.body, ink, g);
      add(cartGeometry.lid, brass, g);
    } else if (isHub(j)) {
      add(gear(j.kind === 'core' ? 0.27 : 0.24).translate(0, 0.11, 0), j.kind === 'core' ? steel : ink, g);
      add(cartGeometry.hub, brass, g);
    }
    world.add(g);
    return g;
  });

  /* ---- レールと帯、レールの両端の留め ---- */
  const railBody = cut(metals.brass, u, { rail: true, glow: GLOW.rail }), railGroove = cut(metals.ink, u, { rail: true }), railBand = cut(metals.steel, u, { rail: true, glow: GLOW.band });
  const bands = BANDS.map(([a, b]) => add(band(ORBITS[3], a, b, 0.1, 0.02, 0.01), railBand));
  const rails = [add(band(ORBITS[1], RAIL[0], RAIL[1], 0.2, 0.035, 0.012), railBody), add(band(ORBITS[1], RAIL[0] + 1, RAIL[1] - 1, 0.06, 0.006, 0.056), railGroove), ...bands];
  const stops = RAIL.map((a) => { const m = add(turned(0.09, 0.1, 0.11), brass), p = onArc(ORBITS[1], a); m.position.set(p.x, 0.01, p.z); return m; });

  /* ---- 腕。台の中から伸び、会計の軸で、請求・入金と支払へ開く ---- */
  const cost = jobPlace.cost(), core = jobPlace.core(), length = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.z - a.z), turnTo = (a: Point, b: Point) => -Math.atan2(b.z - a.z, b.x - a.x);
  const reachOut = (to: Point) => {
    const d = Math.hypot(to.x, to.z), dir = { x: to.x / d, z: to.z / d }, clip = { value: new THREE.Vector3(dir.x, dir.z, RIM) }, root = { x: dir.x * RIM, z: dir.z * RIM }, l = length(root, to), material = cut(metals.brass, u, { clip });
    const mesh = add(armShape(l, 0.15, 0.07, 0.2), material);
    mesh.rotation.y = turnTo(root, to);
    return { mesh, material, dir, root, l, y: 0.05 };
  };
  const arms = { cost: reachOut(cost), core: reachOut(core) };
  /** 会計から先の腕が、台の中へ隠れるまでの長さ */
  const PAST = 2.5;
  const fans = [jobPlace.common(0), jobPlace.common(1)].map((to) => {
    const mesh = add(armShape(length(core, to), 0.08, 0.05, 0.17), arms.core.material), folded = turnTo({ x: 0, z: 0 }, core);
    let open = turnTo(core, to) - folded;
    while (open > Math.PI) open -= Math.PI * 2;
    while (open < -Math.PI) open += Math.PI * 2;
    return { mesh, folded, open };
  });
  const slide = (m: THREE.Mesh, at: Point, dir: Point, back: number, y: number) => m.position.set(at.x - dir.x * back, y, at.z - dir.z * back);

  return {
    setBase(k, p) {
      base.position.y = mix(-0.16, 0, k);
      base.visible = k > 0.004;
      for (const [post, foot] of pillars) {
        post.scale.y = Math.max(0.001, (top - 0.08) * p);
        foot.position.y = mix(-0.08, 0.1, p);
        post.visible = foot.visible = p > 0.01;
      }
    },
    setCart(job, k, dark) {
      const g = carts[job];
      g.visible = k > 0.01;
      g.position.y = mix(-0.22, 0, k);
      if (jobs[job].kind === 'step') g.scale.set(dark ? 0.78 : 1, 1, dark ? 0.62 : 1);
    },
    setArms(a, b, fan) {
      const { cost: c, core: h } = arms, back = (h.l + PAST) * (1 - b);
      slide(c.mesh, c.root, c.dir, (c.l + 0.3) * (1 - a), c.y);
      slide(h.mesh, h.root, h.dir, back, h.y);
      c.mesh.visible = a > 0.002;
      h.mesh.visible = b > 0.002;
      for (const f of fans) { slide(f.mesh, core, h.dir, back, 0.055); f.mesh.rotation.y = f.folded + f.open * fan; f.mesh.visible = b > 0.002; }
    },
    setRails(from, away, folded) {
      for (const r of rails) { r.visible = from.R > 0.2 && away.R < 14; r.castShadow = from.R > 9 && away.R < 0; }
      for (const b of bands) { b.position.y = -0.14 * folded; b.visible &&= folded < 0.99; }
      for (const s of stops) {
        const k = smooth(0, 0.9, from.R - Math.hypot(s.position.x - from.x, s.position.z - from.z)) * (1 - smooth(0, 1.2, away.R - Math.hypot(s.position.x - away.x, s.position.z - away.z)));
        s.position.y = mix(-0.13, 0.01, k);
        s.visible = k > 0.01;
      }
    },
  };
}
