/* 惑星儀の台: 盤、目盛りの付いた 4 つの輪、中心の金の球、地平の山並みの線、波に乗る十字のマス目 */

import * as THREE from 'three';
import { clamp } from '../motion';
import { CLEARING_GLSL, type Clearing } from './clearing';
import { sunInGlass } from './glass';
import type { Metals } from './materials';
import { JOB_STRETCH, ORBITS, STRETCH } from './placement';
import { SPACE } from './studio';
import { WAVE_FRONT_GLSL, WAVE_GLSL, type Waves } from './waves';

const TICKS = 180;
const S = (1 / STRETCH).toFixed(4);

/** 磨いた盤に映る姿。盤の下に、上下を裏返した同じ形を置く（盤が少し透けて見える） */
export class Mirror {
  readonly group = new THREE.Group();
  /** 文字の下で消える材質に替えるもの（名前のすぐ後ろに、台座の映り込みが来るため） */
  private readonly cuts: Map<THREE.Material, THREE.Material>;
  constructor(metals: Metals, clearing: Clearing) {
    this.group.scale.y = -1;
    this.group.position.y = -0.002;
    this.cuts = new Map([metals.brass, metals.steel].map((m) => [m, clearing.cut(m.clone())]));
  }
  /** 動かないものを写す */
  add(o: THREE.Object3D) {
    const twin = o.clone();
    twin.traverse((x) => {
      x.castShadow = false;
      if (!(x instanceof THREE.Mesh)) return;
      const mat = x.material as THREE.Material;
      x.material = this.cuts.get(mat) ?? mat;
      // 透ける盤より先に描く
      if ((x.material as THREE.Material).transparent) x.renderOrder = -3;
    });
    this.group.add(twin);
    return twin;
  }
}

/** 目盛りの付いた輪 */
function buildRing(radius: number, stretch: number, metal: THREE.Material): THREE.Group {
  const at = (a: number, y: number) => new THREE.Vector3(Math.cos(a) * radius * stretch, y, Math.sin(a) * radius);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 240 }, (_, i) => at((i / 120) * Math.PI, 0.02)), true);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 420, 0.012, 8, true), metal);
  tube.castShadow = true;
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 0.012), metal, TICKS), o = new THREE.Object3D();
  for (let i = 0; i < TICKS; i++) {
    const a = (i / TICKS) * Math.PI * 2, length = i % 15 === 0 ? 0.2 : i % 5 === 0 ? 0.12 : 0.06;
    const n = new THREE.Vector3(Math.cos(a) / stretch, 0, Math.sin(a)).normalize();
    o.position.copy(at(a, 0.012)).addScaledVector(n, length / 2 + 0.035);
    o.rotation.set(0, -Math.atan2(n.z, n.x), 0);
    o.scale.set(length, 1, 1);
    o.updateMatrix();
    ticks.setMatrixAt(i, o.matrix);
  }
  return new THREE.Group().add(tube, ticks);
}

/** 峰: 中心の x, 奥行きの番号, 幅, 高さ, 奥行きの幅。左の題字の後ろには山を置かない */
const PEAKS = [[5.4, 9, 4.4, 1.75, 11], [1.3, 14, 3.4, 1.2, 10], [10.2, 14, 4.2, 1.35, 11], [14.2, 7, 4, 1.15, 9], [-3.2, 17, 3.4, 0.6, 8]] as const;
const RIDGES = 22;
/** HP の主役の山並みを、地平に線で引く。線の下を空の色で塗り、手前の山で奥の山を隠す */
function buildMountains() {
  const N = 620, space = new THREE.Color(SPACE), snow = new THREE.Color(0x86abee), c = new THREE.Color();
  const ridge = (x: number, z: number) => {
    let h = 0, a = 1, f = 0.5;
    for (let o = 0; o < 4; o++) { h += a * (1 - Math.abs(Math.sin(x * f + z * 0.5 * f + o * 1.7) + Math.sin(x * f * 0.57 - z * 0.4 * f + o * 2.3)) / 2); a *= 0.5; f *= 2.07; }
    return h / 1.9;
  };
  const fill: number[] = [], fillIndex: number[] = [], line: number[] = [], color: number[] = [], lineIndex: number[] = [];
  for (let k = 0; k < RIDGES; k++) {
    const z = -10.4 - k * 0.19;
    for (let i = 0; i <= N; i++) {
      const x = (i / N - 0.5) * 46;
      let e = 0;
      for (const [px, pk, w, h, d] of PEAKS) e = Math.max(e, h * Math.max(0, 1 - Math.hypot((x - px) / w, (k - pk) / d)) ** 1.15);
      const y = e * (0.5 + 0.55 * ridge(x, z)), at = line.length / 3;
      c.copy(space).lerp(snow, Math.min(1, y * 1.6) * (1 - k / 50) * 0.6);
      line.push(x, y, z + 0.02);
      color.push(c.r, c.g, c.b);
      fill.push(x, y, z, x, -0.8, z);
      if (i < N) { lineIndex.push(at, at + 1); fillIndex.push(at * 2, at * 2 + 1, at * 2 + 2, at * 2 + 1, at * 2 + 3, at * 2 + 2); }
    }
  }
  const geometry = (position: number[], index: number[]) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setIndex(index);
  const lines = new THREE.LineSegments(geometry(line, lineIndex).setAttribute('color', new THREE.Float32BufferAttribute(color, 3)), new THREE.LineBasicMaterial({ vertexColors: true, fog: false }));
  const hills = new THREE.Mesh(geometry(fill, fillIndex), new THREE.MeshBasicMaterial({ color: SPACE, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 }));
  return { group: new THREE.Group().add(hills, lines), lines };
}

/** 黒い金属の盤。旋盤で挽いた細かい輪の筋があり、光の方向にだけ帯で光る。文字の後ろは暗くする */
function buildPlate(clearing: Clearing) {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x081428, metalness: 0.4, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3, transparent: true, opacity: 0.88 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, clearing.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gw;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngw = position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 gw; float hh(float n) { return fract(sin(n * 91.7) * 4375.5); }\n${CLEARING_GLSL}`)
      .replace('#include <opaque_fragment>', `
        float gr = length(gw * vec2(${S}, 1.));
        vec2 rd = normalize(gw * vec2(${(1 / STRETCH ** 2).toFixed(4)}, 1.) + 1e-5);
        vec3 wp = vec3(gw.x, 0., gw.y), hv = normalize(normalize(vec3(-6., 13., 5.) - wp) + normalize(cameraPosition - wp));
        float sheen = pow(max(0., 1. - pow(dot(vec3(-rd.y, 0., rd.x), hv), 2.)), 46.);
        float groove = mix(1., .55 + .9 * hh(floor(gr * 70.)), clamp(1.4 - fwidth(gr) * 112., 0., 1.));
        outgoingLight += vec3(.36, .5, .86) * sheen * groove * .085 * smoothstep(10., 1.2, gr);
        outgoingLight *= shading();
        #include <opaque_fragment>`);
  };
  const plate = new THREE.Mesh(new THREE.CircleGeometry(30, 128).rotateX(-Math.PI / 2), mat);
  plate.receiveShadow = true;
  plate.renderOrder = -2;
  return plate;
}

/** 十字のマス目。1 枚の板に描く。交点の十字は、波の先端が通ると 90 度回って光る
    （十字は 90 度回すと同じ形なので、戻す動きが要らない）。線は、波が通った所だけ見える */
function buildGrid(waves: Waves, clearing: Clearing) {
  const uniforms = { ...waves.uniforms, ...clearing.uniforms, uRest: { value: 1 }, uHot: { value: new THREE.Vector3() } };
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(44, 34, 240, 186).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `${WAVE_GLSL}
      varying vec2 w;
      void main() { vec3 p = position; p.y = .006 + max(0., rip(vec3(p.x, 0., p.z))) * .3; w = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${WAVE_GLSL}${WAVE_FRONT_GLSL}${CLEARING_GLSL}
      uniform float uRest; // 止まっている間の明るさ
      uniform vec3 uHot;   // 触れている球の足元（x, z）と強さ。近くの十字が金に光る
      varying vec2 w;
      void main() {
        const float G = .725;
        vec2 c = floor(w / G + .5) * G, l = w - c;
        float px = .5 * (fwidth(w.x) + fwidth(w.y));
        vec2 f = front(c), g = front(w);
        // 交点の十字
        float a = f.y * 1.5707963, s = .055 + .062 * min(1., f.x), th = max(.0045 + .006 * f.x, px * .5);
        vec2 q = abs(vec2(cos(a) * l.x - sin(a) * l.y, sin(a) * l.x + cos(a) * l.y));
        float sd = min(max(q.x - s, q.y - th), max(q.y - s, q.x - th));
        float x = 1. - smoothstep(-px * .5, px * .9, sd);
        // 線。十字の手前で切る
        vec2 k = abs(l), ln = (1. - smoothstep(vec2(px * .35), vec2(px * 1.25), k)) * smoothstep(s * 1.4, s * 2.2, k.yx);
        float y = max(ln.x, ln.y);
        float fade = smoothstep(11.5, 3., length(w * vec2(${S}, 1.))), near = exp(-pow(distance(c, uHot.xy) / 1.7, 2.)) * uHot.z;
        vec3 blue = vec3(.42, .58, .95), gold = vec3(1.5, .92, .26);
        vec3 col = x * (mix(blue * .27, vec3(1., .72, .3) * .9, near) * uRest * fade + gold * f.x) + y * (blue * .006 * uRest * fade + gold * .3 * g.x);
        float A = max(col.r, max(col.g, col.b)); if (A < .002) discard;
        gl_FragColor = vec4(col * clearing(), 1.);
      }`,
  }));
  grid.frustumCulled = false;
  grid.renderOrder = 1;
  return { grid, uniforms };
}

export interface Orrery {
  mirror: Mirror;
  /** 金の球に写す絵を作る（studio.reflect）ときに、写さないもの */
  selfie: { at: THREE.Vector3; hide: readonly THREE.Object3D[]; gold: THREE.MeshStandardMaterial };
  /** away: 業種に入った割合（0〜1）。aside: 画面を開いた割合（0〜1） */
  update(away: number, aside: number): void;
  /** 触れている球の足元と強さ。rings: 輪ごとの光り方（0〜1） */
  touch(x: number, z: number, strength: number, rings: readonly number[]): void;
}

/** 中心の金の球。業種に入ると、中央の台の井戸へ沈んで、上の 0.18 だけが灯として残る */
const SUN = { radius: 0.78, y: 0.98, sunk: -0.6 };

export function buildOrrery(scene: THREE.Scene, waves: Waves, metals: Metals, clearing: Clearing): Orrery {
  const mirror = new Mirror(metals, clearing);
  scene.add(mirror.group);
  scene.fog = new THREE.Fog(SPACE, 17, 33);
  scene.add(buildPlate(clearing));

  const ringMetals = ORBITS.map((_, i) => {
    const m = clearing.cut((i % 2 ? metals.steel : metals.brass).clone());
    m.emissive.setRGB(1, 0.62, 0.16);
    m.emissiveIntensity = 0;
    return m;
  });
  const rings = new THREE.Group().add(...ORBITS.map((r, i) => buildRing(r, STRETCH, ringMetals[i])));
  scene.add(rings);
  const ringsTwin = mirror.add(rings);

  // 中心の金の球と、入口でそれを支える台座
  const heart = new THREE.Group(), stand = new THREE.Group();
  const turned = (top: number, bottom: number, height: number, y: number, metal: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 48), metal);
    m.position.y = y + height / 2;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 128, 96), metals.gold);
  ball.position.y = SUN.y;
  ball.castShadow = true;
  stand.add(turned(0.07, 0.07, 0.24, 0, metals.steel), turned(0.5, 0.56, 0.07, 0, metals.ink), turned(0.4, 0.4, 0.03, 0.07, metals.brass));
  heart.add(ball, stand);
  scene.add(heart);
  const heartTwin = mirror.add(heart), [ballTwin, standTwin] = heartTwin.children;
  const lamp = new THREE.PointLight(0xffc27a, 7, 9, 1.9);
  lamp.position.y = 1.1;
  scene.add(lamp);

  const mountains = buildMountains();
  const { grid, uniforms } = buildGrid(waves, clearing);
  scene.add(mountains.group, grid);

  return {
    mirror,
    selfie: { at: ball.position.clone(), hide: [heart, mirror.group], gold: metals.gold },
    update(away, aside) {
      const here = clamp(1 - away, 0, 1), y = SUN.sunk + (SUN.y - SUN.sunk) * here;
      uniforms.uRest.value = 1 - 0.5 * away - 0.36 * aside;
      for (const m of ringMetals) m.opacity = 1 - 0.5 * aside;
      rings.scale.x = ringsTwin.scale.x = 1 + (JOB_STRETCH / STRETCH - 1) * away;
      ball.position.y = ballTwin.position.y = y;
      // 業種の場面は盤が明るいので、名前の後ろを暗くしすぎると、四角い影に見える
      clearing.uniforms.uShade.value = 0.36 + 0.4 * away;
      stand.scale.setScalar(Math.max(0.001, here));
      standTwin.scale.copy(stand.scale);
      // 盤より下へ沈んだら、映り込みが盤の上に出ないように消す
      heartTwin.visible = y > 0.05;
      sunInGlass.value.set(0, y, 0, SUN.radius);
      lamp.position.y = 1.1 - 0.68 * away;
      lamp.intensity = 7 - 2 * away;
      mountains.lines.material.color.setScalar(1 - 0.72 * aside);
    },
    touch(x, z, strength, rings) {
      uniforms.uHot.value.set(x, z, strength);
      ringMetals.forEach((m, i) => { m.emissiveIntensity = rings[i] * 0.55; });
    },
  };
}
