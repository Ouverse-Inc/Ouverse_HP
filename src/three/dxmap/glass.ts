/* ガラスの球の材質。写り込みは式で出す: 上の縁だけに出る角の丸い窓の光、青い縁の光、中央の金の球、盤の輪。
   aHot は [触れている強さ（正: 金、負: 冷たい青）, 静かにする割合] */

import * as THREE from 'three';
import { ORBITS, STRETCH } from './placement';

const S = (1 / STRETCH).toFixed(4);

/** 角の丸い窓。c: 中心、X・Y: 向き、hs: 半分の大きさ、rd: 角の丸み */
export const WINDOW_GLSL = `float win(vec3 p, vec3 d, vec3 c, vec3 X, vec3 Y, vec2 hs, float rd) {
  vec3 n = cross(X, Y); float t = dot(c - p, n) / dot(d, n); vec3 q = p + d * t - c; vec2 u = vec2(dot(q, X), dot(q, Y)), a = abs(u) - hs + rd;
  float s = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - rd, e = clamp(fwidth(s) * 1.3, .3, 4.);
  return t < 0. ? 0. : smoothstep(e, -e, s) * (.62 + .38 * smoothstep(-hs.y, hs.y, u.y));
}`;
/** 写り込む金の球と、ガラスの球の外の縁。どちらも式で切り分けるので、1 画素の幅でなめらかにする */
export const EDGE_GLSL = `uniform vec4 uSun;
vec3 sunIn(vec3 c, vec3 p, vec3 d) {
  vec3 o = p - uSun.xyz; float b = dot(o, d), h = b * b - dot(o, o) + uSun.w * uSun.w, e = clamp(fwidth(h), 1e-4, .5);
  if (h < -e || b > 0.) return c;
  vec3 n = normalize(o + d * (-b - sqrt(max(h, 0.)))); float up = n.y * .5 + .5;
  return mix(c, mix(vec3(.34, .22, .04), vec3(2.1, 1.5, .42), up * up) + vec3(5., 4.6, 3.6) * pow(max(0., dot(n, normalize(vec3(-.32, .8, .5)))), 60.), smoothstep(-e, e, h));
}
/** ct: 面と視線の向きの近さ。縁で 0 */
float rimFade(float ct) { float q = ct * ct; return smoothstep(0., 1.5, q / max(fwidth(q), 1e-5)); }`;

/** sun: 金の球の中心と半径 */
export const createGlass = (sun: { value: THREE.Vector4 }) => new THREE.ShaderMaterial({
  uniforms: { uSun: sun }, transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec2 aHot; varying vec3 vP, vN, vC; varying float vR, vMir; varying vec2 vHot;
    void main() {
      mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.);
      vP = w.xyz; vC = m[3].xyz; vR = length(m[0].xyz); vN = normalize(mat3(m) * normal); vHot = aHot; vMir = step(modelMatrix[1][1], 0.);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `varying vec3 vP, vN, vC; varying float vR, vMir; varying vec2 vHot;
    ${WINDOW_GLSL}
    ${EDGE_GLSL}
    vec3 room(vec3 p, vec3 d, float key) {
      vec3 c = vec3(.012, .022, .05) + vec3(.05, .085, .17) * smoothstep(.35, -.05, abs(d.y));
      c += vec3(1., 1.02, 1.08) * 3.5 * key * win(p, d, vec3(-10.7, 11., -4.6), vec3(.395, 0., -.919), vec3(.631, .727, .271), vec2(3.9, 4.5), 1.7);
      c += vec3(.36, .56, 1.) * 7. * win(p, d, vec3(9.5, 6., -11.), vec3(.76, 0., .65), vec3(0., 1., 0.), vec2(.8, 5.), .7);
      // 盤の輪
      float t0 = -p.y / min(d.y, -.02); vec2 q0 = p.xz + d.xz * t0; float r = length(q0 * vec2(${S}, 1.)), fr = clamp(fwidth(r), .02, 1.5);
      if (d.y < -.02) { float ln = ${ORBITS.map((o) => `smoothstep(fr + .035, 0., abs(r - ${o.toFixed(2)}))`).join(' + ')}; c += vec3(.02, .045, .1) + vec3(.95, .6, .24) * (.4 * exp(-r * r * .35) + ln * .10); }
      // 中央の金の球
      return sunIn(c, p, d);
    }
    void main() {
      vec3 v = normalize(vP - cameraPosition), n = normalize(vN); float ct = clamp(-dot(n, v), 0., 1.), e = 1. - ct, ro = sqrt(max(0., 1. - ct * ct));
      // 窓の光は、球の上の縁から 25% の範囲だけ。小さい球には出さない
      float key = smoothstep(.66, .84, ro) * smoothstep(-.05, .35, n.y) * smoothstep(.62, .78, vR);
      vec3 c = room(vP, reflect(v, n), key) * (.045 + .8 * pow(e, 3.4)), p2 = vP + v * (2. * vR * ct), m = normalize(vC - p2);
      c += room(p2, reflect(v, m), 0.) * (.01 + .08 * pow(e, 3.));
      float rim = pow(e, 3.), hot = abs(vHot.x);
      c += vec3(.24, .4, .78) * rim * (.40 + .34 * hot) + (vHot.x < 0. ? vec3(.42, .62, 1.) : vec3(1., .74, .32)) * (pow(e, 2.2) * .55) * hot;
      // 上の弧の細い光
      c += vec3(.75, .86, 1.) * smoothstep(.930, .952, ro) * smoothstep(.985, .962, ro) * smoothstep(.55, .95, n.y) * .55;
      c = min(c, vec3(2.2)) * (1. - .52 * vHot.y);
      gl_FragColor = vec4(c, clamp(rim * .55, 0., 1.)) * rimFade(ct) * mix(1., .34 * exp(min(0., vP.y) * 1.5), vMir);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
