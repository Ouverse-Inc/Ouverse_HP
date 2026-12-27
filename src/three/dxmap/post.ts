/* 後処理を 1 枚にまとめた物。
   - 縁のなめらかさ（MSAA）は、3D を描く面だけに付ける
   - 光のにじみ・色の変換・画面の端の暗さ・粒を、画面へ描く 1 枚のシェーダーで済ませる
   - 画面より細かく描いた分は、1 点ずつ画面の色に直してから平均する（明るい縁を先に平均すると、ほとんど白のまま残って段々になる）
   - 3D を描く細かさは、canvas の大きさを変えずに替える（切り替えても、ちらつかない） */

import * as THREE from 'three';

/** にじみのぼかしの太さ（UnrealBloomPass と同じ）と、にじみの絵の細かさ（CSS の 1px あたり）。3D の細かさを変えても、にじみの広さは変えない */
const KERNEL = [10, 14, 18, 22], SOFT = 0.35;
const BLOOM = { strength: 0.18, radius: 0.56, threshold: 1 };
const VERTEX = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';

type Uniforms = Record<string, THREE.IUniform>;
const pass = (uniforms: Uniforms, fragmentShader: string) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

function blur(k: number) {
  const s = k / 3, g = (i: number) => (0.39894 * Math.exp((-0.5 * i * i) / (s * s))) / s;
  let sum = `texture2D(t, u).rgb * ${g(0).toFixed(6)}`;
  for (let i = 1; i < k; i += 2) {
    const a = g(i), b = i + 1 < k ? g(i + 1) : 0, w = a + b, o = ((i * a + (i + 1) * b) / w).toFixed(5);
    sum += ` + (texture2D(t, u + d * ${o}).rgb + texture2D(t, u - d * ${o}).rgb) * ${w.toFixed(6)}`;
  }
  return pass({ t: { value: null }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 d; varying vec2 u; void main() { gl_FragColor = vec4(${sum}, 1.); }`);
}

export class Post {
  readonly scene = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', samples: 4 });
  /** 端を暗くするときの、明るい所の中心（左下が 0,0） */
  readonly center = new THREE.Vector2(0.56, 0.5);
  scale = 1;
  private width = 1; private height = 1; private ratio = 1;
  private readonly bright = half();
  private readonly steps = KERNEL.map((k) => ({ h: half(), v: half(), blur: blur(k), w: 1, t: 1 }));
  private readonly high: THREE.ShaderMaterial; private readonly sum: THREE.ShaderMaterial; private readonly out: THREE.ShaderMaterial;
  private readonly quad = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(2, 2));
  private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.quad.frustumCulled = false;
    const weights = [1, 0.8, 0.6, 0.4, 0.2].map((f) => (f + (1.2 - f * 2) * BLOOM.radius) * BLOOM.strength * 3);
    weights.splice(0, 2, weights[0] + weights[1]); // 省いた 1 段目の明るさは、次の段に足す
    this.high = pass({ t: { value: this.scene.texture }, d: { value: new THREE.Vector2() } }, `uniform sampler2D t; uniform vec2 d; varying vec2 u;
      vec3 bright(vec2 o) { vec3 c = texture2D(t, u + d * o).rgb; return c * smoothstep(${BLOOM.threshold.toFixed(2)}, ${(BLOOM.threshold + 0.01).toFixed(2)}, dot(c, vec3(.2126, .7152, .0722))); }
      // 9 か所の平均。1 か所だけ読むと、細い光が動くたびにちらつく
      void main() { vec3 c = vec3(0.); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) c += bright(vec2(x, y)); gl_FragColor = vec4(c / 9., 1.); }`);
    this.sum = pass(Object.fromEntries(this.steps.map((s, i) => [`b${i}`, { value: s.v.texture }])), `varying vec2 u; ${this.steps.map((_, i) => `uniform sampler2D b${i};`).join(' ')} void main() { gl_FragColor = vec4(${this.steps.map((_, i) => `texture2D(b${i}, u).rgb * ${weights[i].toFixed(5)}`).join(' + ')}, 1.); }`);
    this.out = pass({ t: { value: this.scene.texture }, b: { value: this.steps[0].h.texture }, uC: { value: this.center }, uO: { value: new THREE.Vector2() }, toneMappingExposure: { value: renderer.toneMappingExposure } }, `
      #include <tonemapping_pars_fragment>
      uniform sampler2D t, b; uniform vec2 uC, uO; varying vec2 u;
      float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }
      /** 画面に出る色 */
      vec3 shown(vec2 p, vec3 glow) { return sRGBTransferOETF(vec4(AgXToneMapping(texture2D(t, p).rgb + glow), 1.)).rgb; }
      void main() {
        vec3 b0 = texture2D(b, u).rgb, c = shown(u - uO, b0);
        if (uO.x > 0.) c = (c + shown(u + uO, b0) + shown(u + vec2(uO.x, -uO.y), b0) + shown(u + vec2(-uO.x, uO.y), b0)) * .25;
        c *= mix(.55, 1., smoothstep(1.15, .35, length((u - uC) * vec2(1.15, 1.))));
        gl_FragColor = vec4(c + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
      }`);
  }
  /** ratio: canvas の 1 CSS px あたりの画素数 */
  setSize(width: number, height: number, ratio: number) {
    this.width = width; this.height = height; this.ratio = ratio;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.setScale(this.scale);
  }
  /** 3D の面の細かさ（canvas に対する倍率）。大きさが変わったら true */
  setScale(scale: number) {
    this.scale = scale;
    const w = Math.round(this.width * this.ratio * scale), h = Math.round(this.height * this.ratio * scale);
    // 4 か所を読むずれ。2 倍なら、4 つの画素の真ん中に当たる
    this.out.uniforms.uO.value.set(scale > 1 ? (scale - 1) / 2 / w : 0, scale > 1 ? (scale - 1) / 2 / h : 0);
    if (this.scene.width === w && this.scene.height === h) return false;
    this.scene.setSize(w, h);
    let x = Math.max(1, Math.round(this.width * SOFT)), y = Math.max(1, Math.round(this.height * SOFT));
    this.high.uniforms.d.value.set(1 / x / 3, 1 / y / 3);
    this.bright.setSize(x, y);
    for (const s of this.steps) {
      s.h.setSize(x, y); s.v.setSize(x, y); s.w = x; s.t = y;
      x = Math.max(1, Math.round(x / 2)); y = Math.max(1, Math.round(y / 2));
    }
    return true;
  }
  private draw(material: THREE.Material, target: THREE.WebGLRenderTarget | null) { this.quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.quad, this.flat); }
  render(scene: THREE.Scene, camera: THREE.Camera) {
    const { renderer } = this;
    renderer.setRenderTarget(this.scene);
    renderer.render(scene, camera);
    renderer.autoClear = false; // 全面を塗るので消さない
    this.draw(this.high, this.bright);
    let source = this.bright;
    for (const s of this.steps) {
      const { t, d } = s.blur.uniforms;
      t.value = source.texture; d.value.set(1 / s.w, 0);
      this.draw(s.blur, s.h);
      t.value = s.h.texture; d.value.set(0, 1 / s.t);
      this.draw(s.blur, s.v);
      source = s.v;
    }
    this.draw(this.sum, this.steps[0].h);
    this.draw(this.out, null);
    renderer.autoClear = true;
  }
  dispose() {
    for (const t of [this.scene, this.bright, ...this.steps.flatMap((s) => [s.h, s.v])]) t.dispose();
    for (const m of [this.high, this.sum, this.out, ...this.steps.map((s) => s.blur)]) m.dispose();
    this.quad.geometry.dispose();
  }
}
