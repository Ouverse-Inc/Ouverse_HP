/* ガラスの惑星: 殻・底の球・縁の光・中のモデル */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_SCALE, MODEL_Y, createModelMaterials, createShellMaterial } from './materials';
import { hash } from './sky';

/** 底の球の色（暗い所, 明るい所）。明るい星に順に当てる */
const SKINS = [['#8a5a2c', '#ffdba0'], ['#123a6b', '#9fd0f2'], ['#1c5a5e', '#d6efe2'], ['#6b2f38', '#f1b9a0'], ['#2b2f66', '#b9b6ee'], ['#4a5a24', '#e6e2a4']] as const;
/** 底の球は、モデルの地面より下だけを残す */
const CUT = Math.acos(-0.42);

/** タワークレーンの軸の位置（construction.py の cx, cy） */
const CRANE_PIVOT = new THREE.Vector3(0.48, 0, -0.5);

function valueNoise(x: number, y: number, s: number, wrap: number) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const h = (a: number, b: number) => hash(((a % wrap) + wrap) % wrap, b, s);
  return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
}

function skinTexture(seed: number, dark: string, light: string, banded: boolean): THREE.Texture {
  const W = 256, H = 128, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d')!, img = ctx.createImageData(W, H);
  const a = new THREE.Color(dark), b = new THREE.Color(light), mix = new THREE.Color();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let n = 0, amp = 0.5, freq = 6;
    for (let o = 0; o < 5; o++) { n += amp * valueNoise((i / W) * freq, (j / H) * freq * (banded ? 2.6 : 0.6), seed + o, freq); amp *= 0.5; freq *= 2; }
    mix.lerpColors(a, b, THREE.MathUtils.clamp((n - 0.25) * 1.9, 0, 1)).convertLinearToSRGB();
    img.data.set([255 * mix.r, 255 * mix.g, 255 * mix.b, 255], (j * W + i) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

const rimMaterial = (color: string, strength: number) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide, uniforms: { c: { value: new THREE.Color(color) } },
  vertexShader: 'varying vec3 n, v; void main() { vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
  fragmentShader: `uniform vec3 c; varying vec3 n, v; void main() { float f = pow(max(0., dot(-n, v)), 3.4); gl_FragColor = vec4(c * f * ${strength.toFixed(2)}, f); }`,
});

export interface Planet {
  group: THREE.Group;
  /** 触れたときに出る金の輪 */
  halo: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  setModel(model: THREE.Object3D): void;
  /** モデルの向きと、クレーンの首振り */
  pose(turn: number, craneTurn: number): void;
}

export interface PlanetFactory {
  create(lit: boolean): Planet;
  load(url: string, lit: boolean): Promise<THREE.Object3D>;
}

export function createPlanetFactory(env: THREE.Texture): PlanetFactory {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const materials = { lit: createModelMaterials(env, false), dim: createModelMaterials(env, true) };
  const sphere = new THREE.SphereGeometry(1, 48, 32);
  const bowl = new THREE.SphereGeometry(1, 64, 40, 0, Math.PI * 2, CUT, Math.PI - CUT);
  const shell = createShellMaterial(env);
  const haloGeo = new THREE.RingGeometry(1.5, 1.62, 64).rotateX(-Math.PI / 2);
  const dimBowl = new THREE.MeshStandardMaterial({ color: 0x3c4f6e, roughness: 0.85 });
  const dimRim = rimMaterial('#5f7ba6', 0.45);
  let skinned = 0;

  return {
    create(lit) {
      const group = new THREE.Group(), holder = new THREE.Group();
      holder.scale.setScalar(MODEL_SCALE);
      holder.position.y = MODEL_Y;
      const n = skinned, [dark, light] = SKINS[n % SKINS.length];
      if (lit) skinned++;
      const base = new THREE.Mesh(bowl, lit ? new THREE.MeshStandardMaterial({ map: skinTexture(n + 1, dark, light, n % 2 === 1), roughness: 0.85 }) : dimBowl);
      const glass = new THREE.Mesh(sphere, shell);
      glass.renderOrder = 9;
      const rim = new THREE.Mesh(sphere, lit ? rimMaterial(light, 0.8) : dimRim);
      rim.scale.setScalar(1.16);
      const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: 0xffd67a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      group.add(base, holder, glass, rim, halo);
      let crane: THREE.Object3D | null = null;
      return {
        group, halo,
        setModel(model) { holder.clear(); holder.add(model); crane = model.getObjectByName('crane') ?? null; },
        pose(turn, craneTurn) { holder.rotation.y = turn; if (crane) crane.rotation.y = craneTurn; },
      };
    },
    async load(url, lit) {
      const { scene } = await loader.loadAsync(url);
      (lit ? materials.lit : materials.dim).apply(scene);
      // 動く部品（名前に crane の付くもの）を、軸の位置のグループにまとめる
      scene.updateMatrixWorld(true);
      const parts: THREE.Object3D[] = [];
      scene.traverse((o) => { if (o instanceof THREE.Mesh && (o.name.includes('crane') || o.parent?.name.includes('crane'))) parts.push(o); });
      if (parts.length) {
        const crane = new THREE.Group();
        crane.name = 'crane';
        crane.position.copy(CRANE_PIVOT);
        scene.add(crane);
        crane.updateMatrixWorld(true);
        parts.forEach((p) => crane.attach(p));
      }
      return scene;
    },
  };
}
