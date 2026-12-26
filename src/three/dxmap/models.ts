/* 球に入れる模型。書き出すとき（design-proposals/_tools/dxmap-models/bake.mjs）に「不透明・半透明・ガラス」の 3 枚へまとめ、
   頂点に色の番号（palette.ts の順）を持たせ、gzip で縮めてある（*.glbz） */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { KINDS, PALETTE, type Kind } from './palette';
import { LAYER } from './studio';
import { TOUCH } from './score';

/** fit: 球の内側いっぱいに入る倍率と、床を球の中心から沈める深さ（球の半径を 1 として） */
export interface Model { root: THREE.Object3D; fit: { scale: number; sink: number } }

const colors = PALETTE.map((p) => new THREE.Color(p.color).multiplyScalar(p.glow ? 1.7 : 1));
/** ざらつき・金属・濃さ・自分で光るか */
const traits = PALETTE.map((p) => new THREE.Vector4(p.rough, p.metal, p.opacity, p.glow ? 1 : 0));
const ORDER: Record<Kind, number> = { solid: 2, veil: 4, clear: 8 };

/** 頂点の番号から、色と質感を引く材質。kind: 不透明 / 半透明 / ガラスと網 */
function material(kind: Kind, lift: { value: number }, floor: { value: number }) {
  const see = kind !== 'solid', m = new THREE.MeshPhysicalMaterial({ clearcoat: 0.35, envMapIntensity: 0.8, transparent: see, depthWrite: kind !== 'clear' });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTone: { value: colors }, uTrait: { value: traits }, uLift: lift, uFloor: floor });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 color; uniform vec3 uTone[${PALETTE.length}]; uniform vec4 uTrait[${PALETTE.length}]; flat varying vec3 vTone; flat varying vec4 vTrait; varying float vWy;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nint tone = int(color.r * 255. + .5); vTone = uTone[tone]; vTrait = uTrait[tone];')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = `uniform float uLift, uFloor; flat varying vec3 vTone; flat varying vec4 vTrait; varying float vWy;\n${s.fragmentShader}`
      // 床だけを暗くして、模型の色を引き立てる
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vTone * mix(vec3(1.), vec3(.17, .23, .35), smoothstep(.012, .004, vWy - uFloor));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vTrait.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vTrait.y;')
      .replace('#include <opaque_fragment>', `
        vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix);
        outgoingLight = min(outgoingLight, vec3(1.35)) + diffuseColor.rgb * uLift * (.62 + .38 * wn.y + .18 * wn.z);
        // 白い所は、にじむ手前（明るさ 1）でゆるやかに止める。触れた球だけは少し光らせる
        float lum = dot(outgoingLight, vec3(.2126, .7152, .0722)), top = .32 + max(uLift - .3, 0.) * .5;
        if (lum > .66) outgoingLight *= (.66 + top * (1. - exp((.66 - lum) / top))) / lum;
        outgoingLight = mix(outgoingLight, vTone, vTrait.w);
        #include <opaque_fragment>
        ${see ? 'float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); gl_FragColor.a = mix(vTrait.z, 1., fr * .8);' : ''}`);
  };
  m.customProgramCacheKey = () => `dxmap-model-${see}`;
  return m;
}

/** 1 つの球の中身。模型を差し替えても、材質と明るさは同じ物を使う */
export class Holder {
  readonly group = new THREE.Group();
  private readonly turn = new THREE.Group();
  private readonly lift = { value: TOUCH.lift[0] };
  private readonly floor = { value: 0 };
  private readonly materials: Record<Kind, THREE.Material>;
  private readonly solids: THREE.Object3D[] = [];
  private crane: THREE.Object3D | null = null;
  private sink = 0.44;
  private casting = true;
  constructor(world: THREE.Group) {
    this.materials = { solid: material('solid', this.lift, this.floor), veil: material('veil', this.lift, this.floor), clear: material('clear', this.lift, this.floor) };
    this.group.add(this.turn);
    this.group.visible = false;
    world.add(this.group);
  }
  /** 材質を付ける。シェーダーの用意は、このあとに行う */
  dress({ root }: Model) {
    root.traverse((o) => {
      o.layers.set(LAYER.models);
      if (!(o instanceof THREE.Mesh)) return;
      const kind = KINDS.find((k) => (o.material as THREE.Material).name === k) ?? 'solid';
      o.material = this.materials[kind];
      o.renderOrder = ORDER[kind];
      o.castShadow = kind === 'solid';
      o.receiveShadow = true;
    });
  }
  set(model: Model | null) {
    this.turn.clear();
    this.solids.length = 0;
    this.crane = model?.root.getObjectByName('crane') ?? null;
    if (!model) return;
    this.sink = model.fit.sink;
    this.turn.scale.setScalar(model.fit.scale);
    this.turn.position.y = -this.sink;
    this.turn.add(model.root);
    model.root.traverse((o) => { if (o instanceof THREE.Mesh && o.material === this.materials.solid) this.solids.push(o); });
    this.casting = true;
  }
  put(x: number, y: number, z: number, radius: number, turn: number, craneTurn: number, light: number, cast: boolean) {
    this.group.visible = true;
    this.group.position.set(x, y, z);
    this.group.scale.setScalar(radius);
    this.turn.rotation.y = turn;
    if (this.crane) this.crane.rotation.y = craneTurn;
    this.lift.value = light;
    this.floor.value = y - this.sink * radius;
    if (cast !== this.casting) { this.casting = cast; for (const o of this.solids) o.castShadow = cast; }
  }
  hide() { this.group.visible = false; }
  dispose() { for (const m of Object.values(this.materials)) m.dispose(); }
}

/** 模型を読む。同じ模型を何度も使えるように、読んだ物を覚えておき、写しを渡す */
export function createLoader(signal: AbortSignal) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), cache = new Map<string, Promise<Model>>();
  async function read(url: string): Promise<Model> {
    const answer = await fetch(url, { signal });
    if (!answer.ok) throw new Error(`模型を読めません（${answer.status}）`);
    let data = await answer.arrayBuffer();
    const [a, b] = new Uint8Array(data, 0, 2);
    // 配信側がすでに戻していたら、そのまま使う
    if (a === 0x1f && b === 0x8b) data = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const { scene } = await loader.parseAsync(data, '');
    let fit: Model['fit'] | undefined;
    scene.traverse((o) => { fit ??= o.userData.fit as Model['fit'] | undefined; });
    return { root: scene, fit: fit ?? { scale: 0.6, sink: 0.42 } };
  }
  return {
    async load(url: string): Promise<Model> {
      let model = cache.get(url);
      if (!model) { model = read(url); cache.set(url, model); model.catch(() => cache.delete(url)); }
      const { root, fit } = await model;
      return { root: root.clone(), fit };
    },
    /** 読んだ形を捨てる */
    dispose() { for (const m of cache.values()) m.then(({ root }) => root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }), () => { /* 読めなかった物 */ }); },
  };
}
