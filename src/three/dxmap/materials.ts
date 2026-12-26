/* 惑星儀の材質。モデルは、Blender の台本（design-proposals/_tools/dxmap-models/）で付けた材質の名前から、
   ここの材質に置き換える。やや半透明で、正面は透け、縁ほど濃い。光は studio.ts */

import * as THREE from 'three';

const OPAQUE = '#include <opaque_fragment>';
/** 視線に対する縁の度合い（正面 0・縁 1） */
const FRESNEL = 'float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), ';

interface Recipe extends THREE.MeshPhysicalMaterialParameters { color: number; opacity: number }

function tinted({ opacity, ...params }: Recipe): THREE.MeshPhysicalMaterial {
  const clear = opacity < 1;
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0.05, clearcoat: 0.4, transparent: clear, ...params });
  if (clear) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uOp = { value: opacity };
      shader.fragmentShader = `uniform float uOp;\n${shader.fragmentShader.replace(OPAQUE, `${OPAQUE}
        ${FRESNEL}2.);
        gl_FragColor.a = mix(uOp, 1., fr * .8);`)}`;
    };
    mat.customProgramCacheKey = () => 'dxmap-tinted';
  }
  return mat;
}

/** 材質の名前 → 作り方。名前は kit.py の MATERIALS と同じ */
const RECIPES = {
  ground: { color: 0x1b2c49, opacity: 1, roughness: 0.7 },
  concrete: { color: 0x8c9ab0, opacity: 0.72 },
  steel: { color: 0xa9bad3, opacity: 0.95, metalness: 0.8, roughness: 0.3 },
  rebar: { color: 0x9a5f38, opacity: 1 },
  dark: { color: 0x17233a, opacity: 1, metalness: 0.4 },
  yellow: { color: 0xe39a1c, opacity: 1 },
  plank: { color: 0x8a6238, opacity: 1 },
  white: { color: 0xd3dcea, opacity: 0.92 },
  blue: { color: 0x2453d6, opacity: 0.95 },
  orange: { color: 0xd9531a, opacity: 1 },
  green: { color: 0x2f8f66, opacity: 1 },
  red: { color: 0xb5352c, opacity: 1 },
  cream: { color: 0xc9b088, opacity: 1 },
  water: { color: 0x2f86cf, opacity: 0.6, roughness: 0.06 },
  glass: { color: 0x2f66d8, opacity: 0.34, roughness: 0.05, depthWrite: false },
  mesh: { color: 0x4a7fd6, opacity: 0.2, depthWrite: false },
} satisfies Record<string, Recipe>;

type MaterialName = keyof typeof RECIPES | 'light';

export interface ModelMaterials {
  apply(root: THREE.Object3D): void;
  dispose(): void;
}

export function createModelMaterials(): ModelMaterials {
  const mats = new Map<MaterialName, THREE.Material>();
  for (const [name, r] of Object.entries(RECIPES) as [keyof typeof RECIPES, Recipe][]) mats.set(name, tinted(r));
  mats.set('light', new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd48a).multiplyScalar(1.6) }));
  return {
    apply(root) {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const name = (o.material as THREE.Material).name as MaterialName, mat = mats.get(name);
        if (!mat) throw new Error(`DX マップのモデルに、知らない材質「${name}」があります`);
        (o.material as THREE.Material).dispose();
        o.material = mat;
        // 透けないもの → 半透明 → ガラスと網の順に描く
        o.renderOrder = !mat.transparent ? 2 : mat.depthWrite ? 4 : 8;
        o.castShadow = !mat.transparent;
        o.receiveShadow = true;
      });
    },
    dispose() { mats.forEach((m) => m.dispose()); },
  };
}

/** 惑星のガラスの殻。正面は透けて中の模型が見え、縁と、強い写り込みだけが残る */
export function createShellMaterial(): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x9db8e8, transparent: true, roughness: 0.03, metalness: 0, clearcoat: 1, depthWrite: false });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(OPAQUE, `${OPAQUE}
      ${FRESNEL}3.2);
      float lum = dot(gl_FragColor.rgb, vec3(.33));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.42, .64, 1.) * .7, fr * .5);
      gl_FragColor.a = clamp(fr * .62 + smoothstep(1., 3.2, lum) * .6, 0., 1.);`);
  };
  mat.customProgramCacheKey = () => 'dxmap-shell';
  return mat;
}

/** 計器の金属と、選べない業種の暗い球 */
export function createMetals() {
  return {
    /** 中心の金の球 */
    gold: new THREE.MeshStandardMaterial({ color: 0xffb629, metalness: 0.92, roughness: 0.24 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb98a3e, metalness: 1, roughness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x93a4bd, metalness: 1, roughness: 0.32 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x0b1830, metalness: 0.6, roughness: 0.45 }),
    smoke: new THREE.MeshPhysicalMaterial({ color: 0x1d2a40, roughness: 0.24, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  };
}
export type Metals = ReturnType<typeof createMetals>;

/** 模型の地面の高さ（球の半径を 1 として）。kit.py の「大きさの枠」の検査も同じ値で計算する */
export const MODEL_SCALE = 0.6;
export const MODEL_Y = -0.4;
