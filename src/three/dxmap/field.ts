/* 盤の上の物が共通で使う値と式: 波の高さと先端の光、球の後ろで線を消す「球よけ」、文字の後ろで線を消す「文字よけ」。
   球の上下（CPU）と、盤・輪・機構の上下（シェーダー）は、同じ式で計算する。片方だけ変えない */

import * as THREE from 'three';
import { clamp } from './time';

export const WAVES = 8;
const BALLS = 26, TEXTS = 48;
export type Shader = THREE.WebGLProgramParametersWithUniforms;

const vec4s = (n: number, x: number, y: number, z: number, w: number) => ({ value: Array.from({ length: n }, () => new THREE.Vector4(x, y, z, w)) });
const v3 = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) });

export function createUniforms() {
  return {
    /** 波: 中心 x・z、先端の半径、強さ。uWt = [十字を 90 度回すか, 光の帯の幅の倍率] */
    uWv: vec4s(WAVES, 0, 0, -9, 0), uWt: { value: Array.from({ length: WAVES }, () => new THREE.Vector2(0, 1)) }, uWn: { value: 0 },
    /** 球よけ: 球の中心と半径 */
    uG: vec4s(BALLS, 0, 0, 0, 0), uGn: { value: 0 },
    /** 描き先の 1 画素が何 CSS px か・奥行き 1 での 1 CSS px の長さ・いまの u・画面の大きさ（CSS px） */
    uFc: { value: 1 }, uPx: { value: 0.001 }, uS: { value: 1 }, uCss: { value: new THREE.Vector2(1, 1) },
    /** 文字よけの絵。R = 十字用、G = 盤の明るさ、B = 輪と山並み用 */
    uM: { value: null as THREE.Texture | null },
    /** 機構の出入り: 先端が通った所が出る（uRev）・引き込む（uHide）。[中心 x, z, 半径] */
    uRev: v3(0, 0, -9), uHide: v3(0, 0, -9),
    /** 十字の明るさ・薄れる中心・押し込みで傾く所・触れている球の足元と、その色 */
    uX: { value: 1 }, uCen: { value: new THREE.Vector2() }, uPress: v3(), uHot: v3(), uHotC: v3(1, 0.72, 0.3),
    /** 輪の横の伸び。入口 1.2、業種 1.3 */
    uSX: { value: 1.2 },
  };
}
export type Uniforms = ReturnType<typeof createUniforms>;

export const WAVE_GLSL = `uniform vec4 uWv[${WAVES}]; uniform vec2 uWt[${WAVES}]; uniform int uWn;
float crest(float x) { return x > 0. ? sin(x * 2.9) * exp(-x * 1.35) * min(1., x * 3.) : 0.; }
float lift(vec2 p) {
  float h = 0.;
  for (int i = 0; i < ${WAVES}; i++) { if (i >= uWn) break; float d = distance(p, uWv[i].xy); h += uWv[i].w * crest(uWv[i].z - d) * exp(-d * .05); }
  return clamp(h * .11, -.12, .12);
}`;
/** 断片シェーダーの頭。vWc は世界座標 */
export const FIELD_GLSL = `varying vec3 vWc; uniform vec4 uG[${BALLS}]; uniform int uGn; uniform float uFc, uPx, uS; uniform vec2 uCss; uniform sampler2D uM; uniform vec3 uRev, uHide;
${WAVE_GLSL}
vec3 textMask() { return texture2D(uM, gl_FragCoord.xy * uFc / uCss).rgb; }
/** 手前にある球の後ろで 0。gap: 球の縁から空ける px */
float ballMask(float gap) {
  float k = 1.; vec3 o = vWc - cameraPosition; float L = length(o); vec3 d = o / L;
  for (int i = 0; i < ${BALLS}; i++) {
    if (i >= uGn) break;
    vec3 c = uG[i].xyz - cameraPosition; float t = dot(c, d), q = sqrt(max(0., dot(c, c) - t * t)), w = max(t * uPx * uFc, .004), g = t * uPx * uS * gap;
    if (t < L + uG[i].w * .98) k *= smoothstep(uG[i].w + g * .35 - w, uG[i].w + g + w * .4, q);
  }
  return k;
}
/** 先端が通った所の光 */
float frontGlow(vec2 p) {
  float g = 0.;
  for (int i = 0; i < ${WAVES}; i++) { if (i >= uWn) break; float x = (uWv[i].z - distance(p, uWv[i].xy)) / uWt[i].y; if (x > 0.) g += uWv[i].w * exp(-x * 1.7) * min(1., x * 5.); }
  return g;
}`;

/** 頂点を波と一緒に上下させ、世界座標を断片シェーダーへ渡す。still: 波で動かさない */
export function onField(s: Shader, u: Uniforms, still = false) {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWc;${WAVE_GLSL}`).replace('#include <project_vertex>', `vec4 mvPosition = vec4(transformed, 1.);
#ifdef USE_INSTANCING
mvPosition = instanceMatrix * mvPosition;
#endif
vec4 wc = modelMatrix * mvPosition; ${still ? '' : 'wc.y += lift(wc.xz) * sign(modelMatrix[1][1]);'} vWc = wc.xyz; mvPosition = viewMatrix * wc; gl_Position = projectionMatrix * mvPosition;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FIELD_GLSL}`);
}

export interface CutOptions {
  /** 名前の後ろで消す。near: 触れた球の足元の輪（文字のすぐ近くまで描く） */
  text?: 'wide' | 'near';
  /** 先端が通ると光る色 */
  glow?: string;
  /** 画面を開くと、先端の順に消える */
  hide?: boolean;
  /** 先端の順に、盤からせり上がる */
  rail?: boolean;
  /** 波で動かさない */
  still?: boolean;
  /** 台の中にある部分を隠す。[向き x, z, 距離] */
  clip?: { value: THREE.Vector3 };
}
/** 盤の上の部品の材質にする（写しを返す）。波と一緒に上下し、球の後ろでは消える */
export function cut<M extends THREE.Material>(base: M, u: Uniforms, o: CutOptions = {}): M {
  const m = base.clone() as M;
  m.transparent = true;
  m.onBeforeCompile = (s) => {
    onField(s, u, o.still);
    if (o.clip) s.uniforms.uClip = o.clip;
    if (o.rail) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uRev, uHide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float a = smoothstep(0., .9, uRev.z - distance(transformed.xz, uRev.xy)), b = smoothstep(0., 1.2, uHide.z - distance(transformed.xz, uHide.xy)); transformed.y -= .14 * (1. - a * (1. - b)); }');
    s.fragmentShader = `${o.clip ? 'uniform vec3 uClip;\n' : ''}${s.fragmentShader}`.replace('#include <opaque_fragment>', `
      ${o.clip ? 'if (dot(vWc.xz, uClip.xy) < uClip.z) discard;' : ''}
      ${o.glow ? `outgoingLight += vec3(${o.glow}) * frontGlow(vWc.xz);` : ''}
      #include <opaque_fragment>
      gl_FragColor.a *= ballMask(${o.text === 'wide' ? '7.' : '0.'})${o.text ? ` * textMask().${o.text === 'near' ? 'r' : 'b'}` : ''}${o.hide ? ' * (1. - smoothstep(0., 1.4, uHide.z - distance(vWc.xz, uHide.xy)))' : ''};`);
  };
  m.customProgramCacheKey = () => `dxmap-cut-${[o.text, o.glow, o.hide, o.rail, o.still, !!o.clip]}`;
  return m;
}

const crest = (x: number) => (x > 0 ? Math.sin(x * 2.9) * Math.exp(-x * 1.35) * Math.min(1, x * 3) : 0);
export interface Wave { x: number; z: number; R: number; strength: number; /** 十字を 90 度回す大きな波 */ turn: boolean; band: number }

/** 波と球の、いまの姿をシェーダーへ渡す */
export class Field {
  readonly uniforms = createUniforms();
  private waves: readonly Wave[] = [];
  setWaves(waves: readonly Wave[]) {
    const { uWv, uWt, uWn } = this.uniforms;
    this.waves = waves;
    waves.forEach((w, i) => { uWv.value[i].set(w.x, w.z, w.R, w.strength); uWt.value[i].set(w.turn ? 1 : 0, w.band); });
    uWn.value = waves.length;
  }
  /** 盤の高さ。big: 大きな波だけを数える */
  height(x: number, z: number, big = false) {
    let h = 0;
    for (const w of this.waves) if (w.turn || !big) { const d = Math.hypot(x - w.x, z - w.z); h += w.strength * crest(w.R - d) * Math.exp(-d * 0.05); }
    return clamp(h * 0.11, -0.12, 0.12);
  }
  clearBalls() { this.uniforms.uGn.value = 0; }
  addBall(x: number, y: number, z: number, r: number) { const { uG, uGn } = this.uniforms; if (uGn.value < BALLS && y + r > 0.02) uG.value[uGn.value++].set(x, y, z, r); }
}

export type Box = readonly [left: number, top: number, right: number, bottom: number];
/** 文字よけの絵。文字の四角が動いた時だけ、画面の半分の大きさに描く */
export class TextMask {
  private readonly target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedByteType, depthBuffer: false });
  private readonly uniforms: { uQ: { value: THREE.Vector4[] }; uQa: { value: Float32Array }; uQn: { value: number }; uS: { value: number } };
  private readonly quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private key = '';
  private height = 1;
  constructor(u: Uniforms) {
    u.uM.value = this.target.texture;
    this.uniforms = { uQ: vec4s(TEXTS, -9, -9, -9, -9), uQa: { value: new Float32Array(TEXTS) }, uQn: { value: 0 }, uS: u.uS };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `uniform vec4 uQ[${TEXTS}]; uniform float uQa[${TEXTS}], uS; uniform int uQn;
        void main() {
          vec2 p = gl_FragCoord.xy * 2.; vec3 m = vec3(1.);
          for (int i = 0; i < ${TEXTS}; i++) {
            if (i >= uQn) break;
            vec4 r = uQ[i]; float d = length(max(max(r.xy - p, p - r.zw), 0.));
            vec2 c = (r.xy + r.zw) * .5, h = (r.zw - r.xy) * .5 + vec2(40., 30.) * uS; float q = (length((p - c) / h) - 1.) * min(h.x, h.y);
            m *= mix(vec3(1.), vec3(smoothstep(0., 16. * uS, d), smoothstep(-32. * uS, 32. * uS, q), smoothstep(0., 48. * uS, d)), uQa[i]);
          }
          gl_FragColor = vec4(m, 1.);
        }`,
    }));
    this.quad.frustumCulled = false;
  }
  setSize(w: number, h: number) { this.height = h; this.target.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.key = ''; }
  begin() { this.uniforms.uQn.value = 0; }
  /** 文字の四角（画面の px）と濃さ */
  add([l, t, r, b]: Box, opacity: number) {
    const { uQ, uQa, uQn } = this.uniforms;
    if (opacity < 0.03 || uQn.value >= TEXTS) return;
    uQ.value[uQn.value].set(l, this.height - b, r, this.height - t);
    uQa.value[uQn.value++] = Math.min(1, opacity);
  }
  /** 描き直す（描画面が失われた後） */
  forget() { this.key = ''; }
  draw(renderer: THREE.WebGLRenderer) {
    const { uQ, uQa, uQn } = this.uniforms;
    let key = `${this.uniforms.uS.value}`;
    for (let i = 0; i < uQn.value; i++) { const q = uQ.value[i]; key += `|${q.x.toFixed(1)},${q.y.toFixed(1)},${q.z.toFixed(1)},${uQa.value[i].toFixed(2)}`; }
    if (key === this.key) return;
    this.key = key;
    renderer.setRenderTarget(this.target);
    renderer.render(this.quad, this.camera);
    renderer.setRenderTarget(null);
  }
  dispose() { this.target.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); }
}
