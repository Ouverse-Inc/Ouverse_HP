/* 材料・形の共通セット（createKit）、環境光、ガラス越しの方眼、台座、シーンの共通部品 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { archGeometry, blobTexture, gearGeometry, roundedCone, roundedCylinder } from './geometry';
import { PI, damp, smoothE } from './motion';
import type { StageInput } from './types';

type Vec3 = [number, number, number];

/* ---------- 環境光: 横長の柔らかい光 2 枚だけのスタジオ ----------
   上は明るい灰白、下は青みの灰。右上の手前に主の光、左奥の低い位置に縁の光。
   金属やガラスに映るハイライトが「1 つの面光源と縁の光」にまとまる */
interface EnvOptions { top?: Vec3; hor?: Vec3; low?: Vec3; key?: number; rim?: number; size?: number }

function studioEnv(pm: THREE.PMREMGenerator, { top = [0.88, 0.90, 0.94], hor = [0.72, 0.75, 0.80], low = [0.42, 0.46, 0.53], key = 3.6, rim = 2.4, size = 256 }: EnvOptions = {}) {
  const scene = new THREE.Scene();
  const domeGeo = new THREE.SphereGeometry(20, 48, 24);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    uniforms: { uTop: { value: new THREE.Vector3(...top) }, uHor: { value: new THREE.Vector3(...hor) }, uLow: { value: new THREE.Vector3(...low) } },
    fragmentShader: `uniform vec3 uTop, uHor, uLow; varying vec3 vP; void main(){
      float y = normalize(vP).y;
      vec3 c = y >= 0.0 ? mix(uHor, uTop, pow(y, 0.7)) : mix(uHor, uLow, pow(-y, 0.42));
      gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(domeGeo, domeMat));
  // 光の板の縁をやわらかくする模様（横方向・縦方向とも端に向かって 0 になる）
  const W = 256, H = 64, data = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = Math.abs(x / (W - 1) * 2 - 1), v = Math.abs(y / (H - 1) * 2 - 1);
    const f = (1 - smoothE(0.55, 1, u)) * (1 - smoothE(0.25, 1, v));
    const i = (y * W + x) * 4; data[i] = data[i + 1] = data[i + 2] = Math.round(f * 255); data[i + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, W, H); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const mats: THREE.Material[] = [];
  const strip = (w: number, h: number, k: number, pos: Vec3) => {
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(k, k, k), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const o = new THREE.Mesh(planeGeo, mat); o.scale.set(w, h, 1); o.position.set(...pos); o.lookAt(0, 0, 0);
    scene.add(o); mats.push(mat);
  };
  // 主の光はヒーローの太陽（DirectionalLight）と同じ向きに置き、金の球のハイライトを 1 つにまとめる
  strip(18, 7, key, [4.2, 12.6, 6.8]);   // 主の光（右上・手前）
  strip(14, 1.8, rim, [-9.5, 2.4, -8]);  // 縁の光（左奥・低い）
  const env = pm.fromScene(scene, 0.035, 0.1, 100, { size }).texture;
  domeGeo.dispose(); domeMat.dispose(); planeGeo.dispose(); tex.dispose(); mats.forEach((mm) => mm.dispose());
  return env;
}

/* ---------- 材料と形の共通セット ---------- */
export interface GlassSet { glass: THREE.Material; glassBlue: THREE.Material; frost: THREE.Material }
export interface Materials extends GlassSet {
  porcelain: THREE.MeshPhysicalMaterial;
  tick: THREE.MeshPhysicalMaterial;
  navy: THREE.MeshPhysicalMaterial;
  cobalt: THREE.MeshPhysicalMaterial;
  metal: THREE.MeshStandardMaterial;
  gold: THREE.MeshPhysicalMaterial;
  blob: THREE.MeshBasicMaterial;
}
export interface Geoms {
  rbox(w: number, h: number, d: number, r?: number): THREE.BufferGeometry;
  sphere(r: number): THREE.BufferGeometry;
  cyl(r: number, h: number, b?: number): THREE.BufferGeometry;
  cone(r: number, h: number, b?: number): THREE.BufferGeometry;
  torus(R: number, t: number): THREE.BufferGeometry;
  arch(R: number, r: number, d: number, legs?: number): THREE.BufferGeometry;
  gear(R: number, n: number, td: number, t: number, hole: number): THREE.BufferGeometry;
  plane: THREE.BufferGeometry;
  quad: THREE.BufferGeometry;
}
export interface Kit {
  env: THREE.Texture;
  m: Materials;
  g: Geoms;
  low: boolean;
  /** 本物のガラス（transmission）を使う */
  transmission: boolean;
  /** dpr 3 のスマホで、ヒーローだけに使う本物のガラス */
  heroGlass: GlassSet | null;
  shadowHero: number;
  shadowSmall: number;
  /** 共通の形・材料・模様か（シーンを片付けるときに残すもの） */
  isShared(x: object): boolean;
  /** 環境光を焼く（まだなら）。createStage のあと、別のタスクで呼ぶ（kit.env を読んだときも焼く） */
  prepareEnv(): void;
  /** 金の材料（と、その環境光）を用意する。まだなら焼く。prepareEnv のあと、さらに別のタスクで呼ぶ */
  prepareGold(): void;
  /** 共通の形と材料をすべて解放する */
  dispose(): void;
}

export function createKit(renderer: THREE.WebGLRenderer, { low = false, transmission = true, heroTransmission = false } = {}): Kit {
  // 2 つの環境光を 1 つの PMREMGenerator で焼く（ぼかしのシェーダーを 1 回だけ準備する）。
  // 焼くのは初めて使うとき（または prepareEnv / prepareGold）。レンダラーを作るタスク・2 枚目を焼くタスクと分け、主スレッドを長く止めない
  let pm: THREE.PMREMGenerator | null = new THREE.PMREMGenerator(renderer);
  let env: THREE.Texture | null = null;
  const prepareEnv = () => (env ??= studioEnv(pm!));

  const owned = new Set<{ dispose(): void }>();
  const keep = <T extends { dispose(): void }>(x: T) => { owned.add(x); return x; };

  /* 金（AI の象徴）: 樹脂に見えないよう、金属の値に寄せる。映り込みは環境光を 0.8 倍。
     金だけは明暗の差が大きい環境を映す（上は明るく、下は暗い）。磨いた金属に見えるように。小さな球なので 128px で足りる。
     この環境光は、初めて金を使うとき（または prepareGold）に焼く。2 枚を同じタスクで焼くと主スレッドが長く止まるため */
  let goldEnv: THREE.Texture | null = null;
  let gold: THREE.MeshPhysicalMaterial | null = null;
  const prepareGold = () => {
    if (gold) return gold;
    prepareEnv();
    goldEnv = studioEnv(pm!, { top: [1.75, 1.7, 1.62], hor: [0.78, 0.76, 0.74], low: [0.12, 0.13, 0.16], key: 4.6, rim: 3.0, size: 128 });
    pm!.dispose(); pm = null;
    gold = keep(new THREE.MeshPhysicalMaterial({ color: '#E6B24A', metalness: 0.95, roughness: 0.2, envMap: goldEnv, envMapIntensity: 0.8, dithering: true }));
    return gold;
  };

  const phys = (o: THREE.MeshPhysicalMaterialParameters) => keep(new THREE.MeshPhysicalMaterial({ metalness: 0, dithering: true, ...o }));
  /* 本物のガラス（transmission）。厚み .55・屈折率 1.34: 後ろの紺の板が下の方で暗い帯に映り込まないよう、控えめに曲げる */
  const realGlass = (o: THREE.MeshPhysicalMaterialParameters = {}) => phys({ color: '#FFFFFF', roughness: 0.04, transmission: 1, thickness: 0.55, ior: 1.34, specularIntensity: 1, clearcoat: 0.7, clearcoatRoughness: 0.05, attenuationColor: '#D6E1F3', attenuationDistance: 2.4, ...o });
  /* スマホ用の軽いガラス: 中心はほぼ透明で、縁（視線に対して斜めの面）とハイライトだけを明るく不透明にする */
  const liteGlass = (o: THREE.MeshPhysicalMaterialParameters = {}) => {
    const mat = phys({ color: '#EEF3FB', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.22, depthWrite: false, ...o });
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        float fres = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.4);
        float spec = clamp(dot(totalSpecular, vec3(0.3, 0.59, 0.11)) * 1.3, 0.0, 1.0);
        outgoingLight += vec3(0.88, 0.93, 1.0) * fres * 0.4;
        diffuseColor.a = clamp(diffuseColor.a + fres * 0.66 + spec, 0.0, 0.96);
        #include <opaque_fragment>`);
    };
    mat.customProgramCacheKey = () => 'liteGlass';
    return mat;
  };
  type Make = (o: THREE.MeshPhysicalMaterialParameters, lite: THREE.MeshPhysicalMaterialParameters) => THREE.Material;
  const glass: Make = (o, lite) => (transmission ? realGlass(o) : liteGlass(lite));
  const glassSet = (make: Make): GlassSet => ({
    glass: make({}, { color: '#EEF3FB', opacity: 0.22 }),
    glassBlue: make({ attenuationColor: '#7E9FDA', attenuationDistance: 1.6, thickness: 0.45 }, { color: '#B9CCF0', opacity: 0.42 }),
    frost: make({ roughness: 0.3, attenuationColor: '#DCE5F3', attenuationDistance: 2.0, thickness: 0.45 }, { color: '#F1F4F9', opacity: 0.6, roughness: 0.3 }),
  });
  const blobMap = keep(blobTexture());
  const m: Materials = {
    porcelain: phys({ color: '#F1F3F7', roughness: 0.44, clearcoat: 0.5, clearcoatRoughness: 0.26 }),
    tick: phys({ color: '#CDD5E0', roughness: 0.5 }),
    navy: phys({ color: '#17375D', roughness: 0.34, clearcoat: 0.85, clearcoatRoughness: 0.14 }),
    cobalt: phys({ color: '#2A58DC', roughness: 0.28, clearcoat: 0.85, clearcoatRoughness: 0.12 }),
    metal: keep(new THREE.MeshStandardMaterial({ color: '#CBD3DE', metalness: 1, roughness: 0.28, dithering: true })),
    get gold() { return prepareGold(); },
    ...glassSet(glass),
    blob: keep(new THREE.MeshBasicMaterial({ color: '#0E2A4D', alphaMap: blobMap, transparent: true, opacity: 0.3, depthWrite: false })),
  };
  // スマホでも画素の細かい端末（dpr 3）では、ヒーローだけ本物のガラスにする（ほかの領域は軽いガラスのまま）
  const heroGlass = !transmission && heroTransmission ? glassSet((o) => realGlass(o)) : null;
  const seg = low ? 3 : 5, rs = low ? 32 : 56;
  const cache = new Map<string, THREE.BufferGeometry>();
  const memo = (k: string, f: () => THREE.BufferGeometry) => {
    let v = cache.get(k);
    if (!v) { v = f(); keep(v); cache.set(k, v); }
    return v;
  };
  const g: Geoms = {
    rbox: (w, h, d, r = 0.06) => memo(`rb${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, seg, r)),
    sphere: (r) => memo(`sp${r}`, () => new THREE.SphereGeometry(r, rs, Math.round(rs * 0.66))),
    cyl: (r, h, b = 0.04) => memo(`cy${r},${h},${b}`, () => roundedCylinder(r, h, b, rs)),
    cone: (r, h, b = 0.03) => memo(`co${r},${h},${b}`, () => roundedCone(r, h, b, rs)),
    torus: (R, t) => memo(`to${R},${t}`, () => new THREE.TorusGeometry(R, t, low ? 16 : 28, rs * 2)),
    arch: (R, r, d, legs = 0) => memo(`ar${R},${r},${d},${legs}`, () => archGeometry(R, r, d, legs)),
    gear: (R, n, td, t, hole) => memo(`ge${R},${n}`, () => gearGeometry(R, n, td, t, hole)),
    plane: memo('plane', () => new THREE.PlaneGeometry(1, 1)),
    quad: memo('quad', () => new THREE.PlaneGeometry(2, 2)),
  };
  return {
    get env() { return prepareEnv(); },
    m, g, low, transmission, heroGlass,
    shadowHero: low ? 512 : 1024, shadowSmall: 512,
    isShared: (x) => owned.has(x as { dispose(): void }) || (env !== null && x === env) || (goldEnv !== null && x === goldEnv),
    prepareEnv() { prepareEnv(); },
    prepareGold() { prepareGold(); },
    dispose() {
      owned.forEach((x) => x.dispose()); owned.clear(); cache.clear();
      env?.dispose(); goldEnv?.dispose(); pm?.dispose(); pm = null;
    },
  };
}

/** 材料が透けるか（ガラスは影を落とさない） */
const seeThrough = (mat: THREE.Material) => mat.transparent || ((mat as THREE.MeshPhysicalMaterial).transmission ?? 0) > 0;

/* ---------- ガラス越しにだけ見える方眼 ----------
   全画面の板を 1 枚置く。画面に描くときは捨て（discard）、three.js がガラスの裏側を
   別の画像に描くとき（transmission の描画）だけ方眼を描く。ガラスを通した所にだけ方眼が曲がって見える */
const REVEAL_V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const REVEAL_F = `
uniform float uReveal, uAspect, uCells; uniform vec3 uBg, uInk; varying vec2 vUv;
float gline(float x){ float w = fwidth(x); float d = abs(fract(x + 0.5) - 0.5); return 1.0 - smoothstep(0.0, w * 1.3, d); }
void main(){
  if (uReveal < 0.5) discard;
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y - 0.5) * uCells;
  float minor = max(gline(p.x), gline(p.y));
  float major = max(gline(p.x * 0.25), gline(p.y * 0.25));
  vec2 q = vUv - 0.5;
  vec3 col = uBg * (0.95 + 0.07 * exp(-dot(q, q) * 4.0));
  col = mix(col, uInk, minor * 0.2 + major * 0.34);
  gl_FragColor = vec4(col, 1.0);
}`;
export interface RevealUniforms {
  uReveal: { value: number };
  uAspect: { value: number };
  uCells: { value: number };
  uBg: { value: THREE.Color };
  uInk: { value: THREE.Color };
}
export function addReveal(kit: Kit, scene: THREE.Scene, { bg = '#EDF1F7', ink = '#2453D6', cells = 18 } = {}, enabled = kit.transmission) {
  if (!enabled) return null;
  const u: RevealUniforms = { uReveal: { value: 0 }, uAspect: { value: 1 }, uCells: { value: cells }, uBg: { value: new THREE.Color(bg) }, uInk: { value: new THREE.Color(ink) } };
  const mat = new THREE.ShaderMaterial({ uniforms: { ...u }, vertexShader: REVEAL_V, fragmentShader: REVEAL_F, depthTest: false, depthWrite: false });
  const mesh = new THREE.Mesh(kit.g.quad, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1000;
  mesh.onBeforeRender = (r) => {
    const v = r.getRenderTarget() ? 1 : 0;
    if (u.uReveal.value !== v) { u.uReveal.value = v; mat.uniformsNeedUpdate = true; }
  };
  scene.add(mesh);
  scene.userData.reveal = u;
  return u;
}
/** ステージが縦横比を渡すために読む */
export const getReveal = (scene: THREE.Scene): RevealUniforms | undefined => scene.userData.reveal;

/* ---------- シーンの共通部品 ---------- */
interface BaseOptions { shadow?: boolean; floor?: boolean; light?: Vec3; extent?: number; mapSize?: number; shadowOpacity?: number; env?: number; key?: number }
export function baseScene(kit: Kit, { shadow = true, floor: withFloor = true, light = [-3.4, 7.5, 4.4], extent = 3.2, mapSize = kit.shadowSmall, shadowOpacity = 0.14, env = 0.85, key = 2.2 }: BaseOptions = {}) {
  const scene = new THREE.Scene();
  scene.environment = kit.env;
  scene.environmentIntensity = env;
  const sun = new THREE.DirectionalLight(0xFFF7EE, key);
  sun.position.set(...light);
  if (shadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(mapSize, mapSize);
    const c = sun.shadow.camera; c.left = -extent; c.right = extent; c.top = extent; c.bottom = -extent; c.near = 0.5; c.far = 30;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
    if (withFloor) {
      const floor = new THREE.Mesh(kit.g.plane, new THREE.ShadowMaterial({ color: '#0E2A4D', opacity: shadowOpacity }));
      floor.rotation.x = -PI / 2; floor.scale.setScalar(40); floor.receiveShadow = true;
      scene.add(floor);
    }
  }
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xD3E0FF, 0.75); rim.position.set(4, 3, -5); scene.add(rim);
  return { scene, sun };
}

export interface RigState {
  azim: number; elev: number; radius: number; pad: number; target: THREE.Vector3;
  /** マウスによる回転 */
  pAz: number; pEl: number;
  /** シーンが足す回転（往復・分解図） */
  oAz: number; oEl: number;
  dist: number;
  /** 距離の倍率（分解図で部品が広がったときに引く） */
  zoom: number;
  /** 注視点の高さのずらし */
  ty: number;
}
export interface Rig { camera: THREE.PerspectiveCamera; st: RigState; place(): void; resize(w: number, h: number): void }

export function rig({ fov = 26, target = [0, 1, 0] as Vec3, radius = 2.5, azim = -0.6, elev = 0.36, pad = 1.06 } = {}): Rig {
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  const st: RigState = { azim, elev, radius, pad, target: new THREE.Vector3(...target), pAz: 0, pEl: 0, oAz: 0, oEl: 0, dist: 10, zoom: 1, ty: 0 };
  const look = new THREE.Vector3();
  const place = () => {
    const a = st.azim + st.pAz + st.oAz, e = st.elev + st.pEl + st.oEl, d = st.dist * st.zoom;
    look.copy(st.target); look.y += st.ty;
    camera.position.set(look.x + Math.sin(a) * Math.cos(e) * d, look.y + Math.sin(e) * d, look.z + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(look);
  };
  // 立体を囲む球の半径から距離を決める。どの縦横比でも枠に収まる
  const resize = (w: number, h: number) => {
    camera.aspect = w / Math.max(1, h);
    const v = THREE.MathUtils.degToRad(fov) / 2, hz = Math.atan(Math.tan(v) * camera.aspect);
    st.dist = (st.radius * st.pad) / Math.sin(Math.min(v, hz));
    camera.updateProjectionMatrix(); place();
  };
  return { camera, st, place, resize };
}

/** 形を置く。ガラスは影を落とさない（黒い影はガラスに見えないため） */
export function add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, pos: Vec3 = [0, 0, 0], rot: Vec3 = [0, 0, 0], { cast = true, receive = true } = {}) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(...pos); o.rotation.set(...rot);
  o.castShadow = cast && !seeThrough(mat); o.receiveShadow = receive;
  parent.add(o);
  return o;
}

/** 床の柔らかい影 */
export function blob(kit: Kit, parent: THREE.Object3D, size: number, pos: Vec3 = [0, 0.003, 0], opacity = 0.3) {
  const mat = kit.m.blob.clone(); mat.opacity = opacity;
  const b = new THREE.Mesh(kit.g.plane, mat);
  b.rotation.x = -PI / 2; b.position.set(...pos); b.scale.set(size, size, 1); b.renderOrder = -1;
  parent.add(b);
  return b;
}

/** マウスに合わせて視点を少し回す（calm のときは回さない） */
export function parallax(cam: Rig, input: StageInput, dt: number, ax = 0.16, ay = 0.07) {
  const on = input.inside && !input.calm;
  cam.st.pAz = damp(cam.st.pAz, on ? input.nx * ax : 0, 3, dt);
  cam.st.pEl = damp(cam.st.pEl, on ? -input.ny * ay : 0, 3, dt);
  cam.place();
}

/** 台座（計器の文字盤のような円盤）。ヒーローとサービスの 3 つで同じ部品を使う。目盛りは light(k, done) で点ける */
export function dial(kit: Kit, parent: THREE.Object3D, { r = 1.95, T = 0.16, n = 12 } = {}) {
  const { m, g } = kit;
  add(parent, g.cyl(r, T, 0.05), m.porcelain, [0, T / 2, 0]);
  add(parent, g.torus(r * 0.81, 0.007), m.metal, [0, T + 0.001, 0], [PI / 2, 0, 0], { cast: false });
  const ticks: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + PI * 0.75;
    ticks.push(add(parent, g.rbox(0.04, 0.03, 0.15, 0.012), m.tick, [Math.sin(a) * r * 0.9, T + 0.006, Math.cos(a) * r * 0.9], [0, a, 0], { cast: false }));
  }
  let lit = -1, gold = false;
  const light = (k: number, done = false) => {
    k = Math.max(0, Math.min(n, k));
    if (k === lit && done === gold) return;
    lit = k; gold = done;
    ticks.forEach((tk, i) => { tk.material = i < k ? (done && i === n - 1 ? m.gold : m.cobalt) : m.tick; });
  };
  return { top: T, ticks, light };
}
