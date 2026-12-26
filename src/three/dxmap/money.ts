/* お金の流れ。5 つの業務の球が軌道を渡って、手前のレールの 5 つの台車に並び替わる。
   左から 収入の根拠 → 請求、右から 費用の根拠 → 支払。どちらも、いちばん手前の「経営で見る単位」に集まる */

import * as THREE from 'three';
import { FIELD_GLSL, WAVE_GLSL, type Uniforms } from './field';
import { ORBITS, jobPlace } from './placement';
import { front, onDeck, type Stop } from './route';
import { mix } from './time';
import WAYS from './trips.json';

/** 並んだときの球の半径。採算だけを大きくする */
const RADIUS = [0.6, 0.6, 0.86, 0.6, 0.6];
/** 真ん中（経営で見る単位）の順番 */
export const UNIT = 2;
export const stationOf = (slot: number): Stop & { radius: number } => ({ part: 'step', angle: jobPlace.step(slot).angle, distance: ORBITS[1], radius: RADIUS[slot] });

interface End { angle: number; distance: number; radius: number }
/** way: [ふくらみ, 出る時, 着く時（渡る時間に対する割合）, 奥を回るか（0 / 1 / −1 周）] */
export interface Trip { from: End; to: End; way: readonly number[] }
/** 球どうしが当たらない渡り方。design-proposals/_tools/dxmap-trips.mjs が探して書く。鍵は、並びの順の業務の番号 */
export const WAYS_OF = WAYS as Record<string, number[][] | undefined>;
export const tripsOf = (jobs: readonly number[], places: readonly End[], ways = WAYS_OF[jobs.join('-')]): Trip[] => places.map((from, n) => ({ from: { ...from, angle: front(from.angle) }, to: stationOf(n), way: ways?.[n] ?? [0, 0, 1] }));

const cubic = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; };
/** 渡っている途中の場所。t は 0〜1 */
export function along({ from, to, way: [bulge, start, end, turn = 0] }: Trip, t: number): End {
  const k = cubic((t - start) / (end - start));
  return { angle: from.angle + (to.angle + turn * 360 - from.angle) * k, distance: mix(from.distance, to.distance, k) + bulge * Math.sin(Math.PI * k) ** 0.7, radius: mix(from.radius, to.radius, k) };
}

export interface Gauge { mesh: THREE.Mesh; /** show: 濃さ / fill: 左右の目盛りが満ちた割合 / pulse: 満ちた後の明るさのゆらぎ */ set(show: number, fill: number, pulse: number): void }
/** 採算の球の足元の計器。左から金、右から銀の目盛りが伸びて、手前で合わさる */
export function buildGauge(world: THREE.Group, u: Uniforms): Gauge {
  const { angle, distance } = stationOf(UNIT), p = onDeck(angle, distance), own = { uFill: { value: 0 }, uShow: { value: 0 }, uPulse: { value: 0 } };
  const mesh = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.34, 160, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...u, ...own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 q; varying vec3 vWc; ${WAVE_GLSL} void main() { q = position.xz; vec4 w = modelMatrix * vec4(position, 1.); w.y += lift(w.xz); vWc = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${FIELD_GLSL} uniform float uFill, uShow, uPulse; varying vec2 q;
      void main() {
        float r = length(q), a = atan(q.x, q.y) / 3.14159265, side = abs(a), px = fwidth(r) * .7; // a: 手前が 0、右が正
        float n = 48., c = fract(side * n) - .5, major = step(.5, 1. - step(.5, mod(floor(side * n), 6.)));
        float tick = (1. - smoothstep(.13, .13 + fwidth(side * n), abs(c))) * smoothstep(1.04 - px, 1.04 + px, r) * (1. - smoothstep(1.13 + .13 * major - px, 1.13 + .13 * major + px, r));
        float ring = 1. - smoothstep(.007, .007 + px, abs(r - 1.005));
        // 光は横の端（レールの着く所 = .5）から入り、手前へ
        float lit = step(.5 - uFill * .5, side) * step(side, .5 + uFill * .32);
        gl_FragColor = vec4((a < 0. ? vec3(1., .66, .2) : vec3(.62, .77, 1.)) * (tick + ring) * (.16 + lit * (1.15 + uPulse)) * uShow * ballMask(0.) * textMask().r, 1.);
      }`,
  }));
  mesh.position.set(p.x, 0.022, p.z);
  mesh.renderOrder = 3;
  mesh.visible = false;
  world.add(mesh);
  return { mesh, set(show, fill, pulse) { mesh.visible = show > 0.01; own.uShow.value = show; own.uFill.value = fill; own.uPulse.value = pulse; } };
}
