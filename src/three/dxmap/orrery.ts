/* 惑星儀の台: 盤、目盛りの付いた 4 つの輪、中心の金の球、地平の山並みの線、波に乗る十字のマス目 */

import * as THREE from 'three';
import type { Metals } from './materials';
import { ORBITS, STRETCH } from './placement';
import { SPACE } from './studio';
import { WAVE_FRONT_GLSL, WAVE_GLSL, type Waves } from './waves';

const TICKS = 180;
const S = (1 / STRETCH).toFixed(4);

/** 磨いた盤に映る姿。盤の下に、上下を裏返した同じ形を置く（盤が少し透けて見える） */
export class Mirror {
  readonly group = new THREE.Group();
  constructor() { this.group.scale.y = -1; this.group.position.y = -0.002; }
  /** 動かないものを写す */
  add(o: THREE.Object3D) {
    const twin = o.clone();
    twin.traverse((x) => { x.castShadow = false; });
    this.group.add(twin);
    return twin;
  }
}

/** 目盛りの付いた輪 */
export function buildRing(radius: number, stretch: number, metal: THREE.Material): THREE.Group {
  const at = (a: number, y: number) => new THREE.Vector3(Math.cos(a) * radius * stretch, y, Math.sin(a) * radius);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 240 }, (_, i) => at((i / 120) * Math.PI, 0.02)), true);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 360, 0.011, 8, true), metal);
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

/** HP の主役の山並みを、地平に線で引く */
function buildMountains(): THREE.Group {
  const height = (x: number, z: number) => {
    let h = 0, amp = 1, f = 0.22;
    for (let o = 0; o < 5; o++) { h += amp * Math.abs(Math.sin(x * f + z * 0.31 * f + o * 1.7) * Math.cos(x * f * 0.53 - z * 0.2 + o * 2.3)); amp *= 0.5; f *= 2.1; }
    return h;
  };
  const group = new THREE.Group();
  for (let k = 0; k < 30; k++) {
    const z = -11 - k * 0.5, rise = Math.min(1, k / 9);
    const points = Array.from({ length: 361 }, (_, i) => { const x = (i / 360 - 0.5) * 46; return new THREE.Vector3(x, Math.max(0, height(x, z * 1.2) - 0.62) * 2.6 * rise, z); });
    const strength = 0.3 * (1 - k / 32) * Math.min(1, (k + 2) / 6);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x6f97dc, transparent: true, fog: false, opacity: strength }));
    line.userData.strength = strength;
    group.add(line);
  }
  return group;
}

/** 十字のマス目。1 枚の板に描く。交点の十字は、波の先端が通ると 90 度回って光る
    （十字は 90 度回すと同じ形なので、戻す動きが要らない）。線は、波が通った所だけ見える */
function buildGrid(waves: Waves) {
  const uniforms = { ...waves.uniforms, uC: { value: new THREE.Vector2() }, uRest: { value: 1 } };
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(44, 34, 240, 186).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `${WAVE_GLSL}
      varying vec2 w;
      void main() { vec3 p = position; p.y = .006 + max(0., rip(vec3(p.x, 0., p.z))) * .3; w = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${WAVE_GLSL}${WAVE_FRONT_GLSL}
      uniform vec2 uC;     // 濃さが薄れていく中心
      uniform float uRest; // 止まっている間の明るさ
      varying vec2 w;
      void main() {
        const float G = .725;
        vec2 c = floor(w / G + .5) * G, l = w - c;
        float px = .5 * (fwidth(w.x) + fwidth(w.y));
        vec2 f = front(c), g = front(w);
        // 交点の十字
        float a = f.y * 1.5707963, s = .062 + .062 * min(1., f.x), th = max(.0045 + .006 * f.x, px * .55);
        vec2 q = abs(vec2(cos(a) * l.x - sin(a) * l.y, sin(a) * l.x + cos(a) * l.y));
        float sd = min(max(q.x - s, q.y - th), max(q.y - s, q.x - th));
        float x = 1. - smoothstep(-px * .5, px * .9, sd);
        // 線。十字の手前で切る
        vec2 k = abs(l), ln = (1. - smoothstep(vec2(px * .35), vec2(px * 1.25), k)) * smoothstep(s * 1.4, s * 2.2, k.yx);
        float y = max(ln.x, ln.y);
        float fade = smoothstep(11.5, 3., length((w - uC) * vec2(${S}, 1.)));
        vec3 blue = vec3(.42, .58, .95), gold = vec3(1.5, .92, .26);
        vec3 col = x * (blue * .34 * uRest * fade + gold * f.x) + y * (blue * .009 * uRest * fade + gold * .3 * g.x);
        float A = max(col.r, max(col.g, col.b)); if (A < .002) discard;
        gl_FragColor = vec4(col, 1.);
      }`,
  }));
  grid.frustumCulled = false;
  grid.renderOrder = 1;
  return { grid, uniforms };
}

export interface Orrery {
  mirror: Mirror;
  /** away: 業種に入った割合（0〜1）。panel: 画面を開いた割合（0〜1）。center: 今いる惑星の位置 */
  update(away: number, panel: number, center: THREE.Vector3): void;
}

export function buildOrrery(scene: THREE.Scene, waves: Waves, metals: Metals): Orrery {
  const mirror = new Mirror();
  scene.add(mirror.group);
  scene.fog = new THREE.Fog(SPACE, 17, 33);

  const plate = new THREE.Mesh(
    new THREE.CircleGeometry(30, 128).rotateX(-Math.PI / 2),
    new THREE.MeshPhysicalMaterial({ color: 0x081428, metalness: 0.4, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3, transparent: true, opacity: 0.88 }),
  );
  plate.receiveShadow = true;
  scene.add(plate);

  const ringMetals = [metals.brass.clone(), metals.steel.clone()];
  for (const m of ringMetals) m.transparent = true;
  ORBITS.forEach((r, i) => { const ring = buildRing(r, STRETCH, ringMetals[i % 2]); scene.add(ring); mirror.add(ring); });

  // 中心の金の球と台座
  const heart = new THREE.Group();
  const turned = (top: number, bottom: number, height: number, y: number, metal: THREE.Material) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, 48), metal);
    m.position.y = y + height / 2;
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.78, 96, 64), metals.gold);
  ball.position.y = 0.98;
  ball.castShadow = true;
  heart.add(ball, turned(0.07, 0.07, 0.24, 0, metals.steel), turned(0.5, 0.56, 0.07, 0, metals.ink), turned(0.4, 0.4, 0.03, 0.07, metals.brass));
  scene.add(heart);
  const heartTwin = mirror.add(heart);
  const lamp = new THREE.PointLight(0xffc27a, 7, 9, 1.9);
  lamp.position.y = 1.1;
  scene.add(lamp);

  const mountains = buildMountains();
  const { grid, uniforms } = buildGrid(waves);
  scene.add(mountains, grid);

  return {
    mirror,
    update(away, panel, center) {
      const here = Math.max(0, 1 - away);
      uniforms.uRest.value = 1 - 0.5 * away - 0.36 * panel;
      uniforms.uC.value.set(center.x * away, center.z * away);
      for (const m of ringMetals) m.opacity = 1 - 0.86 * away;
      heart.visible = heartTwin.visible = here > 0.02;
      heart.scale.setScalar(Math.max(0.001, here));
      heartTwin.scale.copy(heart.scale);
      // 金の球が退くと、光は選んだ惑星へ移る
      lamp.position.set(center.x * away, 1.1 - 0.8 * away, center.z * away);
      lamp.intensity = 7 - 5.6 * away;
      for (const l of mountains.children as THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>[]) l.material.opacity = l.userData.strength * (1 - 0.45 * away);
    },
  };
}
