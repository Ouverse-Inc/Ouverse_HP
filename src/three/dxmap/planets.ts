/* ガラスの球。真鍮の台座と支柱に載り、中に模型が入る。入口の業種にも、業務にも、同じものを使う */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_SCALE, MODEL_Y, createModelMaterials, createShellMaterial, type Metals } from './materials';
import type { Mirror } from './orrery';

/** 球の底と盤のすき間（支柱の長さ） */
const STEM = 0.32;
/** 半径 radius の球の、中心の高さ */
export const standing = (radius: number) => STEM * Math.min(1, radius * 2.2) + radius;
/** 底の受け皿は、模型の地面より下だけを残す */
const CUT = Math.acos(-0.42);
/** タワークレーンの軸の位置（construction.py の cx, cy） */
const CRANE_PIVOT = new THREE.Vector3(0.48, 0, -0.5);

export interface GlassBall {
  /** 球の中心の位置（世界座標） */
  readonly center: THREE.Vector3;
  setModel(model: THREE.Object3D | null): void;
  /** dark: 画面の無い業務。中の見えない暗い球にする */
  setDark(dark: boolean): void;
  /** 盤の上の (x, z) に、半径 radius で置く。lift は波で持ち上がる高さ、size は全体の倍率（0 で消える） */
  put(x: number, z: number, radius: number, lift: number, size: number): void;
  /** 触れたとき・選んでいるときに台座のまわりに出る金の輪（0〜1） */
  glow(strength: number): void;
  /** 模型の向きと、クレーンの首振り */
  pose(turn: number, craneTurn: number): void;
}

export interface BallFactory {
  create(): GlassBall;
  load(url: string): Promise<THREE.Object3D>;
}

export function createBallFactory(scene: THREE.Scene, mirror: Mirror, metals: Metals): BallFactory {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const materials = createModelMaterials(), shellMat = createShellMaterial();
  const geo = {
    ball: new THREE.SphereGeometry(1, 72, 48),
    cup: new THREE.SphereGeometry(0.985, 64, 24, 0, Math.PI * 2, CUT, Math.PI - CUT),
    band: new THREE.TorusGeometry(0.62, 0.022, 12, 96).rotateX(Math.PI / 2),
    stem: new THREE.CylinderGeometry(0.025, 0.025, 1, 16).translate(0, 0.5, 0),
    foot: new THREE.CylinderGeometry(0.17, 0.2, 0.035, 48).translate(0, 0.0175, 0),
    halo: new THREE.RingGeometry(0.985, 1, 96).rotateX(-Math.PI / 2),
  };
  const cache = new Map<string, Promise<THREE.Object3D>>();

  async function read(url: string) {
    const { scene: model } = await loader.loadAsync(url);
    materials.apply(model);
    // 動く部品（名前に crane の付くもの）を、軸の位置のグループにまとめる
    model.updateMatrixWorld(true);
    const parts: THREE.Object3D[] = [];
    model.traverse((o) => { if (o instanceof THREE.Mesh && (o.name.includes('crane') || o.parent?.name.includes('crane'))) parts.push(o); });
    if (parts.length) {
      const crane = new THREE.Group();
      crane.name = 'crane';
      crane.position.copy(CRANE_PIVOT);
      model.add(crane);
      crane.updateMatrixWorld(true);
      parts.forEach((p) => crane.attach(p));
    }
    return model;
  }

  return {
    create() {
      const mesh = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => { const x = new THREE.Mesh(g, m); x.castShadow = shadow; return x; };
      const root = new THREE.Group(), body = new THREE.Group(), holder = new THREE.Group();
      const stem = mesh(geo.stem, metals.steel), foot = mesh(geo.foot, metals.brass), cup = mesh(geo.cup, metals.ink), band = mesh(geo.band, metals.brass, false), smoke = mesh(geo.ball, metals.smoke);
      band.position.y = -0.8;
      smoke.visible = false;
      body.add(cup, band, smoke);
      root.add(stem, foot, body);
      // 盤に映すのは、台座と受け皿と暗い球だけ。底の輪まで映すと、下に置く名前と重なる
      const twin = mirror.add(root), [twinStem, twinFoot, twinBody] = twin.children, [twinCup, twinBand, twinSmoke] = twinBody.children;
      twinBand.visible = false;
      const shell = mesh(geo.ball, shellMat, false);
      shell.renderOrder = 20;
      holder.scale.setScalar(MODEL_SCALE);
      holder.position.y = MODEL_Y;
      body.add(holder, shell);
      const halo = new THREE.Mesh(geo.halo, new THREE.MeshBasicMaterial({ color: 0xf5b433, transparent: true, opacity: 0, depthWrite: false }));
      halo.position.y = 0.016;
      halo.renderOrder = 1;
      root.add(halo);
      scene.add(root);
      const center = new THREE.Vector3();
      let crane: THREE.Object3D | null = null, dark = false;
      return {
        center,
        setModel(model) { holder.clear(); if (model) holder.add(model); crane = model?.getObjectByName('crane') ?? null; },
        setDark(next) {
          dark = next;
          smoke.visible = twinSmoke.visible = dark;
          cup.visible = band.visible = shell.visible = holder.visible = twinCup.visible = !dark;
        },
        put(x, z, radius, lift, size) {
          root.visible = twin.visible = size > 0.01;
          if (!root.visible) return;
          const y = standing(radius) + lift;
          root.position.set(x, 0, z);
          root.scale.setScalar(size);
          body.position.y = y;
          body.scale.setScalar(radius);
          stem.scale.y = Math.max(0.01, y - radius * (dark ? 1 : 0.96));
          foot.scale.set(radius, 1, radius).multiplyScalar(1.1).setY(1);
          halo.scale.setScalar(radius * (0.86 + 0.14 * halo.material.opacity));
          for (const [a, b] of [[twin, root], [twinBody, body], [twinStem, stem], [twinFoot, foot]]) { a.position.copy(b.position); a.scale.copy(b.scale); }
          center.set(x, y * size, z);
        },
        glow(strength) { halo.material.opacity = Math.min(1, Math.max(0, strength)); halo.visible = strength > 0.01; },
        pose(turn, craneTurn) { holder.rotation.y = turn; if (crane) crane.rotation.y = craneTurn; },
      };
    },
    /** 同じ模型を何度も使えるように、読んだものを覚えておき、写しを渡す */
    async load(url) {
      let model = cache.get(url);
      if (!model) { model = read(url); cache.set(url, model); model.catch(() => cache.delete(url)); }
      return (await model).clone();
    },
  };
}
