/* 数の多い物（ガラスの球・帯・受け皿・支柱・座）。engine.ts が毎コマ「いまの姿」を書き込み、種類ごとに 1 回で描く */

import * as THREE from 'three';
import { cut, type Uniforms } from './field';
import { createGlass } from './glass';
import type { Metals } from './metals';
import { LAYER } from './studio';

/** 球の下の受け皿は、模型の床より下だけを残す */
const CUT = Math.acos(-0.42);

interface Item { x: number; y: number; z: number; sx: number; sy: number; hot: number; /** 静かにする割合 */ dim: number; cast: boolean; /** カメラまでの距離の 2 乗 */ far: number }
interface Options { order?: number; cast?: boolean; models?: boolean; hot?: boolean; /** 奥から描く */ sort?: boolean }

class Swarm {
  readonly mesh: THREE.InstancedMesh;
  private items: Item[] = [];
  private casting = 0;
  private readonly hot: THREE.InstancedBufferAttribute | null = null;
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, count: number, private readonly o: Options) {
    if (o.hot) geometry.setAttribute('aHot', this.hot = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2));
    const m = this.mesh = new THREE.InstancedMesh(geometry, material, count);
    m.renderOrder = o.order ?? 0;
    m.castShadow = o.cast ?? true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    if (o.models) m.layers.set(LAYER.models);
    // 影を落とす物を先に並べ、影の絵ではその数だけ描く
    let all = 0;
    m.onBeforeShadow = () => { all = m.count; m.count = this.casting; };
    m.onAfterShadow = () => { m.count = all; };
  }
  add(item: Item) { if (this.items.length < this.mesh.instanceMatrix.count) this.items.push(item); }
  flush() {
    const { items, mesh, hot } = this, matrix = mesh.instanceMatrix.array;
    items.sort(this.o.sort ? (a, b) => b.far - a.far : (a, b) => +b.cast - +a.cast);
    items.forEach((q, i) => {
      const at = i * 16;
      matrix[at] = matrix[at + 10] = q.sx; matrix[at + 5] = q.sy; matrix[at + 12] = q.x; matrix[at + 13] = q.y; matrix[at + 14] = q.z; matrix[at + 15] = 1;
      if (hot) { hot.array[i * 2] = q.hot; hot.array[i * 2 + 1] = q.dim; }
    });
    mesh.count = items.length;
    mesh.visible = items.length > 0;
    this.casting = items.filter((q) => q.cast).length;
    mesh.instanceMatrix.needsUpdate = true;
    if (hot) hot.needsUpdate = true;
    this.items = [];
  }
}

export interface Balls {
  /** ガラスの球。hot: 触れている強さ（正: 金、負: 冷たい青） / dim: 静かにする割合 */
  globe(x: number, y: number, z: number, radius: number, hot: number, cast: boolean, dim?: number): void;
  /** 中の見えない暗い球 */
  smoke(x: number, y: number, z: number, radius: number, cast: boolean): void;
  post(x: number, z: number, y: number, height: number, radius: number): void;
  /** 支柱の下の座。radius: 球の半径 */
  seat(x: number, y: number, z: number, radius: number): void;
  /** 「うちもこれ」の小旗。y: 棒の下の端 / tall: 立ち上がり途中の棒の長さ / left: 布を左へ向ける */
  flag(x: number, y: number, z: number, wide: number, tall: number, left: boolean): void;
  flush(): void;
}

/** 小旗の縁の幅 */
const HEM = 0.034;
/** 三角の布。棒の先から下がる。hem: 布の周りに出す暗い縁の幅（後ろが金の台や輪でも、旗の形が分かるように） */
function cloth(left: boolean, hem = 0) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.42, -0.15); s.lineTo(0, -0.3); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: hem ? 0.004 : 0.014, bevelEnabled: hem > 0, bevelSize: hem, bevelThickness: 0.001, bevelSegments: 1 }).translate(0.012, 0, hem ? -0.002 : -0.007);
  return left ? g.rotateY(Math.PI) : g;
}

export function createBalls(world: THREE.Group, camera: THREE.Camera, metals: Metals, u: Uniforms, sun: { value: THREE.Vector4 }): Balls {
  const N = 44, post = cut(metals.steel, u), seat = cut(metals.brass, u);
  /** 帯は、触れると光る */
  const band = metals.bright.clone();
  band.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec2 aHot; varying vec2 vHot;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvHot = aHot;');
    s.fragmentShader = `varying vec2 vHot;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vHot.x < 0. ? vec3(.30, .46, .85) * -vHot.x * .55 : vec3(1., .376, .013) * vHot.x * 1.4;').replace('#include <opaque_fragment>', 'outgoingLight *= 1. - .52 * vHot.y;\n#include <opaque_fragment>');
  };
  band.customProgramCacheKey = () => 'dxmap-band';
  const upright = (top: number, bottom: number, sides: number) => new THREE.CylinderGeometry(top, bottom, 1, sides).translate(0, 0.5, 0);
  const swarms = {
    glass: new Swarm(new THREE.SphereGeometry(1, 72, 48), createGlass(sun), N, { order: 20, cast: false, hot: true, sort: true }),
    // 球の裏の暗い膜。模型の後ろを落として、模型を浮かせる
    deep: new Swarm(new THREE.SphereGeometry(0.985, 48, 32), new THREE.MeshBasicMaterial({ color: 0x050d1c, side: THREE.BackSide, transparent: true, opacity: 0.42, depthWrite: false }), N, { order: 2, cast: false, models: true }),
    band: new Swarm(new THREE.TorusGeometry(0.62, 0.022, 10, 84).rotateX(Math.PI / 2).translate(0, -0.8, 0), band, N, { hot: true }),
    cup: new Swarm(new THREE.SphereGeometry(0.985, 56, 18, 0, Math.PI * 2, CUT, Math.PI - CUT), metals.ink, N, {}),
    smoke: new Swarm(new THREE.SphereGeometry(1, 28, 18), metals.smoke, 20, {}),
    post: new Swarm(upright(1, 1, 14), post, N, { order: 1 }),
    seat: new Swarm(upright(0.163, 0.188, 32), seat, N, { order: 1 }),
    pole: new Swarm(upright(0.014, 0.014, 10), metals.brass, 16, {}),
    foot: new Swarm(upright(0.05, 0.06, 20), metals.brass, 16, {}),
    cloth: new Swarm(cloth(false), metals.cloth, 16, {}),
    clothLeft: new Swarm(cloth(true), metals.cloth, 16, {}),
    hem: new Swarm(cloth(false, HEM), metals.ink, 16, { cast: false }),
    hemLeft: new Swarm(cloth(true, HEM), metals.ink, 16, { cast: false }),
  };
  world.add(...Object.values(swarms).map((s) => s.mesh));
  const at = new THREE.Vector3(), rest = { hot: 0, dim: 0, far: 0 };
  return {
    globe(x, y, z, r, hot, cast, dim = 0) {
      const q = { x, y, z, sx: r, sy: r, hot, dim, cast, far: at.set(x, y, z).distanceToSquared(camera.position) };
      for (const k of ['glass', 'deep', 'band', 'cup'] as const) swarms[k].add(q);
    },
    smoke(x, y, z, r, cast) { swarms.smoke.add({ x, y, z, sx: r, sy: r, cast, ...rest }); },
    post(x, z, y, h, r) { if (h > 0.002) swarms.post.add({ x, y, z, sx: r, sy: h, cast: true, ...rest }); },
    seat(x, y, z, r) { swarms.seat.add({ x, y, z, sx: Math.max(0.4, r), sy: 0.035, cast: true, ...rest }); },
    flag(x, y, z, wide, tall, left) {
      const q = { x, y, z, sx: wide, cast: true, ...rest };
      swarms.pole.add({ ...q, sy: tall });
      swarms.foot.add({ ...q, sy: 0.03 * wide });
      const top = { ...q, y: y + tall, sy: wide };
      swarms[left ? 'clothLeft' : 'cloth'].add(top);
      swarms[left ? 'hemLeft' : 'hem'].add(top);
    },
    flush() { for (const s of Object.values(swarms)) s.flush(); },
  };
}
