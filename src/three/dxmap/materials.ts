/* 惑星儀の材質。モデルは、Blender の台本（design-proposals/_tools/dxmap-models/）で付けた材質の名前から、
   ここの材質に置き換える。光は studio.ts、ガラスは glass.ts */

import * as THREE from 'three';

interface Recipe extends THREE.MeshPhysicalMaterialParameters { color: number; opacity: number }

/** 材質の名前 → 作り方。名前は kit.py の MATERIALS と同じ。opacity が 1 より小さいものは、正面が透け、縁ほど濃い */
const RECIPES = {
  ground: { color: 0x22375a, opacity: 1, roughness: 0.7 },
  concrete: { color: 0x93a2b8, opacity: 0.8 },
  steel: { color: 0xb4c4dc, opacity: 0.96, metalness: 0.55, roughness: 0.34 },
  rebar: { color: 0xa9683d, opacity: 1 },
  dark: { color: 0x1b2943, opacity: 1, metalness: 0.3 },
  yellow: { color: 0xf0a51c, opacity: 1 },
  plank: { color: 0xa0713f, opacity: 1 },
  white: { color: 0xe4ebf6, opacity: 0.96 },
  blue: { color: 0x2a5ce6, opacity: 0.97 },
  orange: { color: 0xe25a1e, opacity: 1 },
  green: { color: 0x3f8a68, opacity: 1 },
  red: { color: 0xc24632, opacity: 1 },
  cream: { color: 0xeedcb8, opacity: 1 },
  water: { color: 0x3f8fd8, opacity: 0.82 },
  glass: { color: 0x3a74e8, opacity: 0.42, roughness: 0.05, depthWrite: false },
  mesh: { color: 0x5a90ea, opacity: 0.26, depthWrite: false },
} satisfies Record<string, Recipe>;
type MaterialName = keyof typeof RECIPES | 'light';
/** 少し透けるが、影は落とすもの */
const SOLID: readonly MaterialName[] = ['white', 'blue', 'steel'];

/** 1 つの球の模型の材質 */
export interface ModelMaterials {
  /** 模型の明るさの底上げ。触れると上げ、ほかの球に触れている間は下げる */
  lift: { value: number };
  /** 床の高さ（世界座標）。床だけを暗くして、模型の色を引き立てる */
  floor: { value: number };
  apply(root: THREE.Object3D): void;
  dispose(): void;
}

export function createModelMaterials(): ModelMaterials {
  const lift = { value: 0.3 }, floor = { value: -99 }, mats = new Map<MaterialName, THREE.Material>();
  const make = ({ opacity, ...params }: Recipe) => {
    const clear = opacity < 1, mat = new THREE.MeshPhysicalMaterial({ transparent: clear, roughness: 0.42, metalness: 0.03, clearcoat: 0.35, ...params });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uOp: { value: opacity }, uLift: lift, uFloor: floor });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.)).y;');
      s.fragmentShader = `uniform float uOp, uLift, uFloor; varying float vWy;\n${s.fragmentShader}`
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.), vec3(.17, .23, .35), smoothstep(.012, .004, vWy - uFloor));')
        .replace('#include <opaque_fragment>', `
          vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix);
          outgoingLight += diffuseColor.rgb * uLift * (.62 + .38 * wn.y + .18 * wn.z);
          outgoingLight = min(outgoingLight, vec3(1.04)); // 白い模型がにじんで、球の外まで光らないようにする
          #include <opaque_fragment>
          ${clear ? 'float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); gl_FragColor.a = mix(uOp, 1., fr * .8);' : ''}`);
    };
    mat.customProgramCacheKey = () => `dxmap-model-${clear}`;
    return mat;
  };
  for (const [name, r] of Object.entries(RECIPES) as [keyof typeof RECIPES, Recipe][]) mats.set(name, make(r));
  mats.set('light', new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd48a).multiplyScalar(1.7) }));
  return {
    lift, floor,
    apply(root) {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const name = (o.material as THREE.Material).name as MaterialName, mat = mats.get(name);
        if (!mat) throw new Error(`DX マップのモデルに、知らない材質「${name}」があります`);
        o.material = mat;
        // 透けないもの → 半透明 → ガラスと網の順に描く
        o.renderOrder = !mat.transparent ? 2 : mat.depthWrite ? 4 : 8;
        o.castShadow = !mat.transparent || SOLID.includes(name);
        o.receiveShadow = true;
      });
    },
    dispose() { mats.forEach((m) => m.dispose()); },
  };
}

/** 計器の金属と、画面の無い業務の暗い球 */
export function createMetals() {
  return {
    /** 中心の金の球。まわりの球と盤を写した絵を、起動のときに envMap に入れる */
    gold: new THREE.MeshStandardMaterial({ color: 0xff9d12, metalness: 0.95, roughness: 0.15, envMapIntensity: 1.35 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb98a3e, metalness: 1, roughness: 0.38 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x93a4bd, metalness: 1, roughness: 0.32 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x0b1830, metalness: 0.6, roughness: 0.45 }),
    smoke: new THREE.MeshPhysicalMaterial({ color: 0x2b3d5c, roughness: 0.24, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  };
}
export type Metals = ReturnType<typeof createMetals>;

/** 模型が球の内側いっぱいに入る倍率と、床を球の中心から沈める深さ（球の半径を 1 として） */
export function fitInBall(model: THREE.Object3D): { scale: number; sink: number } {
  // 高さを細かく区切り、区切りごとの一番外の点だけを残す
  const BINS = 96, TOP = 3, rim = new Float32Array(BINS).fill(-1), v = new THREE.Vector3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < at.count; k++) {
      v.fromBufferAttribute(at, k).applyMatrix4(o.matrixWorld);
      const bin = Math.min(BINS - 1, Math.max(0, Math.ceil((v.y / TOP) * BINS)));
      rim[bin] = Math.max(rim[bin], Math.hypot(v.x, v.z));
    }
  });
  let best = { score: 0, scale: 0.6, sink: 0.42 };
  for (let sink = 0.3; sink <= 0.56; sink += 0.02) {
    let scale = 1;
    for (let i = 0; i < BINS; i++) {
      if (rim[i] < 0) continue;
      const y = (i / BINS) * TOP, a = rim[i] ** 2 + y ** 2, b = -2 * y * sink, c = sink ** 2 - 0.955 ** 2;
      if (a > 1e-6) scale = Math.min(scale, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a));
    }
    const score = scale - Math.abs(sink - 0.44) * 0.12;
    if (score > best.score) best = { score, scale, sink };
  }
  return best;
}
