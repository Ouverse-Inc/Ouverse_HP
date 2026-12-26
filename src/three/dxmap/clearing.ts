/* 文字の下では、盤の十字と輪の線を消し、盤を少し暗くする。文字の四角（画面の px）をシェーダーに渡す */

import * as THREE from 'three';
import type { Box } from './labels';

const MAX = 30;

export const CLEARING_GLSL = `
uniform vec4 uL[${MAX}]; uniform int uLN, uLS; uniform float uDpr, uH, uShade;
/** 文字の下で 0、16px 離れると 1 */
float clearing() {
  vec2 p = vec2(gl_FragCoord.x, uH * uDpr - gl_FragCoord.y) / uDpr; float m = 1.;
  for (int i = 0; i < ${MAX}; i++) { if (i >= uLN) break; vec4 r = uL[i]; m *= smoothstep(0., 16., length(max(max(r.xy - p, p - r.zw), 0.))); }
  return m;
}
/** 盤の明るさ。文字の下で uShade、もっと広くぼかして 1 に戻る */
float shading() {
  vec2 p = vec2(gl_FragCoord.x, uH * uDpr - gl_FragCoord.y) / uDpr; float m = 1.;
  for (int i = 0; i < ${MAX}; i++) { if (i >= uLS) break; vec4 r = uL[i]; m *= smoothstep(-6., 30., length(max(max(r.xy - p, p - r.zw), 0.))); }
  return mix(uShade, 1., m);
}`;

export class Clearing {
  readonly uniforms = {
    uL: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
    /** 線を消す四角の数と、そのうち盤も暗くする数（先頭から） */
    uLN: { value: 0 }, uLS: { value: 0 },
    uDpr: { value: 1 }, uH: { value: 1 }, uShade: { value: 0.36 },
  };
  setSize(height: number, pixelRatio: number) { this.uniforms.uH.value = height; this.uniforms.uDpr.value = pixelRatio; }
  /** labels: 名前。walls: 一覧など、線だけを消す所 */
  set(labels: readonly Box[], walls: readonly Box[]) {
    const shaded = Math.min(MAX - walls.length, labels.length);
    for (let i = 0; i < shaded; i++) this.uniforms.uL.value[i].set(...labels[i]);
    walls.forEach((w, i) => this.uniforms.uL.value[shaded + i].set(...w));
    this.uniforms.uLS.value = shaded;
    this.uniforms.uLN.value = shaded + walls.length;
  }
  /** 文字の下で透ける材質にする（輪と、盤に映った台座） */
  cut<M extends THREE.Material>(mat: M): M {
    mat.transparent = true;
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CLEARING_GLSL}`)
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= clearing();');
    };
    mat.customProgramCacheKey = () => 'dxmap-cut';
    return mat;
  }
}
