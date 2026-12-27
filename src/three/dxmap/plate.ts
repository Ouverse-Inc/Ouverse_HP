/* 黒い金属の盤。上下を逆にした場面を 1/3 の大きさで写し（写り込み）、灯り・影・挽き目の艶を半分の大きさで下描きし、
   最後に、元の大きさで十字のマス目を重ねる。面ごと波で上下する */

import * as THREE from 'three';
import { FIELD_GLSL, WAVES, WAVE_GLSL, onField, type Field } from './field';
import { STRETCH } from './placement';
import { LAYER } from './studio';

/** 写り込みと下描きは、3D をこれより細かく描いても細かくしない（CSS の 1px あたり。ぼけた面なので見分けが付かず、時間だけが 1 割かかる） */
const SOFT = 1.4;
/** マス目の間隔 */
const GRID = 0.725;
const S = (1 / STRETCH).toFixed(4);

export interface Plate {
  /** 盤に写る物すべてを入れるグループ */
  readonly world: THREE.Group;
  /** width・height: 3D の面の画素 / cssWidth: 画面の幅（CSS の px） */
  setSize(width: number, height: number, cssWidth: number): void;
  /** 写り込みと下描き。hidden: 写さない物 */
  prepare(camera: THREE.PerspectiveCamera, cssWidth: number, reflect: boolean, hidden: readonly THREE.Object3D[]): void;
  dispose(): void;
}

export function buildPlate(renderer: THREE.WebGLRenderer, scene: THREE.Scene, field: Field): Plate {
  const world = new THREE.Group(), geometry = new THREE.RingGeometry(0.01, 30, 128, 96).rotateX(-Math.PI / 2);
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const under = new THREE.WebGLRenderTarget(4, 4, { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', depthBuffer: false });
  const { uniforms } = field, own = { uRef: { value: mirror.texture }, uPr: { value: new THREE.Vector2(1, 1) } };

  /* 下描き */
  const base = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ color: 0x081428, metalness: 0.4, roughness: 0.5, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  base.material.onBeforeCompile = (s) => {
    onField(s, uniforms);
    Object.assign(s.uniforms, own);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform sampler2D uRef; uniform vec2 uPr;
      float hh(float n) { return fract(sin(n * 91.7) * 4375.5); }
      /** k を超えた明るさを、なだらかに w だけ上で止める */
      vec3 soft(vec3 c, float k, float w) { float m = max(c.r, max(c.g, c.b)); return m > k ? c * (k + w * (1. - exp((k - m) / w))) / m : c; }
      vec2 slope(vec2 p) {
        vec2 s = vec2(0.);
        for (int i = 0; i < ${WAVES}; i++) { if (i >= uWn) break; vec2 o = p - uWv[i].xy; float d = max(length(o), .001), x = uWv[i].z - d; if (x > -.1 && x < 5.) s -= o / d * (crest(x + .03) - crest(x - .03)) / .06 * uWv[i].w * exp(-d * .05); }
        return s;
      }
      void main() {`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
      vec2 gw = vWc.xz, sl = slope(gw); vec3 tilt = (viewMatrix * vec4(-sl.x, 0., -sl.y, 0.)).xyz;
      normal = normalize(normal + tilt * .105); clearcoatNormal = normalize(clearcoatNormal + tilt * .105);`)
      .replace('#include <opaque_fragment>', `
      vec3 tm = textMask(); float gr = length(gw * vec2(${S}, 1.));
      outgoingLight = soft(outgoingLight, .22, .2) * .88 + soft(texture2D(uRef, gl_FragCoord.xy / uPr + vec2(sl.x, -sl.y) * .012).rgb, .7, .5) * .12 * mix(.18, 1., min(tm.g, tm.r));
      // 旋盤で挽いた細かい筋。光の方向にだけ帯で光る
      vec2 rd = normalize(gw * vec2(${(1 / STRETCH ** 2).toFixed(4)}, 1.) + 1e-5); vec3 wp = vec3(gw.x, 0., gw.y), hv = normalize(normalize(vec3(-6., 13., 5.) - wp) + normalize(cameraPosition - wp));
      float sheen = pow(max(0., 1. - pow(dot(vec3(-rd.y, 0., rd.x), hv), 2.)), 46.), groove = mix(1., .55 + .9 * hh(floor(gr * 70.)), clamp(1.4 - fwidth(gr) * 112., 0., 1.));
      outgoingLight += vec3(.36, .5, .86) * sheen * groove * .075 * smoothstep(10., 1.2, gr);
      outgoingLight *= mix(.72, 1., tm.g);
      #include <opaque_fragment>`);
  };
  base.material.customProgramCacheKey = () => 'dxmap-plate';
  base.receiveShadow = true;
  base.layers.set(LAYER.plate);

  /* 仕上げ: 交点の十字は、波の先端が通ると 90 度回って伸び、金に光る（90 度回すと同じ形なので、戻す動きが要らない） */
  const fog = scene.fog as THREE.Fog, uFog = { value: new THREE.Vector2(fog.near, fog.far) };
  const top = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uPlate: { value: under.texture }, uRes: { value: new THREE.Vector2(1, 1) }, uFog }, toneMapped: false,
    vertexShader: `varying vec3 vWc; varying float vZ; ${WAVE_GLSL} void main() { vWc = position; vWc.y += lift(vWc.xz); vec4 e = viewMatrix * vec4(vWc, 1.); vZ = -e.z; gl_Position = projectionMatrix * e; }`,
    // px: 描く面の 1 画素の長さ。one: 画面の 1px の長さ（線の一番細い太さは、面の細かさで変えない）
    fragmentShader: `${FIELD_GLSL}
      varying float vZ; uniform float uX; uniform vec3 uPress, uHot, uHotC; uniform sampler2D uPlate; uniform vec2 uRes, uFog, uCen;
      void main() {
        vec2 gw = vWc.xz; vec3 c = texture2D(uPlate, gl_FragCoord.xy / uRes).rgb;
        vec2 gc = floor(gw / ${GRID} + .5) * ${GRID}, gl = gw - gc;
        float px = min(.5 * (fwidth(gw.x) + fwidth(gw.y)), .2), one = px / uFc, gf = smoothstep(11.5, 3., length((gw - uCen) * vec2(${S}, 1.)));
        if (gf > 0.) {
          float ang = 0., hot = 0.;
          for (int i = 0; i < ${WAVES}; i++) {
            if (i >= uWn) break;
            float d = distance(gc, uWv[i].xy), x = uWv[i].z - d; if (x <= 0.) continue;
            float p = clamp(x / 1.25, 0., 1.), w = uWv[i].w * exp(-d * mix(.22, .03, uWt[i].x)), y = x / uWt[i].y;
            ang += uWt[i].x > .5 ? 1.5708 * (1. - pow(1. - p, 2.4) * (1. + 1.4 * p)) : .62 * w * sin(min(x * 1.5, 3.1416));
            hot += w * exp(-y * 1.55) * min(1., y * 6.);
          }
          float pr = uPress.z * (1. - smoothstep(1.1, 2.5, distance(gc, uPress.xy))), nr = exp(-pow(distance(gc, uHot.xy) / 1.7, 2.)) * uHot.z; ang += pr * .14; hot = min(hot, 1.2);
          float ca = cos(ang), sa = sin(ang); vec2 gq = abs(mat2(ca, -sa, sa, ca) * gl);
          float len = .058 * (1. + .95 * min(hot, 1.)), th = max(.0045, one * .55) * (1. + .35 * hot), sd = min(max(gq.x - len, gq.y - th), max(gq.y - len, gq.x - th)), gx = 1. - smoothstep(-px * .5, px * .9, sd);
          vec2 al = abs(gl); float ln = (1. - smoothstep(0., one * 1.1, min(al.x, al.y) - .001)) * smoothstep(.1, .17, max(al.x, al.y)), fg = ln > 0. ? frontGlow(gw) : 0.;
          vec3 add = (mix(vec3(.42, .58, .95) * .30 * uX * (1. - .35 * pr), uHotC * .8, nr) * (1. - min(hot, 1.)) + vec3(1., .68, .24) * 1.45 * hot) * gx + vec3(.95, .72, .42) * ln * fg * .2;
          // 球よけの繰り返しは、線のある画素だけで計算する
          if (add.r > .0004) c += add * gf * ballMask(7.) * textMask().r * (1. - smoothstep(uFog.x, uFog.y, vZ));
        }
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  for (const m of [base, top]) { m.renderOrder = -1; m.frustumCulled = false; }
  scene.add(world, base, top);

  /** 盤より下だけを写す。切る面を全部の材質に持たせず、写す時だけカメラの手前の面を盤に合わせる */
  const plane = new THREE.Plane(), c = new THREE.Vector4(), q = new THREE.Vector4(), kept = new THREE.Matrix4();
  const clipToPlate = (cam: THREE.PerspectiveCamera) => {
    const e = cam.projectionMatrix.elements;
    kept.copy(cam.projectionMatrix);
    plane.normal.set(0, -1, 0);
    plane.constant = 0;
    plane.applyMatrix4(cam.matrixWorldInverse);
    c.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    q.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    c.multiplyScalar(2 / c.dot(q));
    e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w;
  };
  return {
    world,
    setSize(w, h, cssWidth) {
      const k = Math.min(1, (cssWidth * SOFT) / w);
      mirror.setSize(Math.ceil((w * k) / 3), Math.ceil((h * k) / 3));
      under.setSize(Math.ceil((w * k) / 2), Math.ceil((h * k) / 2));
      top.material.uniforms.uRes.value.set(w, h);
      own.uPr.value.set(under.width, under.height);
    },
    prepare(camera, cssWidth, reflect, hidden) {
      const pending = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false; // 影は本番の絵と一緒に描く（ここでは 1 コマ前の影を使う）
      if (reflect) {
        const was = hidden.map((o) => o.visible);
        hidden.forEach((o) => { o.visible = false; });
        top.visible = false;
        world.scale.y = -1;
        camera.layers.set(0);
        uniforms.uFc.value = cssWidth / mirror.width;
        clipToPlate(camera);
        renderer.setRenderTarget(mirror);
        renderer.clear();
        renderer.render(scene, camera);
        camera.projectionMatrix.copy(kept);
        world.scale.y = 1;
        top.visible = true;
        hidden.forEach((o, i) => { o.visible = was[i]; });
      }
      const { background } = scene;
      scene.background = null;
      camera.layers.set(LAYER.plate);
      uniforms.uFc.value = cssWidth / under.width;
      renderer.setRenderTarget(under);
      renderer.render(scene, camera);
      scene.background = background;
      camera.layers.set(0);
      camera.layers.enable(LAYER.models);
      renderer.shadowMap.needsUpdate = pending;
      uFog.value.set(fog.near, fog.far);
    },
    dispose() { mirror.dispose(); under.dispose(); },
  };
}
