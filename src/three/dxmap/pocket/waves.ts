/* 盤を広がる波。球の上下（CPU）とマス目（シェーダー）は、同じ式で計算する。片方だけ変えない */

import { Vector2, Vector3 } from 'three';

const COUNT = 4, LIFE = 6;
/** 先端の速さ（盤の長さ / 秒） */
export const WAVE_SPEED = 5.4;
export const WAVE_GLSL = `
uniform float uNow; uniform vec3 uO[${COUNT}]; uniform vec2 uS[${COUNT}];
float rip(vec3 p) {
  float h = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    float t = uNow - uS[i].x, d = distance(p, uO[i]), x = t * ${WAVE_SPEED} - d;
    if (x > 0. && t < ${LIFE}.) h += uS[i].y * sin(x * 3.4) * exp(-x * .62) * exp(-d * .12) * min(1., x * 3.);
  }
  return h;
}
/** [先端の光, 通った割合] */
vec2 front(vec2 c) {
  float glow = 0., passed = 0.;
  for (int i = 0; i < ${COUNT}; i++) {
    float t = uNow - uS[i].x, d = distance(vec3(c.x, 0., c.y), uO[i]), x = t * ${WAVE_SPEED} - d;
    if (x > 0. && t < ${LIFE}.) { glow += uS[i].y * exp(-x * .8) * min(1., x * 2.6) * exp(-d * .07); passed += smoothstep(0., 2.6, x); }
  }
  return vec2(min(glow, 1.25), passed);
}`;

export class Waves {
  private readonly at = Array.from({ length: COUNT }, () => new Vector3());
  /** [出た時刻, 強さ] */
  private readonly start = Array.from({ length: COUNT }, () => new Vector2(-99, 0));
  private next = 0;
  readonly uniforms = { uNow: { value: 0 }, uO: { value: this.at }, uS: { value: this.start } };
  tick(now: number) { this.uniforms.uNow.value = now; }
  emit(x: number, z: number, strength: number) {
    this.at[this.next].set(x, 0, z);
    this.start[this.next].set(this.uniforms.uNow.value, strength);
    this.next = (this.next + 1) % COUNT;
  }
  height(x: number, z: number) {
    let h = 0;
    for (let i = 0; i < COUNT; i++) {
      const t = this.uniforms.uNow.value - this.start[i].x, d = Math.hypot(x - this.at[i].x, z - this.at[i].z), w = t * WAVE_SPEED - d;
      if (w > 0 && t < LIFE) h += this.start[i].y * Math.sin(w * 3.4) * Math.exp(-w * 0.62) * Math.exp(-d * 0.12) * Math.min(1, w * 3);
    }
    return h;
  }
}
