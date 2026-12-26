/* 盤の溝を走る光。頭だけが明るく、通った跡は暗い線で残る。幅は画面の px で決める（遠くでも近くでも同じ太さ）。
   頭の場所・跡の濃さ・灯りの強さは、どれも時刻から決まる */

import * as THREE from 'three';
import { FIELD_GLSL, WAVE_GLSL, type Uniforms } from './field';
import type { Route } from './route';
import { Track, clamp, mix } from './time';

const MOST = 720;
/** 走り終えた光が、道の先へ抜けていく速さ（1 秒あたり） */
const LEAVE = 11;
/** 流れ続ける粒の間 */
const BEAD = 1.15;

/** times: それぞれの stops に着く時刻。最初は出る時刻 */
export interface Run extends Route { times: readonly number[]; /** 残る跡の明るさ */ trace: number; tail: number }
/** 頭の場所と、まわりを照らす強さ */
export interface Head { at: THREE.Vector3; glow: number }

export class Current {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly own = { uW: { value: 9 }, uCore: { value: 1.3 }, uHead: { value: -1 }, uTail: { value: 1.5 }, uTrace: { value: 0 }, uFade: { value: 0 }, uBeads: { value: 0 }, uTime: { value: 0 }, uLen: { value: 1 }, uColor: { value: new THREE.Color() } };
  private readonly fade = new Track();
  private readonly glow = new Track();
  /** 粒の濃さ */
  private readonly beads = new Track();
  private readonly head: Head = { at: new THREE.Vector3(), glow: 0 };
  private run: Run | null = null;
  /** それぞれの点までの長さ */
  private far: number[] = [];

  constructor(world: THREE.Group, u: Uniforms, color: readonly [number, number, number]) {
    const g = new THREE.BufferGeometry(), index: number[] = [];
    for (const [name, size] of [['position', 3], ['aPrev', 3], ['aNext', 3], ['aS', 1], ['aSide', 1]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(MOST * 2 * size), size));
    for (let i = 0; i < MOST - 1; i++) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(index);
    for (let i = 0; i < MOST * 2; i++) g.attributes.aSide.array[i] = i % 2 ? 1 : -1;
    g.setDrawRange(0, 0);
    this.own.uColor.value.setRGB(...color);
    const m = this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...u, ...this.own }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec3 aPrev, aNext; attribute float aS, aSide; uniform vec2 uCss; uniform float uW; varying float vS, vSide; varying vec3 vWc; ${WAVE_GLSL}
        vec4 on(vec3 p) { p.y += lift(p.xz); return projectionMatrix * viewMatrix * vec4(p, 1.); }
        void main() {
          vec4 a = on(aPrev), b = on(aNext), c = on(position);
          vec2 d = (b.xy / b.w - a.xy / a.w) * uCss; d = length(d) > 1e-5 ? normalize(d) : vec2(1., 0.);
          c.xy += vec2(-d.y, d.x) * aSide * uW / uCss * 2. * c.w; c.z -= .0006 * c.w;
          vS = aS; vSide = aSide; vWc = position; gl_Position = c;
        }`,
      fragmentShader: `${FIELD_GLSL} uniform float uHead, uTail, uTrace, uFade, uBeads, uTime, uLen, uW, uCore; uniform vec3 uColor; varying float vS, vSide;
        void main() {
          float back = uHead - vS, on = smoothstep(0., .06, back), d = abs(vSide) * uW;
          float comet = on * exp(-back / uTail) * (1. - smoothstep(uLen, uLen + uTail * 5., uHead)), bead = uBeads * on * (.16 + .84 * pow(.5 + .5 * cos((vS - uTime) * 6.2832 / ${BEAD}), 9.));
          float core = 1. - smoothstep(uCore * .55, uCore * 1.25, d), glow = exp(-pow(d / (uW * .42), 2.) * 1.6), hot = max(comet, bead * .75);
          vec3 c = uColor * (core * (hot * 2.6 + on * uTrace) + glow * (hot * .34 + on * uTrace * .06)) + vec3(1., .96, .88) * core * comet * comet * 1.4;
          gl_FragColor = vec4(c * uFade * smoothstep(0., .25, uLen - vS + .25) * ballMask(0.), 1.);
        }`,
    }));
    m.frustumCulled = m.visible = false;
    m.renderOrder = 6;
    world.add(m);
  }
  private lay({ points, length }: Route) {
    const { geometry } = this.mesh, a = geometry.attributes, n = Math.min(MOST, points.length);
    let s = 0;
    this.far = [];
    for (let i = 0; i < n; i++) {
      if (i) s += points[i].distanceTo(points[i - 1]);
      this.far.push(s);
      for (const k of [i * 2, i * 2 + 1]) { points[i].toArray(a.position.array, k * 3); points[Math.max(0, i - 1)].toArray(a.aPrev.array, k * 3); points[Math.min(n - 1, i + 1)].toArray(a.aNext.array, k * 3); a.aS.array[k] = s; }
    }
    for (const k of ['position', 'aPrev', 'aNext', 'aS']) a[k].needsUpdate = true;
    geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    this.own.uLen.value = length;
  }
  /** 走らせる。前の跡は、その場で新しい道に替わる */
  start(run: Run, t: number, stream = false) {
    const from = run.times[0], to = run.times[run.times.length - 1];
    this.lay(run);
    this.run = run;
    this.own.uTrace.value = run.trace;
    this.own.uTail.value = run.tail;
    this.fade.free(t).set(1, t);
    this.glow.free(t).set(0, t).ease(1, from, 140).ease(0, to, 320);
    this.beads.free(t).set(0, t);
    if (stream) this.beads.ease(1, to, 500);
  }
  clear(t: number, ms: number) {
    if (!this.fade.to) return;
    this.fade.free(t).ease(0, t, ms);
    this.glow.free(t).ease(0, t, Math.min(ms, 120));
  }
  /** 途中で止めたときも、最後まで着いたときも、頭の長さ */
  private reached(t: number) {
    const { times, stops, tail } = this.run!, last = times.length - 1;
    if (t < times[0]) return -0.01;
    if (t >= times[last]) { const s = stops[last] + ((t - times[last]) / 1000) * LEAVE; return s > stops[last] + tail * 5 ? 1e4 : s; }
    let k = 1;
    while (times[k] < t) k++;
    const x = (t - times[k - 1]) / (times[k] - times[k - 1]);
    return mix(stops[k - 1], stops[k], x * 0.62 + x * x * (3 - 2 * x) * 0.38);
  }
  /** veil: ほかの場面へ移る間の濃さ / unit: 1440×810 での 1px / drift: 粒が進んだ長さ */
  pose(t: number, veil: number, unit: number, drift: number): Head {
    const { own, head, run } = this, fade = this.fade.at(t) * veil;
    this.mesh.visible = !!run && fade > 0.004;
    head.glow = 0;
    if (!run || !this.mesh.visible) return head;
    const s = own.uHead.value = this.reached(t);
    own.uFade.value = fade;
    own.uBeads.value = this.beads.at(t);
    own.uTime.value = drift;
    own.uW.value = 8 * unit;
    own.uCore.value = Math.max(0.9, 1.25 * unit);
    head.glow = this.glow.at(t) * veil;
    if (head.glow > 0.001) this.point(Math.max(0, Math.min(s, run.length)), head.at);
    return head;
  }
  private point(s: number, out: THREE.Vector3) {
    const { far, run } = this, { points } = run!;
    let i = 1;
    while (i < far.length - 1 && far[i] < s) i++;
    if (far.length < 2) return out.copy(points[0]);
    return out.lerpVectors(points[i - 1], points[i], clamp((s - far[i - 1]) / Math.max(1e-6, far[i] - far[i - 1])));
  }
}
