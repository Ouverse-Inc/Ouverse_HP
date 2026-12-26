/* 波。押した所から 360 度に広がる。
   惑星・業務の上下（CPU）と、粒・マス目の上下（シェーダー）を、同じ式で計算する。片方だけ変えない。 */

import * as THREE from 'three';

const COUNT = 5;
/** 波が広がる速さ（1 秒あたり） */
export const WAVE_SPEED = 5.4;
const LIFE = 6;

/** 高さ: rip(p)。uniforms は Waves.uniforms を渡す */
export const WAVE_GLSL = `
uniform float uNow; uniform vec3 uO[${COUNT}]; uniform vec2 uS[${COUNT}];
float rip(vec3 p) {
  float h = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    float t = uNow - uS[i].x, d = distance(p, uO[i]), x = t * ${WAVE_SPEED} - d;
    if (x > 0. && t < ${LIFE}.) h += uS[i].y * sin(x * 3.4) * exp(-x * .62) * exp(-d * .12) * min(1., x * 3.);
  }
  return h;
}`;

/** 波の先端: front(c)。x は光の強さ、y は通り過ぎた割合の合計（1 つの波で 0 → 1） */
export const WAVE_FRONT_GLSL = `
vec2 front(vec2 c) {
  float glow = 0., passed = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    float t = uNow - uS[i].x, d = distance(vec3(c.x, 0., c.y), uO[i]), x = t * ${WAVE_SPEED} - d;
    if (x > 0. && t < ${LIFE}.) { glow += uS[i].y * exp(-x * .8) * min(1., x * 2.6) * exp(-d * .07); passed += smoothstep(0., 2.6, x); }
  }
  return vec2(min(glow, 1.25), passed);
}`;

export class Waves {
  private readonly origins = Array.from({ length: COUNT }, () => new THREE.Vector3());
  /** x: 始まった時刻、y: 強さ */
  private readonly starts = Array.from({ length: COUNT }, () => new THREE.Vector2(-99, 0));
  private next = 0;
  now = 0;
  readonly uniforms = { uNow: { value: 0 }, uO: { value: this.origins }, uS: { value: this.starts } };

  tick(now: number) { this.now = this.uniforms.uNow.value = now; }

  emit(at: THREE.Vector3, strength: number) {
    this.origins[this.next].copy(at);
    this.starts[this.next].set(this.now, strength);
    this.next = (this.next + 1) % COUNT;
  }

  height(p: THREE.Vector3): number {
    let h = 0;
    for (let i = 0; i < COUNT; i++) {
      const t = this.now - this.starts[i].x, d = p.distanceTo(this.origins[i]), x = t * WAVE_SPEED - d;
      if (x > 0 && t < LIFE) h += this.starts[i].y * Math.sin(x * 3.4) * Math.exp(-x * 0.62) * Math.exp(-d * 0.12) * Math.min(1, x * 3);
    }
    return h;
  }
}
