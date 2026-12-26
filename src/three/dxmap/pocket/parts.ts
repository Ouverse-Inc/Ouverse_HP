/* スマホ・タブレットの惑星儀の部品。色と材質は PC の版（metals.ts・glass.ts・palette.ts）と同じ。
   実行時に重い物（影の計算・にじみ）は、模型への焼き込み（design-proposals/_tools/dxmap-models/pocket.mjs）と、ぼかした絵に置き換える */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WINDOW_GLSL } from '../glass';
import type { Model } from '../loader';
import type { Metals } from '../metals';
import { SPACE } from '../palette';
import { WAVE_GLSL, type Waves } from './waves';

type Vec3 = readonly [number, number, number];
export const rad = THREE.MathUtils.degToRad;

/** 光。at は盤の中心 */
export function addLights(scene: THREE.Scene, at: Vec3) {
  const key = new THREE.SpotLight(0xe8f0ff, 760, 44, 0.62, 0.8, 1.8), rim = new THREE.DirectionalLight(0x5f8dff, 1.6);
  key.position.set(at[0] - 6, 13, at[2] + 5);
  key.target.position.set(...at);
  rim.position.set(8, 4, -9);
  scene.add(key, key.target, rim);
}

/* ---- 模型。色と影は頂点に焼いてある ---- */
function modelMaterial(clear: boolean, lift: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.03, transparent: clear, depthWrite: !clear });
  m.onBeforeCompile = (s) => {
    s.uniforms.uLift = lift;
    // tone は palette.ts の並び: 0 床 / 2 鋼 / 4 黒 / 13 水 / 14 ガラス / 16 光る所
    s.fragmentShader = `uniform float uLift;\n${s.fragmentShader}`
      .replace('#include <color_fragment>', 'int tone = int(vColor.a * 16. + .5); diffuseColor.rgb = vColor.rgb * vColor.rgb;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tone == 0 ? .7 : tone == 2 ? .34 : tone == 14 ? .05 : roughness;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tone == 2 ? .55 : tone == 4 ? .3 : metalness;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (tone == 0) { reflectedLight.directSpecular *= .12; reflectedLight.indirectSpecular *= .3; }')
      .replace('#include <opaque_fragment>', `
        vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix);
        outgoingLight = min(outgoingLight, vec3(1.35)) + diffuseColor.rgb * uLift * (.62 + .38 * wn.y + .18 * wn.z);
        float lum = dot(outgoingLight, vec3(.2126, .7152, .0722)), top = .32 + max(uLift - .3, 0.) * .5;
        if (lum > .66) outgoingLight *= (.66 + top * (1. - exp((.66 - lum) / top))) / lum;
        if (tone == 16) outgoingLight = vec3(1.7, 1.08, .43);
        #include <opaque_fragment>
        ${clear ? 'float fr = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.); gl_FragColor.a = mix(tone == 13 ? .82 : tone == 14 ? .42 : .26, 1., fr * .8);' : ''}`);
  };
  m.customProgramCacheKey = () => `pocket-model-${clear}`;
  return m;
}

/* ---- ガラスの球。写り込みの式は glass.ts と同じで、窓と縁の光は、いつも球から見た同じ所に置く（手前へ出た球にも同じ光が乗る） ---- */
const glassFragment = (rings: readonly number[]) => `
varying vec3 vP, vN; uniform vec4 uSun; uniform vec3 uC; uniform float uR, uHot, uMir;
${WINDOW_GLSL}
vec3 room(vec3 p, vec3 d, float key) {
  vec3 c = vec3(.012, .022, .05) + vec3(.05, .085, .17) * smoothstep(.35, -.05, abs(d.y)), o0 = vec3(uC.x, 0., uC.z);
  c += vec3(1., 1.02, 1.08) * 3.5 * key * win(p, d, o0 + vec3(-10.7, 11., -4.6), vec3(.395, 0., -.919), vec3(.631, .727, .271), vec2(3.9, 4.5), 1.7);
  c += vec3(.36, .56, 1.) * 7. * win(p, d, o0 + vec3(9.5, 6., -11.), vec3(.76, 0., .65), vec3(0., 1., 0.), vec2(.8, 5.), .7);
  if (d.y < -.02) {
    vec2 q = p.xz - d.xz * p.y / d.y; float r = length(q), w = clamp(fwidth(r), .02, 1.5), ln = ${rings.map((r) => `smoothstep(w + .035, 0., abs(r - ${r.toFixed(2)}))`).join(' + ')};
    c += vec3(.02, .045, .1) + vec3(.95, .6, .24) * (.4 * exp(-r * r * .35) + ln * .10);
  }
  // 金の球
  vec3 o = p - uSun.xyz; float b = dot(o, d), h = b * b - dot(o, o) + uSun.w * uSun.w;
  if (h > 0. && b < 0.) { vec3 n = normalize(o + d * (-b - sqrt(h))); float up = n.y * .5 + .5; c = mix(vec3(.34, .22, .04), vec3(2.1, 1.5, .42), up * up) + vec3(5., 4.6, 3.6) * pow(max(0., dot(n, normalize(vec3(-.32, .8, .5)))), 60.); }
  return c;
}
void main() {
  vec3 v = normalize(vP - cameraPosition), n = normalize(vN); float ct = clamp(-dot(n, v), 0., 1.), e = 1. - ct, ro = sqrt(max(0., 1. - ct * ct));
  float key = smoothstep(.66, .84, ro) * smoothstep(-.05, .35, n.y) * smoothstep(.62, .78, uR);
  vec3 c = room(vP, reflect(v, n), key) * (.045 + .8 * pow(e, 3.4)), p2 = vP + v * (2. * uR * ct), m = normalize(uC - p2);
  c += room(p2, reflect(v, m), 0.) * (.01 + .08 * pow(e, 3.));
  float rim = pow(e, 3.);
  c += vec3(.24, .4, .78) * rim * (.40 + .34 * uHot) + vec3(1., .74, .32) * (pow(e, 2.2) * .55) * uHot;
  c += vec3(.75, .86, 1.) * smoothstep(.930, .952, ro) * smoothstep(.985, .962, ro) * smoothstep(.55, .95, n.y) * .55;
  c = min(c, vec3(2.2));
  gl_FragColor = vec4(c, clamp(rim * .55, 0., 1.)) * mix(1., .34 * exp(min(0., vP.y) * 1.5), uMir);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export type SunSpot = { value: THREE.Vector4 };
const makeGlass = (rings: readonly number[], sun: SunSpot, mirrored: boolean) => new THREE.ShaderMaterial({
  vertexShader: 'varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: glassFragment(rings), transparent: true, depthWrite: false,
  uniforms: { uSun: sun, uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uHot: { value: 0 }, uMir: { value: mirrored ? 1 : 0 } },
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
});

/* ---- 球 1 つ ---- */
/** 足の長さと、球の下の受け皿の始まる角度 */
const STEM = 0.32, CUT = Math.acos(-0.42);
/** 盤に立った球の、中心の高さ */
export const standing = (r: number) => STEM * Math.min(1, r * 2.2) + r;
/** 足元の目盛りの輪（球の半径を 1 として） */
function seatShape() {
  const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.86, 0.883, 96)];
  for (let i = 0; i < 72; i++) { const l = i % 6 ? 0.075 : 0.163; parts.push(new THREE.PlaneGeometry(l, 0.015).translate(0.923 + l / 2, 0, 0).rotateZ((i / 72) * Math.PI * 2)); }
  return mergeGeometries(parts)!.rotateX(-Math.PI / 2);
}
export const createShapes = () => ({
  ball: new THREE.SphereGeometry(1, 56, 36), cup: new THREE.SphereGeometry(0.985, 48, 14, 0, Math.PI * 2, CUT, Math.PI - CUT),
  band: new THREE.TorusGeometry(0.62, 0.022, 8, 64).rotateX(Math.PI / 2), stem: new THREE.CylinderGeometry(0.025, 0.025, 1, 12).translate(0, 0.5, 0),
  foot: new THREE.CylinderGeometry(0.163, 0.188, 0.035, 36).translate(0, 0.0175, 0), seat: seatShape(),
});

export function makeBall(scene: THREE.Scene, shapes: ReturnType<typeof createShapes>, metals: Metals, rings: readonly number[], sun: SunSpot) {
  const root = new THREE.Group(), body = new THREE.Group(), holder = new THREE.Group(), lift = { value: 0.3 }, solid = modelMaterial(false, lift), clear = modelMaterial(true, lift);
  const add = (to: THREE.Group, shape: THREE.BufferGeometry, material: THREE.Material, order = 0) => { const m = new THREE.Mesh(shape, material); m.renderOrder = order; to.add(m); return m; };
  const stem = add(root, shapes.stem, metals.steel), foot = add(root, shapes.foot, metals.brass);
  add(body, shapes.cup, metals.ink);
  add(body, shapes.band, metals.brass).position.y = -0.8;
  // 裏の暗い膜。後ろの線を落として、模型を浮かせる
  add(body, shapes.ball, new THREE.MeshBasicMaterial({ color: 0x050d1c, side: THREE.BackSide, transparent: true, opacity: 0.42, depthWrite: false }), 1.5).scale.setScalar(0.985);
  const glass = makeGlass(rings, sun, false), halo = new THREE.MeshBasicMaterial({ color: 0xf5b433, transparent: true, opacity: 0, depthWrite: false });
  add(body, shapes.ball, glass, 20);
  body.add(holder);
  root.add(body);
  const seat = add(root, shapes.seat, halo, 1);
  seat.position.y = 0.018;
  /* 盤に映る姿 */
  const twin = new THREE.Group(), below = new THREE.Group(), mirror = makeGlass(rings, sun, true);
  twin.scale.y = -1;
  const stem2 = add(twin, shapes.stem, metals.steel, -3), foot2 = add(twin, shapes.foot, metals.brass, -3);
  add(below, shapes.cup, metals.ink, -3);
  add(below, shapes.band, metals.brass, -3).position.y = -0.8;
  add(below, shapes.ball, mirror, -3);
  twin.add(below);
  scene.add(root, twin);
  root.visible = twin.visible = false;
  return {
    root, twin,
    setModel({ root: model }: Model) {
      holder.clear();
      const copy = model.clone();
      copy.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const through = (o.material as THREE.Material).name === 'clear';
        o.material = through ? clear : solid;
        o.renderOrder = through ? 8 : 2;
      });
      holder.add(copy);
    },
    /** rise: 盤からの持ち上がり / size: 大きさの割合 */
    put(x: number, z: number, r: number, rise: number, size: number, yaw: number) {
      root.visible = twin.visible = size > 0.01;
      if (!root.visible) return;
      const y = (standing(r) + rise) * Math.min(1, size), R = r * size, post = Math.min(1, size);
      root.position.set(x, 0, z);
      body.position.y = below.position.y = y;
      body.scale.setScalar(R);
      below.scale.setScalar(R);
      stem.scale.set(post, Math.max(0.01, y - R * 0.96), post);
      foot.scale.set(r, 1, r).multiplyScalar(post);
      stem2.scale.copy(stem.scale);
      foot2.scale.copy(foot.scale);
      twin.position.set(x, -0.002, z);
      holder.rotation.y = yaw;
      glass.uniforms.uC.value.set(x, y, z);
      mirror.uniforms.uC.value.set(x, -y, z);
      glass.uniforms.uR.value = mirror.uniforms.uR.value = R;
    },
    /** hot: 選ばれている強さ / pressed: 押し込んだ割合 */
    light(hot: number, pressed: number) {
      lift.value = 0.3 + hot * 0.3 + pressed * 0.12;
      glass.uniforms.uHot.value = mirror.uniforms.uHot.value = hot * 0.3;
      seat.visible = hot > 0.01;
      halo.opacity = Math.min(1, hot) * 0.95;
      seat.scale.setScalar(Math.max(0.001, body.scale.x) * (1.06 - 0.16 * hot - 0.05 * pressed));
    },
  };
}
export type Ball = ReturnType<typeof makeBall>;

/* ---- 盤・輪・マス目・山並み・金の球 ---- */
/** 黒い金属の盤。旋盤の細かい筋が、光の方向にだけ帯で光る。奥は、地平の山へなじませて消す */
export function makePlate(at: Vec3) {
  const material = new THREE.MeshStandardMaterial({ color: 0x081428, metalness: 0.4, roughness: 0.46, transparent: true, opacity: 0.88 });
  material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gw;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngw = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 gw; float hh(float n) { return fract(sin(n * 91.7) * 4375.5); }')
      .replace('#include <opaque_fragment>', `
        float gr = length(gw); vec2 rd = normalize(gw + 1e-5);
        vec3 wp = vec3(gw.x, 0., gw.y), hv = normalize(normalize(vec3(${(at[0] - 6).toFixed(1)}, 13., ${(at[2] + 5).toFixed(1)}) - wp) + normalize(cameraPosition - wp));
        float sheen = pow(max(0., 1. - pow(dot(vec3(-rd.y, 0., rd.x), hv), 2.)), 46.);
        float groove = mix(1., .55 + .9 * hh(floor(gr * 70.)), clamp(1.4 - fwidth(gr) * 112., 0., 1.));
        outgoingLight += vec3(.36, .5, .86) * sheen * groove * .085 * smoothstep(13., 1.2, gr) * smoothstep(.6, 3.6, gr);
        #include <opaque_fragment>
        gl_FragColor.a *= smoothstep(-12.6, -5.5, gw.y);`);
  };
  const m = new THREE.Mesh(new THREE.CircleGeometry(26, 96).rotateX(-Math.PI / 2), material);
  m.renderOrder = -2;
  return m;
}
/** 目盛りの付いた輪 */
export function makeRing(r: number, metal: THREE.Material) {
  const TICKS = 180, curve = new THREE.CatmullRomCurve3(Array.from({ length: 200 }, (_, i) => new THREE.Vector3(Math.cos((i / 100) * Math.PI) * r, 0.02, Math.sin((i / 100) * Math.PI) * r)), true);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 0.012), metal, TICKS), put = new THREE.Object3D();
  for (let i = 0; i < TICKS; i++) {
    const a = (i / TICKS) * Math.PI * 2, l = i % 15 === 0 ? 0.2 : i % 5 === 0 ? 0.12 : 0.06, d = r + l / 2 + 0.035;
    put.position.set(Math.cos(a) * d, 0.012, Math.sin(a) * d);
    put.rotation.set(0, -a, 0);
    put.scale.set(l, 1, 1);
    put.updateMatrix();
    ticks.setMatrixAt(i, put.matrix);
  }
  return new THREE.Group().add(new THREE.Mesh(new THREE.TubeGeometry(curve, 260, 0.012, 6, true), metal), ticks);
}
/** 十字のマス目。波の先端が通ると 90 度回って金に光る */
export function makeGrid(waves: Waves, z: number) {
  const uniforms = { ...waves.uniforms, /** 静かなときの明るさ */ uRest: { value: 1 }, /** 選ばれた球の足元 [x, z, 強さ] */ uHot: { value: new THREE.Vector3() } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 26, 96, 96).rotateX(-Math.PI / 2).translate(0, 0, z), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `${WAVE_GLSL}\nvarying vec2 w; void main() { vec3 p = position; p.y = .006 + max(0., rip(vec3(p.x, 0., p.z))) * .3; w = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${WAVE_GLSL}
      uniform float uRest; uniform vec3 uHot; varying vec2 w;
      void main() {
        const float G = .725; vec2 c = floor(w / G + .5) * G, l = w - c; float px = .5 * (fwidth(w.x) + fwidth(w.y)); vec2 f = front(c), g = front(w);
        float a = f.y * 1.5707963, s = .055 + .062 * min(1., f.x), th = max(.0045 + .006 * f.x, px * .5);
        vec2 q = abs(vec2(cos(a) * l.x - sin(a) * l.y, sin(a) * l.x + cos(a) * l.y)); float sd = min(max(q.x - s, q.y - th), max(q.y - s, q.x - th)), x = 1. - smoothstep(-px * .5, px * .9, sd);
        vec2 k = abs(l), ln = (1. - smoothstep(vec2(px * .35), vec2(px * 1.25), k)) * smoothstep(s * 1.4, s * 2.2, k.yx); float y = max(ln.x, ln.y);
        float fade = smoothstep(13., 4., distance(w, vec2(0., ${z.toFixed(1)}))), near = exp(-pow(distance(c, uHot.xy) / 1.7, 2.)) * uHot.z;
        vec3 blue = vec3(.42, .58, .95), gold = vec3(1.5, .92, .26);
        vec3 col = x * (mix(blue * .3, vec3(1., .72, .3) * .9, near) * uRest * fade + gold * f.x) + y * (blue * .006 * uRest * fade + vec3(.95, .72, .42) * .34 * g.x * g.x);
        if (max(col.r, max(col.g, col.b)) < .002) discard;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  return { mesh, uniforms };
}
/** 地平の山並み。峰: [中心の x, 奥行きの番号, 幅, 高さ, 奥行きの幅] */
const PEAKS = [[-2.5, 6, 5, 3.4, 11], [4.5, 9, 4.6, 2.8, 11], [-9.5, 9, 5, 2.4, 11], [11, 8, 5, 2.6, 10]] as const, ROWS = 18, POINTS = 300;
export function makeMountains() {
  const space = new THREE.Color(SPACE), snow = new THREE.Color(0x86abee), c = new THREE.Color(), fill: number[] = [], fillIndex: number[] = [], line: number[] = [], color: number[] = [], lineIndex: number[] = [];
  const ridge = (x: number, z: number) => { let h = 0, a = 1, f = 0.5; for (let o = 0; o < 4; o++) { h += a * (1 - Math.abs(Math.sin(x * f + z * 0.5 * f + o * 1.7) + Math.sin(x * f * 0.57 - z * 0.4 * f + o * 2.3)) / 2); a *= 0.5; f *= 2.07; } return h / 1.9; };
  for (let k = 0; k < ROWS; k++) {
    const z = -13 - k * 0.24;
    for (let i = 0; i <= POINTS; i++) {
      const x = (i / POINTS - 0.5) * 44, at = line.length / 3;
      let e = 0;
      for (const [px, pk, w, h, d] of PEAKS) e = Math.max(e, h * Math.max(0, 1 - Math.hypot((x - px) / w, (k - pk) / d)) ** 1.15);
      const y = e * (0.5 + 0.55 * ridge(x, z));
      c.copy(space).lerp(snow, Math.min(1, y * 0.8) * (1 - k / 40) * 0.6);
      line.push(x, y, z + 0.02);
      color.push(c.r, c.g, c.b);
      fill.push(x, y, z, x, -0.8, z);
      if (i < POINTS) { lineIndex.push(at, at + 1); fillIndex.push(at * 2, at * 2 + 1, at * 2 + 2, at * 2 + 1, at * 2 + 3, at * 2 + 2); }
    }
  }
  const shape = (position: number[], index: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setIndex(index);
  const lines = new THREE.LineBasicMaterial({ vertexColors: true, fog: false });
  const hills = new THREE.Mesh(shape(fill, fillIndex), new THREE.MeshBasicMaterial({ color: SPACE, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }));
  return { group: new THREE.Group().add(hills, new THREE.LineSegments(shape(line, lineIndex).setAttribute('color', new THREE.Float32BufferAttribute(color, 3)), lines)), lines };
}

/** 中心ほど濃い丸のぼかし。cut: 下のこの割合までに消す（立てた絵が盤で水平に切れて、線が出るのを防ぐ） */
function blurDisc(stops: readonly (readonly [number, string])[], cut = 0) {
  const canvas = document.createElement('canvas'), SIZE = 128;
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d')!, g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of stops) g.addColorStop(at, color);
  c.fillStyle = g;
  c.fillRect(0, 0, SIZE, SIZE);
  if (cut) {
    const v = c.createLinearGradient(0, SIZE * (1 - cut), 0, SIZE / 2);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(0.5, 'rgba(0,0,0,.42)');
    v.addColorStop(1, '#000');
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = v;
    c.fillRect(0, 0, SIZE, SIZE);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** 中心の金の球と台座、足元と手前に落ちる暖かい光 */
export function makeSun(scene: THREE.Scene, metals: Metals, gold: THREE.Material, r: number, home: number) {
  const K = 0.78, build = () => {
    const group = new THREE.Group(), stand = new THREE.Group(), ball = new THREE.Mesh(new THREE.SphereGeometry(r, 72, 48), gold);
    for (const [top, bottom, h, y, m] of [[0.07, 0.07, 0.24, 0, metals.steel], [0.5, 0.56, 0.07, 0, metals.ink], [0.4, 0.4, 0.03, 0.07, metals.brass]] as const) stand.add(new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, 48).translate(0, y + h / 2, 0), m));
    group.add(ball, stand);
    scene.add(group);
    return { group, stand, ball };
  };
  const real = build(), twin = build();
  twin.group.scale.y = -1;
  twin.group.traverse((o) => { o.renderOrder = -3; });
  const lamp = new THREE.PointLight(0xffc27a, 9, 10, 1.9);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: blurDisc([[0, 'rgba(255,206,120,.7)'], [0.36, 'rgba(255,190,96,.42)'], [0.46, 'rgba(248,176,76,.17)'], [0.66, 'rgba(245,168,60,.05)'], [1, 'rgba(245,160,40,0)']], 0.27), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.scale.setScalar(r * 5.4);
  halo.renderOrder = -1;
  scene.add(lamp, halo);
  const inGlass: SunSpot = { value: new THREE.Vector4(0, home, 0, r) };
  return {
    inGlass,
    /** y: 球の高さ / away: 退いた割合 / foot: 退いた後に、灯りを置く所 */
    put(y: number, away: number, foot: { x: number; z: number }) {
      const stand = Math.max(0.001, 1 - away) * (r / K);
      for (const s of [real, twin]) { s.ball.position.y = y; s.stand.scale.setScalar(stand); }
      real.group.visible = away < 0.97;
      // 沈むと、映った姿が盤の上へ出てくる
      twin.group.visible = y > r * 0.96;
      inGlass.value.y = halo.position.y = y;
      halo.material.opacity = 0.7 * (1 - away) ** 2;
      lamp.intensity = 9 - 3 * away;
      lamp.position.set(foot.x * away, home + 0.1 + (0.4 - home) * away, foot.z * away);
    },
  };
}
/** 球の足元の影。1 枚の絵を、球の数だけまとめて描く */
export function makeShadows(scene: THREE.Scene, n: number) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blurDisc([[0, 'rgba(0,0,0,.95)'], [0.3, 'rgba(0,0,0,.62)'], [0.62, 'rgba(0,0,0,.2)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, fog: false, toneMapped: false, color: 0x01040c }), n), o = new THREE.Object3D();
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    put(i: number, x: number, z: number, r: number) { o.position.set(x + r * 0.42, 0.004, z - r * 0.22); o.scale.set(r * 3.1, 1, r * 2.7); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); },
    done() { mesh.instanceMatrix.needsUpdate = true; },
  };
}

/** 選んだ球の下にせり上がる台（mechanism.ts の中央の台を、球の半径 r に合わせた） */
export function makeBase(scene: THREE.Scene, metals: Metals, r: number) {
  const k = r / 1.6, lathe = (points: readonly (readonly [number, number])[], m: THREE.Material) => new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 96), m), group = new THREE.Group(), o = new THREE.Object3D();
  const TICKS = 72, POSTS = 6, ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.006, 0.012), metals.ink, TICKS), posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 0.56, 12), metals.brass, POSTS);
  for (let i = 0; i < TICKS; i++) {
    const a = (i / TICKS) * Math.PI * 2, l = i % 6 ? 0.07 : 0.15;
    o.position.set(Math.cos(a) * (1.17 - l / 2), 0.104, Math.sin(a) * (1.17 - l / 2));
    o.rotation.set(0, -a, 0);
    o.scale.set(l, 1, 1);
    o.updateMatrix();
    ticks.setMatrixAt(i, o.matrix);
  }
  for (let i = 0; i < POSTS; i++) { const a = rad(30 + i * 60); posts.setMatrixAt(i, new THREE.Matrix4().setPosition(Math.cos(a), 0.38, Math.sin(a))); }
  group.add(lathe([[1.26, 0.05], [1.24, 0.085], [1.2, 0.1], [0.9, 0.1], [0.84, 0.075], [0.8, 0.012]], metals.bright), lathe([[1.47, 0], [1.46, 0.02], [1.42, 0.045], [1.26, 0.05]], metals.ink), ticks, posts);
  scene.add(group);
  return { put(x: number, z: number, h: number) { const w = k * (0.9 + 0.1 * Math.min(1, h)); group.visible = h > 0.01; group.position.set(x, 0, z); group.scale.set(w, k * Math.max(0.01, h), w); } };
}

/** 台から業務の並びへ伸びるレールの断面: 幅の中の位置と色。CSS の .pk-rail と同じ */
const RAIL = [[-0.5, 0x7d5212], [-0.3, 0xffe3a0], [-0.16, 0xe0a02a], [-0.14, 0x0b1830], [0.14, 0x0b1830], [0.16, 0xe0a02a], [0.34, 0xc78b22], [0.5, 0x5f3d0a]] as const;
export type Path = readonly (readonly [number, number])[];
export const createRailMaterial = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
/** path と width は画面の px。at が盤の上の位置へ直す。画面の下で、同じ太さの DOM のレールにつながる */
export function makeRail(scene: THREE.Scene, material: THREE.Material, path: Path, width: number, at: (x: number, y: number) => THREE.Vector3 | null) {
  const position: number[] = [], color: number[] = [], c = new THREE.Color(), zero = new THREE.Vector3();
  let length = 0;
  const steps = path.map(([x, y], i) => {
    const next = path[Math.min(path.length - 1, i + 1)], prev = path[Math.max(0, i - 1)], l = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1, step = { x, y, nx: (next[1] - prev[1]) / l, ny: -(next[0] - prev[0]) / l, l: length };
    length += Math.hypot(next[0] - x, next[1] - y);
    return step;
  });
  type Step = (typeof steps)[number];
  const vertex = (s: Step, off: number, hex: number) => { const p = at(s.x + s.nx * off * width, s.y + s.ny * off * width) ?? zero; position.push(p.x, 0.03, p.z); c.setHex(hex); color.push(c.r, c.g, c.b); };
  const quad = (a: Step, b: Step, o0: number, c0: number, o1: number, c1: number) => { vertex(a, o0, c0); vertex(b, o0, c0); vertex(a, o1, c1); vertex(a, o1, c1); vertex(b, o0, c0); vertex(b, o1, c1); };
  for (let i = 0; i < steps.length - 1; i++) {
    const a = steps[i], b = steps[i + 1];
    for (let j = 0; j < RAIL.length - 1; j++) { const [o0, c0] = RAIL[j], [o1, c1] = RAIL[j + 1]; quad(a, b, o0, c0, o1, c1); }
    // 8px ごとの目盛り。5 本に 1 本は長い
    const n = Math.floor(b.l / 8), long = n === Math.floor(a.l / 8) ? 0 : n % 5 ? 4 : 8, w = 1 / Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), m = { ...a, x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w };
    for (const s of [-1, 1]) quad(a, m, s * (0.5 + 2 / width), 0xc79a4a, s * (0.5 + (2 + long) / width), 0xc79a4a);
  }
  const shape = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setAttribute('color', new THREE.Float32BufferAttribute(color, 3)), mesh = new THREE.Mesh(shape, material), total = position.length / 3, per = total / (steps.length - 1);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    /** k の割合まで伸ばす */
    grow(k: number) { mesh.visible = k > 0; shape.setDrawRange(0, Math.floor((total * k) / per) * per); },
    dispose() { scene.remove(mesh); shape.dispose(); },
  };
}

/** 遠くの球の絵（design-proposals/_tools/dxmap-pocket.mjs が撮る。6 列 × 4 行、1 マス = 半径 .52 の球が入る 1.5 四方）を、まとめて 1 回で描く。
    球の中心は 3D の球と合わせてある（合わせないと、手前へ来て本物に替わるときに下がる） */
export const CELL = { radius: 0.52, size: 1.5, tilt: 17, below: 0.08 };
export function makeSprites(scene: THREE.Scene, texture: THREE.Texture, n: number) {
  const g = new THREE.InstancedBufferGeometry(), half = CELL.size / 2, spot = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), look = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-half, 0, 0, half, 0, 0, half, CELL.size, 0, -half, CELL.size, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aSpot', spot.setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aLook', look.setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = n;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: texture }, fog: { value: new THREE.Color(SPACE).convertLinearToSRGB() } },
    // aSpot = [x, z, 半径, 中心の高さ] / aLook = [業種の番号, 濃さ, 持ち上がり]
    vertexShader: `attribute vec4 aSpot; attribute vec3 aLook; varying vec2 u; varying float al, fo;
      void main() {
        vec4 v = viewMatrix * vec4(aSpot.x, aSpot.w + aLook.z, aSpot.y, 1.);
        v.xy += (position.xy - vec2(0., ${(CELL.below + standing(CELL.radius) * Math.cos(rad(CELL.tilt))).toFixed(4)})) * (aSpot.z / ${CELL.radius});
        u = (vec2(mod(aLook.x, 6.), 3. - floor(aLook.x / 6.)) + vec2(position.x / ${CELL.size} + .5, position.y / ${CELL.size})) / vec2(6., 4.);
        al = aLook.y; fo = clamp((-v.z - 15.5) / 20.5, 0., 1.); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: 'uniform sampler2D t; uniform vec3 fog; varying vec2 u; varying float al, fo; void main() { vec4 c = texture2D(t, u); c.rgb = mix(c.rgb, fog, fo); c.a *= al; if (c.a < .004) discard; gl_FragColor = c; }',
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 22;
  scene.add(mesh);
  return {
    put(slot: number, i: number, x: number, z: number, r: number, alpha: number, rise: number) { spot.setXYZW(slot, x, z, r, standing(Math.max(r, 0.001))); look.setXYZ(slot, i, alpha, rise); },
    done() { spot.needsUpdate = look.needsUpdate = true; },
  };
}
