/* DX マップのモデルの材質。24 体とも、Blender の台本（design-proposals/_tools/dxmap-models/）で付けた材質の名前から、
   ここの材質に置き換える。やや半透明で、正面は透け、縁ほど濃く光る。 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function bakeEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  return env;
}

export function translucent(color: THREE.ColorRepresentation, opacity: number, env: THREE.Texture, extra: THREE.MeshPhysicalMaterialParameters = {}): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color, transparent: true, roughness: 0.35, metalness: 0.05, clearcoat: 0.5,
    envMap: env, envMapIntensity: 0.22, side: THREE.DoubleSide, ...extra,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOp = { value: opacity };
    shader.fragmentShader = `uniform float uOp;\n${shader.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.);
      gl_FragColor.a = mix(uOp, 1., fr * .8);
      gl_FragColor.rgb += vec3(.3, .55, 1.) * fr * .3;`)}`;
  };
  mat.customProgramCacheKey = () => 'dxmap-translucent';
  return mat;
}

interface Recipe {
  color: number;
  opacity: number;
  /** 描く順。奥の面（床・壁）から先に描き、ガラスと網を最後にする */
  order: number;
  extra?: THREE.MeshPhysicalMaterialParameters;
}

/** 材質の名前 → 作り方。名前は kit.py の MATERIALS と同じ */
const RECIPES = {
  ground: { color: 0x14233d, opacity: 0.78, order: 1, extra: { roughness: 0.9, clearcoat: 0.1, envMapIntensity: 0.12 } },
  concrete: { color: 0x5d7396, opacity: 0.42, order: 2 },
  steel: { color: 0x9fb4d2, opacity: 0.7, order: 3, extra: { metalness: 0.75, roughness: 0.28, envMapIntensity: 0.6 } },
  rebar: { color: 0x9a5f38, opacity: 0.85, order: 3, extra: { metalness: 0.5 } },
  dark: { color: 0x16243c, opacity: 0.82, order: 3, extra: { metalness: 0.4 } },
  yellow: { color: 0xe08a10, opacity: 0.8, order: 4, extra: { envMapIntensity: 0.3 } },
  plank: { color: 0x8a6238, opacity: 0.75, order: 4 },
  white: { color: 0x8ea3c2, opacity: 0.6, order: 4 },
  blue: { color: 0x1f4fd0, opacity: 0.7, order: 4, extra: { emissive: 0x2453d6, emissiveIntensity: 0.2 } },
  orange: { color: 0xd9531a, opacity: 0.9, order: 4 },
  green: { color: 0x2f8a62, opacity: 0.78, order: 4 },
  red: { color: 0xb8362f, opacity: 0.8, order: 4 },
  cream: { color: 0xc4a878, opacity: 0.72, order: 4 },
  water: { color: 0x2a86cf, opacity: 0.4, order: 5, extra: { roughness: 0.08, envMapIntensity: 0.7, depthWrite: false } },
  glass: { color: 0x2f6fe0, opacity: 0.2, order: 6, extra: { roughness: 0.05, envMapIntensity: 0.8, depthWrite: false } },
  mesh: { color: 0x3f86e8, opacity: 0.12, order: 7, extra: { depthWrite: false } },
} satisfies Record<string, Recipe>;

type MaterialName = keyof typeof RECIPES | 'light';

export interface ModelMaterials {
  apply(root: THREE.Object3D): void;
  dispose(): void;
}

/** dim: 中身の無い業種。同じ質感のまま、色を暗くする */
export function createModelMaterials(env: THREE.Texture, dim: boolean): ModelMaterials {
  const shade = dim ? 0.5 : 1;
  const tint = (hex: number) => new THREE.Color(hex).multiplyScalar(shade);
  const mats = new Map<MaterialName, { mat: THREE.Material; order: number }>();
  for (const [name, r] of Object.entries(RECIPES) as [keyof typeof RECIPES, Recipe][]) {
    const extra = { ...r.extra, envMapIntensity: (r.extra?.envMapIntensity ?? 0.22) * shade };
    mats.set(name, { mat: translucent(tint(r.color), r.opacity, env, extra), order: r.order });
  }
  mats.set('light', { mat: new THREE.MeshBasicMaterial({ color: tint(0xffdf98) }), order: 3 });
  return {
    apply(root) {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const name = (o.material as THREE.Material).name as MaterialName;
        const found = mats.get(name);
        if (!found) throw new Error(`DX マップのモデルに、知らない材質「${name}」があります`);
        (o.material as THREE.Material).dispose();
        o.material = found.mat;
        o.renderOrder = found.order;
      });
    },
    dispose() { mats.forEach(({ mat }) => mat.dispose()); },
  };
}

/** 惑星のガラスの殻 */
export function createShellMaterial(env: THREE.Texture): THREE.Material {
  return translucent(0x0d1d38, 0.06, env, { roughness: 0.04, clearcoat: 1, envMapIntensity: 0.5, depthWrite: false, side: THREE.FrontSide });
}

/** モデルの置き方。kit.py の「大きさの枠」の検査も同じ値で計算する */
export const MODEL_SCALE = 0.6;
export const MODEL_Y = -0.4;
