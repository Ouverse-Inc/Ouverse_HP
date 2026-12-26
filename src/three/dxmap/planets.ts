/* ガラスの球。真鍮の台座と支柱に載り、中に模型が入る。入口の業種にも、業務にも、同じものを使う */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Clearing } from './clearing';
import { createGlass, type GlassMaterial } from './glass';
import { createModelMaterials, fitInBall, type Metals } from './materials';
import type { Mirror } from './orrery';

/** 球の底と盤のすき間（支柱の長さ） */
const STEM = 0.32;
/** 半径 radius の球の、中心の高さ */
export const standing = (radius: number) => STEM * Math.min(1, radius * 2.2) + radius;
/** 底の受け皿は、模型の地面より下だけを残す */
const CUT = Math.acos(-0.42);
/** タワークレーンの軸の位置（construction.py の cx, cy） */
const CRANE_PIVOT = new THREE.Vector3(0.48, 0, -0.5);
/** 模型の明るさ: ふだん、触れたときに足す分、ほかの球に触れているときに引く分、押しているときに足す分 */
const LIFT = { rest: 0.3, hot: 0.3, sunk: 0.13, press: 0.12 };

/** 球に入れる前の模型。倍率と沈める深さは、頂点から計算してある */
export interface Model { root: THREE.Object3D; fit: { scale: number; sink: number } }

export interface GlassBall {
  /** 球の中心の位置（世界座標） */
  readonly center: THREE.Vector3;
  /** この球の材質を付ける。シェーダーの用意（finish.compile）はこのあとに行う */
  dress(model: Model): void;
  setModel(model: Model | null): void;
  /** dark: 画面の無い業務。中の見えない暗い球にする */
  setDark(dark: boolean): void;
  /** 盤の上の (x, z) に、半径 radius で置く。lift は波や押し込みで上下する高さ、size は全体の倍率（0 で消える） */
  put(x: number, z: number, radius: number, lift: number, size: number, /** 支柱と台座を出す割合 */ stand?: number): void;
  /** hot: 触れている（0〜1）。sunk: ほかの球に触れている。pressed: 押している */
  light(hot: number, sunk: number, pressed: number): void;
  /** 模型の向きと、クレーンの首振り */
  pose(turn: number, craneTurn: number): void;
}

export interface BallFactory {
  create(): GlassBall;
  load(url: string): Promise<Model>;
}

/** 足元の目盛りの輪（球の半径を 1 として）。触れたときだけ出る */
function seatGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.86, 0.883, 128)];
  for (let i = 0; i < 72; i++) {
    const length = i % 6 === 0 ? 0.163 : 0.075;
    parts.push(new THREE.PlaneGeometry(length, 0.015).translate(0.923 + length / 2, 0, 0).rotateZ((i / 72) * Math.PI * 2));
  }
  const merged = mergeGeometries(parts)!.rotateX(-Math.PI / 2);
  parts.forEach((p) => p.dispose());
  return merged;
}

export function createBallFactory(scene: THREE.Scene, mirror: Mirror, metals: Metals, clearing: Clearing): BallFactory {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const geo = {
    ball: new THREE.SphereGeometry(1, 96, 64),
    cup: new THREE.SphereGeometry(0.985, 64, 24, 0, Math.PI * 2, CUT, Math.PI - CUT),
    band: new THREE.TorusGeometry(0.62, 0.022, 12, 96).rotateX(Math.PI / 2),
    stem: new THREE.CylinderGeometry(0.025, 0.025, 1, 16).translate(0, 0.5, 0),
    foot: new THREE.CylinderGeometry(0.163, 0.188, 0.035, 48).translate(0, 0.0175, 0),
    seat: seatGeometry(),
  };
  const cache = new Map<string, Promise<Model>>();

  async function read(url: string): Promise<Model> {
    const { scene: root } = await loader.loadAsync(url), fit = fitInBall(root);
    // 動く部品（名前に crane の付くもの）を、軸の位置のグループにまとめる
    const parts: THREE.Object3D[] = [];
    root.traverse((o) => { if (o instanceof THREE.Mesh && (o.name.includes('crane') || o.parent?.name.includes('crane'))) parts.push(o); });
    if (parts.length) {
      const crane = new THREE.Group();
      crane.name = 'crane';
      crane.position.copy(CRANE_PIVOT);
      root.add(crane);
      crane.updateMatrixWorld(true);
      parts.forEach((p) => crane.attach(p));
    }
    return { root, fit };
  }

  return {
    create() {
      const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const x = new THREE.Mesh(g, m); x.castShadow = shadow; return x; };
      const root = new THREE.Group(), body = new THREE.Group(), holder = new THREE.Group();
      const materials = createModelMaterials();
      const stem = mesh(geo.stem, metals.steel), foot = mesh(geo.foot, metals.brass), cup = mesh(geo.cup, metals.ink), band = mesh(geo.band, metals.brass, false), smoke = mesh(geo.ball, metals.smoke);
      band.position.y = -0.8;
      smoke.visible = false;
      const glass = createGlass(), shell = mesh(geo.ball, glass, false);
      shell.renderOrder = 20;
      body.add(cup, band, smoke, shell);
      root.add(stem, foot, body);
      // 盤に映すのは台座とガラスだけ。中の模型は映さない
      const twin = mirror.add(root), [twinStem, twinFoot, twinBody] = twin.children, [twinCup, twinBand, twinSmoke, twinShell] = twinBody.children;
      const twinGlass = createGlass(true);
      (twinShell as THREE.Mesh).material = twinGlass;
      body.add(holder);
      const seat = new THREE.Mesh(geo.seat, clearing.cut(new THREE.MeshBasicMaterial({ color: 0xf5b433, opacity: 0, depthWrite: false })));
      seat.position.y = 0.018;
      seat.renderOrder = 1;
      root.add(seat);
      scene.add(root);
      const center = new THREE.Vector3(), glasses: readonly GlassMaterial[] = [glass, twinGlass];
      let crane: THREE.Object3D | null = null, dark = false, sink = 0.44;
      return {
        center,
        dress(model) { materials.apply(model.root); },
        setModel(model) {
          holder.clear();
          crane = model?.root.getObjectByName('crane') ?? null;
          if (!model) return;
          sink = model.fit.sink;
          holder.scale.setScalar(model.fit.scale);
          holder.position.y = -sink;
          holder.add(model.root);
        },
        setDark(next) {
          dark = next;
          smoke.visible = twinSmoke.visible = dark;
          cup.visible = band.visible = shell.visible = holder.visible = twinCup.visible = twinBand.visible = twinShell.visible = !dark;
        },
        put(x, z, radius, lift, size, stand = 1) {
          root.visible = twin.visible = size > 0.01;
          if (!root.visible) return;
          const y = standing(radius) + lift;
          root.position.set(x, 0, z);
          // 触れて大きくなるのは球だけ。支柱と台座は、現れる・消えるときだけ縮む
          const born = Math.min(1, size);
          body.position.y = y * born;
          body.scale.setScalar(radius * size);
          const post = Math.max(0.001, born * stand);
          stem.scale.set(post, Math.max(0.01, y * born - radius * size * (dark ? 1 : 0.96)), post);
          foot.scale.set(radius, 1, radius).multiplyScalar(post);
          for (const [a, b] of [[twin, root], [twinBody, body], [twinStem, stem], [twinFoot, foot]]) { a.position.copy(b.position); a.scale.copy(b.scale); }
          center.set(x, y * born, z);
          materials.floor.value = center.y - sink * radius * size;
          glass.uniforms.uC.value.copy(center);
          twinGlass.uniforms.uC.value.set(x, -center.y, z);
          for (const g of glasses) g.uniforms.uR.value = radius * size;
        },
        light(hot, sunk, pressed) {
          materials.lift.value = LIFT.rest + hot * LIFT.hot - sunk * LIFT.sunk + pressed * LIFT.press;
          for (const g of glasses) g.uniforms.uHot.value = hot;
          seat.visible = hot > 0.01;
          seat.material.opacity = Math.min(1, hot) * 0.95;
          seat.scale.setScalar((body.scale.x || 1) * (1.16 - 0.16 * hot - 0.05 * pressed));
        },
        pose(turn, craneTurn) { holder.rotation.y = turn; if (crane) crane.rotation.y = craneTurn; },
      };
    },
    /** 同じ模型を何度も使えるように、読んだものを覚えておき、写しを渡す */
    async load(url) {
      let model = cache.get(url);
      if (!model) { model = read(url); cache.set(url, model); model.catch(() => cache.delete(url)); }
      const { root, fit } = await model;
      return { root: root.clone(), fit };
    },
  };
}
