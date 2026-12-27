/* 惑星儀の台: 目盛りの付いた 4 つの輪、中心の金の球、触れた球の足元の輪、地平の山並み */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WAVES, cut, type Uniforms } from './field';
import { GLOW, type Metals } from './metals';
import { SPACE } from './palette';
import { ORBITS, RAIL, STRETCH } from './placement';
import { clamp } from './time';

const TICKS = 180;

/** 目盛りの材質。輪に沿ってゆっくり回り、先端が通ると伸びて光る。rail: 業務のレールの所では、レールの外へよける */
function dialMaterial(base: THREE.Material, glow: string, radius: number, rail: boolean, u: Uniforms) {
  const turn = { value: 0 }, material = cut(base, u, { glow, hide: true, text: 'wide' }), before = material.onBeforeCompile;
  material.onBeforeCompile = (s, renderer) => {
    before.call(material, s, renderer);
    s.uniforms.uTurn = turn;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aTick; uniform float uTurn, uSX; uniform vec3 uRev, uHide;')
      .replace('#include <beginnormal_vertex>', 'float A = aTick.x + uTurn, cA = cos(A), sA = sin(A); vec2 nA = normalize(vec2(cA / uSX, sA)); vec3 objectNormal = vec3(nA.x * normal.x - nA.y * normal.z, normal.y, nA.y * normal.x + nA.x * normal.z);')
      .replace('#include <begin_vertex>', `
        vec2 P = vec2(cA * uSX, sA) * ${radius.toFixed(3)}; float gA = 0.;
        for (int i = 0; i < ${WAVES}; i++) { if (i >= uWn) break; float x = uWv[i].z - distance(P, uWv[i].xy); if (x > 0.) gA += uWv[i].w * exp(-x * 1.3) * min(1., x * 5.); }
        float off = .035;
        ${rail ? `{ float dg = mod(degrees(A), 360.); off += .135 * smoothstep(${(RAIL[0] - 2).toFixed(1)}, ${(RAIL[0] + 1).toFixed(1)}, dg) * (1. - smoothstep(${(RAIL[1] - 1).toFixed(1)}, ${(RAIL[1] + 2).toFixed(1)}, dg)) * smoothstep(0., .9, uRev.z - distance(P, uRev.xy)); }` : ''}
        vec2 Q = P + nA * (off + aTick.y * (1. + .9 * min(gA, 1.)) * (position.x + .5)) + vec2(-nA.y, nA.x) * position.z;
        vec3 transformed = vec3(Q.x, .012 + position.y, Q.y);`);
  };
  material.customProgramCacheKey = () => `dxmap-dial-${radius}`;
  return { material, turn };
}

/** 峰: 中心の x, 奥行きの番号, 幅, 高さ, 奥行きの幅。左の題字の後ろには山を置かない */
const PEAKS = [[5.4, 9, 4.4, 1.75, 11], [1.3, 14, 3.4, 1.2, 10], [10.2, 14, 4.2, 1.35, 11], [14.2, 7, 4, 1.15, 9], [-3.2, 17, 3.4, 0.6, 8]] as const;
const RIDGES = 22, POINTS = 620;
/** 山並みの線の濃さ（1440×810 のとき）と、画面の大きさで変える強さ。小さい画面では線の間が詰まるので薄くし、山の明るさをどの画面でもそろえる */
const LINE = [0.38, 1.9];
/** HP の主役の山並みを、地平に線で引く。線の下を空の色で塗り、手前の山で奥の山を隠す。
    GPU の線は描く面の 1 画素の太さになり、面を細かくすると細く薄くなる。1px の線を 1px の画素でならした濃さの帯にして、細かさによらず同じ太さと明るさにする */
function buildMountains(u: Uniforms) {
  const ridge = (x: number, z: number) => {
    let h = 0, a = 1, f = 0.5;
    for (let o = 0; o < 4; o++) { h += a * (1 - Math.abs(Math.sin(x * f + z * 0.5 * f + o * 1.7) + Math.sin(x * f * 0.57 - z * 0.4 * f + o * 2.3)) / 2); a *= 0.5; f *= 2.07; }
    return h / 1.9;
  };
  const fill: number[] = [], fillIndex: number[] = [], line: number[] = [], along: number[] = [], bright: number[] = [], lineIndex: number[] = [];
  for (let k = RIDGES - 1; k >= 0; k--) {
    const z = -10.4 - k * 0.19;
    const xAt = (i: number) => (i / POINTS - 0.5) * 46, heights = Array.from({ length: POINTS + 1 }, (_, i) => {
      const x = xAt(i);
      let e = 0;
      for (const [c, q, w, h, d] of PEAKS) e = Math.max(e, h * Math.max(0, 1 - Math.hypot((x - c) / w, (k - q) / d)) ** 1.15);
      return e * (0.5 + 0.55 * ridge(x, z));
    });
    heights.forEach((y, i) => {
      const x = xAt(i), at = line.length / 3, a = Math.max(0, i - 1), b = Math.min(POINTS, i + 1), light = Math.min(1, y * 1.6) * (1 - k / 50) * 0.6;
      for (const side of [1, -1]) { line.push(x, y, z + 0.02); along.push(xAt(b) - xAt(a), heights[b] - heights[a], side); bright.push(light); }
      fill.push(x, y, z, x, -0.8, z);
      if (i < POINTS) for (const index of [lineIndex, fillIndex]) index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2);
    });
  }
  const geometry = (position: number[], index: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setIndex(index);
  const hills = new THREE.Mesh(geometry(fill, fillIndex), new THREE.MeshBasicMaterial({ color: SPACE, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }));
  const dim = { value: 1 };
  const lines = new THREE.Mesh(geometry(line, lineIndex).setAttribute('aBright', new THREE.Float32BufferAttribute(bright, 1)).setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 3)), new THREE.ShaderMaterial({
    uniforms: { ...u, uDim: dim }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    // aAlong: 線の向き（x, y）と、帯のどちら側か。帯は、線から両側へ 1px ずつ
    vertexShader: `attribute float aBright; attribute vec3 aAlong; varying float k, vOff; uniform vec2 uCss; uniform float uS;
      void main() {
        k = aBright * ${LINE[0]} * pow(uS, ${LINE[1]}); vOff = aAlong.z; mat4 m = projectionMatrix * modelViewMatrix; vec4 p = m * vec4(position, 1.), q = m * vec4(position + vec3(aAlong.xy * .1, 0.), 1.);
        vec2 d = normalize((q.xy / q.w - p.xy / p.w) * uCss);
        p.xy += vec2(-d.y, d.x) * aAlong.z * 2. / uCss * p.w; gl_Position = p;
      }`,
    fragmentShader: `varying float k, vOff; uniform float uFc, uDim; uniform vec2 uCss; uniform sampler2D uM;
      void main() { float a = max(0., 1. - abs(vOff)) * k * uDim * texture2D(uM, gl_FragCoord.xy * uFc / uCss).b; gl_FragColor = vec4(vec3(.238, .407, .855) * a, 1.); }`,
  }));
  lines.frustumCulled = hills.frustumCulled = false;
  return { group: new THREE.Group().add(hills, lines), dim };
}

/** 中心の金の球。高さは、入口で home、業種の中では台の井戸へ沈んで sunk */
export const SUN = { r: 0.78, home: 0.98, sunk: -0.6 };
export interface Halo { x: number; z: number; r: number; k: number; /** 画面の例が無い物は、冷たい白 */ cool?: boolean }
/** 一度に出す足元の輪の数 */
const HALOS = 18;

export interface Orrery {
  sky: THREE.Group;
  /** ガラスに映る金の球（中心と半径） */
  sunInGlass: { value: THREE.Vector4 };
  /** turns: 4 つの輪の回った角度（ラジアン）。inside: 輪の横の伸びを業種の幅まで広げる割合 */
  setRings(turns: readonly number[], inside: number): void;
  /** sunk: 金の球が沈んだ割合。stand: 台座が下がった割合。bob: 盤の高さ */
  setSun(sunk: number, stand: number, bob: number): void;
  setHalos(list: readonly Halo[]): void;
  setSky(x: number, brightness: number): void;
}

export function buildOrrery(scene: THREE.Scene, world: THREE.Group, metals: Metals, u: Uniforms, jobStretch: number): Orrery {
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, y = 0, shadow = true) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.y = y;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.renderOrder = material.transparent ? 1 : 0;
    parent.add(m);
    return m;
  };

  /* ---- 輪と目盛り ---- */
  const warm = cut(metals.brass, u, { glow: GLOW.gold, hide: true, text: 'wide' }), cool = cut(metals.steel, u, { glow: GLOW.ice, hide: true, text: 'wide' });
  const tick = new THREE.BoxGeometry(1, 0.012, 0.012), rings: THREE.Mesh[] = [], dials: { value: number }[] = [];
  ORBITS.forEach((r, i) => {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 240 }, (_, k) => new THREE.Vector3(Math.cos((k / 120) * Math.PI) * r * STRETCH, 0.02, Math.sin((k / 120) * Math.PI) * r)), true);
    rings.push(add(new THREE.TubeGeometry(curve, 360, 0.012, 8, true), i % 2 ? cool : warm, world));
    const g = new THREE.InstancedBufferGeometry();
    g.index = tick.index;
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, tick.getAttribute(k));
    g.instanceCount = TICKS;
    g.setAttribute('aTick', new THREE.InstancedBufferAttribute(Float32Array.from({ length: TICKS * 2 }, (_, k) => { const n = k >> 1; return k % 2 ? (n % 15 === 0 ? 0.2 : n % 5 === 0 ? 0.12 : 0.06) : (n / TICKS) * Math.PI * 2; }), 2));
    const { material, turn } = dialMaterial(i % 2 ? metals.steel : metals.brass, i % 2 ? GLOW.ice : GLOW.gold, r, i === 1, u);
    add(g, material, world, 0, false).frustumCulled = false;
    dials.push(turn);
  });

  /* ---- 金の球と、入口の台座 ---- */
  const stand = new THREE.Group(), sun = add(new THREE.SphereGeometry(SUN.r, 96, 64), metals.gold, world, SUN.home), turned = (top: number, bottom: number, h: number) => new THREE.CylinderGeometry(top, bottom, h, 48).translate(0, h / 2, 0);
  add(turned(0.07, 0.07, 0.24), metals.steel, stand);
  add(turned(0.5, 0.56, 0.07), metals.ink, stand);
  add(turned(0.4, 0.4, 0.03), metals.brass, stand, 0.07);
  world.add(stand);

  /* ---- 触れた球の足元の輪 ---- */
  const haloMaterial = cut(new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), u, { text: 'near' }), haloCut = haloMaterial.onBeforeCompile;
  haloMaterial.onBeforeCompile = (s, renderer) => {
    haloCut.call(haloMaterial, s, renderer);
    s.vertexShader = `attribute float aFade; varying float vFade;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade;');
    s.fragmentShader = `varying float vFade;\n${s.fragmentShader}`.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
  };
  haloMaterial.customProgramCacheKey = () => 'dxmap-halo';
  const haloParts = [new THREE.RingGeometry(0.972, 1, 96), ...Array.from({ length: 48 }, (_, i) => { const l = i % 4 ? 0.07 : 0.15; return new THREE.PlaneGeometry(l, 0.016).translate(1.04 + l / 2, 0, 0).rotateZ((i / 48) * Math.PI * 2); })];
  const haloFade = new THREE.InstancedBufferAttribute(new Float32Array(HALOS), 1), halos = new THREE.InstancedMesh(mergeGeometries(haloParts)!.rotateX(-Math.PI / 2).setAttribute('aFade', haloFade), haloMaterial, HALOS);
  haloParts.forEach((g) => g.dispose());
  halos.frustumCulled = halos.visible = false;
  halos.renderOrder = 1;
  world.add(halos);
  const gold = new THREE.Color(0xf5b433), pale = new THREE.Color(0xb4c4dc), put = new THREE.Object3D();
  halos.setColorAt(0, gold);

  const mountains = buildMountains(u), sunInGlass = { value: new THREE.Vector4(0, SUN.home, 0, SUN.r) };
  scene.add(mountains.group);
  return {
    sky: mountains.group, sunInGlass,
    setRings(turns, inside) {
      dials.forEach((d, i) => { d.value = turns[i]; });
      u.uSX.value = STRETCH + (jobStretch - STRETCH) * inside;
      for (const r of rings) r.scale.x = u.uSX.value / STRETCH;
    },
    setSun(sunk, down, bob) {
      sun.position.y = SUN.home + (SUN.sunk - SUN.home) * sunk + bob * (1 - clamp(sunk));
      sunInGlass.value.y = sun.position.y;
      stand.position.y = -0.26 * down + bob;
      stand.visible = down < 0.99;
    },
    setHalos(list) {
      const seen = list.filter((h) => h.k > 0.01).slice(0, HALOS);
      halos.visible = seen.length > 0;
      halos.count = seen.length;
      seen.forEach((h, i) => {
        const r = Math.max(0.3, h.r) * 1.24 * (0.9 + 0.1 * h.k);
        put.position.set(h.x, 0.02, h.z);
        put.scale.set(r, 1, r);
        put.rotation.y = -0.5 * (1 - h.k);
        put.updateMatrix();
        halos.setMatrixAt(i, put.matrix);
        halos.setColorAt(i, h.cool ? pale : gold);
        haloFade.array[i] = 0.95 * h.k;
      });
      halos.instanceMatrix.needsUpdate = haloFade.needsUpdate = halos.instanceColor!.needsUpdate = true;
    },
    setSky(x, brightness) { mountains.group.position.x = x; mountains.dim.value = brightness; },
  };
}
