/* 星系の舞台: 太陽、星、軌道、波に乗る粒、十字のマス目 */

import * as THREE from 'three';
import { WAVE_FRONT_GLSL, WAVE_GLSL, type Waves } from './waves';

/** 軌道は横に長い円。x だけこの倍率で広げる */
export const STRETCH = 1.32;
export const ORBITS = [2.5, 3.9, 5.3, 6.7] as const;
/** 粒とマス目の面の高さ（惑星の少し下） */
const FLOOR = -0.42;

/** 決まった乱数。いつ開いても同じ並びになる */
export const hash = (x: number, y: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

export function ring(color: number, opacity: number, at: (angle: number) => THREE.Vector3): THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> {
  const points = Array.from({ length: 181 }, (_, i) => at((i / 90) * Math.PI));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  line.frustumCulled = false;
  return line;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,214,130,.95)');
  g.addColorStop(0.28, 'rgba(255,176,70,.34)');
  g.addColorStop(1, 'rgba(255,150,50,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function buildStars(): THREE.Points {
  const N = 1500, pos = new Float32Array(N * 3), v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    v.set(hash(i, 1, 1) - 0.5, hash(i, 2, 2) - 0.5, hash(i, 3, 3) - 0.5).normalize().multiplyScalar(50).toArray(pos, i * 3);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbcd2f0, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.5 }));
}

function buildDust(waves: Waves, pixelRatio: { value: number }): THREE.Points {
  const N = 90000, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 1.2 + Math.sqrt(hash(i, 5, 3)) * 10.8, a = hash(i, 9, 4) * Math.PI * 2;
    pos.set([Math.cos(a) * r * STRETCH, FLOOR, Math.sin(a) * r], i * 3);
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...waves.uniforms, uPx: pixelRatio },
    vertexShader: `${WAVE_GLSL}
      uniform float uPx; varying float a;
      void main() {
        vec3 p = position; float h = rip(vec3(p.x, 0., p.z)); p.y += h * .75;
        float r = length(p.xz * vec2(${(1 / STRETCH).toFixed(4)}, 1.));
        vec4 m = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * m;
        a = (.2 + abs(h) * 2.3) * smoothstep(12., 7., r);
        gl_PointSize = uPx * (1.6 + abs(h) * 3.) * (11. / -m.z);
      }`,
    fragmentShader: `varying float a;
      void main() {
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        gl_FragColor = vec4(mix(vec3(.36, .56, .95), vec3(1., .86, .58), min(1., a * .75)), a * smoothstep(.5, .1, d));
      }`,
  }));
  dust.frustumCulled = false;
  return dust;
}

/** 十字のマス目。1 枚の板に描く。交点の十字は、波の先端が通ると 90 度回って光る
    （十字は 90 度回すと同じ形なので、戻す動きが要らない） */
function buildGrid(waves: Waves) {
  const uniforms = { ...waves.uniforms, uC: { value: new THREE.Vector2() }, uRest: { value: 1 } };
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(44, 34, 240, 186).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms,
    vertexShader: `${WAVE_GLSL}
      varying vec2 w;
      void main() { vec3 p = position; p.y = ${FLOOR} + rip(vec3(p.x, 0., p.z)) * .75; w = p.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${WAVE_GLSL}${WAVE_FRONT_GLSL}
      uniform vec2 uC;     // 濃さが薄れていく中心
      uniform float uRest; // 止まっている間の明るさ
      varying vec2 w;
      void main() {
        const float G = .8;
        vec2 c = floor(w / G + .5) * G, l = w - c;
        float px = .5 * (fwidth(w.x) + fwidth(w.y));
        vec2 f = front(c), g = front(w);
        // 交点の十字
        float a = f.y * 1.5707963, s = .085 + .085 * f.x, th = max(.006 + .009 * f.x, px * .62);
        vec2 q = abs(vec2(cos(a) * l.x - sin(a) * l.y, sin(a) * l.x + cos(a) * l.y));
        float sd = min(max(q.x - s, q.y - th), max(q.y - s, q.x - th));
        float x = (1. - smoothstep(-px * .5, px * .8, sd)) * (.42 * uRest + 1.1 * f.x);
        // 線。十字の手前で切る
        vec2 k = abs(l), ln = (1. - smoothstep(vec2(px * .35), vec2(px * 1.25), k)) * smoothstep(s * 1.25, s * 2.1, k.yx);
        float y = max(ln.x, ln.y) * (.1 * uRest + .62 * g.x);
        float fade = smoothstep(12., 5.5, length((w - uC) * vec2(${(1 / STRETCH).toFixed(4)}, 1.)));
        vec3 col = mix(vec3(.42, .63, 1.), vec3(1., .76, .34), smoothstep(.06, .42, max(f.x * step(.001, x), g.x)));
        float A = max(x, y) * fade; if (A < .004) discard;
        gl_FragColor = vec4(col, min(A, 1.));
      }`,
  }));
  grid.frustumCulled = false;
  return { grid, uniforms };
}

export interface Sky {
  /** away: 業種に入った割合（0〜1）。panel: 画面を開いた割合（0〜1）。center: 今いる惑星の位置 */
  update(away: number, panel: number, center: THREE.Vector3): void;
}

export function buildSky(scene: THREE.Scene, waves: Waves, pixelRatio: { value: number }): Sky {
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshBasicMaterial({ color: 0xffc65a }));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  const orbits = ORBITS.map((r) => ring(0x5d83b8, 0.36, (a) => new THREE.Vector3(Math.cos(a) * r * STRETCH, 0, Math.sin(a) * r)));
  const { grid, uniforms } = buildGrid(waves);
  scene.add(new THREE.AmbientLight(0x7f9fd2, 1.15), new THREE.PointLight(0xffe2ae, 3.4, 0, 0));
  scene.add(sun, glow, buildStars(), buildDust(waves, pixelRatio), grid, ...orbits);
  return {
    update(away, panel, center) {
      uniforms.uRest.value = 1 - 0.5 * away - 0.36 * panel;
      uniforms.uC.value.set(center.x * away, center.z * away);
      sun.scale.setScalar(0.8 * Math.max(0.001, 1 - away));
      sun.visible = away < 0.97;
      glow.scale.setScalar(5.6 * Math.max(0.001, 1 - away * 0.62));
      glow.material.opacity = Math.max(0, 1 - away * 1.05);
      for (const o of orbits) o.material.opacity = 0.36 * (1 - away * 0.72);
    },
  };
}
