/* ガラスの球。写り込みは式で出す: 光る窓、青い縁の灯り、金の球、盤の輪が、球の置き場所ごとに違う位置へ写る。
   縁ほど濃く、正面は透けて中の模型が見える */

import * as THREE from 'three';
import { ORBITS, STRETCH } from './placement';

const VERTEX = 'varying vec3 vP, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAGMENT = `
varying vec3 vP, vN;
uniform vec4 uSun; uniform vec3 uC; uniform float uR, uHot, uMir;
/** 四角い窓。c: 中心、X・Y: 向き、hs: 半分の大きさ、mull: 1 なら十字の桟を入れて 4 枚に分ける */
float win(vec3 p, vec3 d, vec3 c, vec3 X, vec3 Y, vec2 hs, float mull) {
  vec3 n = cross(X, Y); float t = dot(c - p, n) / dot(d, n);
  if (t < 0.) return 0.;
  vec3 q = p + d * t - c; vec2 u = vec2(dot(q, X), dot(q, Y)), e = max(fwidth(u) * 1.3, vec2(.22)), a = smoothstep(hs + e, hs - e, abs(u));
  float m = mix(1., smoothstep(.1, .1 + e.x, abs(u.x)) * smoothstep(.1, .1 + e.y, abs(u.y)), mull);
  return a.x * a.y * m * (.62 + .38 * smoothstep(-hs.y, hs.y, u.y));
}
vec3 room(vec3 p, vec3 d) {
  vec3 c = vec3(.012, .022, .05) + vec3(.05, .085, .17) * smoothstep(.35, -.05, abs(d.y));
  c += vec3(1., 1.02, 1.08) * 9.5 * win(p, d, vec3(-10.7, 11., -4.6), vec3(.395, 0., -.919), vec3(.631, .727, .271), vec2(3.9, 4.5), 1.);
  c += vec3(.36, .56, 1.) * 7. * win(p, d, vec3(9.5, 6., -11.), normalize(vec3(.76, 0., .65)), vec3(0., 1., 0.), vec2(.8, 5.), 0.);
  if (d.y < -.02) {
    vec2 q = p.xz - d.xz * p.y / d.y; float r = length(q * vec2(${(1 / STRETCH).toFixed(4)}, 1.)), w = max(fwidth(r), .02), ln = 0.;
    ${ORBITS.map((r) => `ln += smoothstep(w + .035, 0., abs(r - ${r.toFixed(2)}));`).join(' ')}
    c += vec3(.02, .045, .1) + vec3(.95, .6, .24) * (.55 * exp(-r * r * .35) + ln * .16);
  }
  vec3 o = p - uSun.xyz; float b = dot(o, d), h = b * b - dot(o, o) + uSun.w * uSun.w;
  if (h > 0. && b < 0.) {
    vec3 n = normalize(o + d * (-b - sqrt(h))); float up = n.y * .5 + .5;
    c = mix(vec3(.5, .25, .05), vec3(2.6, 1.65, .5), up * up) + vec3(9., 8.4, 7.) * pow(max(0., dot(n, normalize(vec3(-.32, .8, .5)))), 60.);
  }
  return c;
}
void main() {
  vec3 v = normalize(vP - cameraPosition), n = normalize(vN); float ct = clamp(-dot(n, v), 0., 1.), f = .045 + .8 * pow(1. - ct, 3.4);
  vec3 c = room(vP, reflect(v, n)) * f;
  // 奥の面の写り込み
  vec3 p2 = vP + v * (2. * uR * ct), m = normalize(uC - p2);
  c += room(p2, reflect(v, m)) * (.022 + .3 * pow(1. - ct, 3.));
  float rim = pow(1. - ct, 3.);
  c += vec3(.24, .4, .78) * rim * .34 * (1. + uHot * .9) + vec3(1., .8, .45) * rim * uHot * .32;
  c = min(c, vec3(2.4));
  gl_FragColor = vec4(c, clamp(rim * .5, 0., 1.)) * mix(1., .34 * exp(min(0., vP.y) * 1.5), uMir);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** 金の球（x, y, z, 半径）。ガラスへの写り込みに使う。全部のガラスで共有する */
export const sunInGlass = { value: new THREE.Vector4(0, 0.98, 0, 0.78) };

export type GlassMaterial = THREE.ShaderMaterial & { uniforms: Record<'uSun' | 'uC' | 'uR' | 'uHot' | 'uMir', THREE.IUniform> };

export function createGlass(mirrored = false): GlassMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT,
    uniforms: { uSun: sunInGlass, uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uHot: { value: 0 }, uMir: { value: mirrored ? 1 : 0 } },
    transparent: true, depthWrite: false,
    // 色は掛け終わった値（写り込みは、透けている所にも足す）
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  }) as GlassMaterial;
}
