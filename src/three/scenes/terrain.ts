/* シーン 5: 地形「明るい谷の先に、夕陽」
   線と点で描いた山並みと川の谷（和歌山県橋本市・紀の川のイメージ）。
   トップ（SceneKind 'terrain'）: 奥の地平線の少し上に、輪郭の柔らかい大きな太陽（光のにじみ付き）。
   空は上が淡い灰白、地平線に近いほど淡い金〜杏色。線は手前ほど紺、奥の稜線ほど暖かい色になる。
   読み込みで太陽が少しだけ昇り（SUN_T 秒。画面に出てから 5 秒以内に止まる）、そのあとは止まる。
   スクロールに合わせてカメラが谷をゆっくり進む（「視差効果を減らす」の端末では、構図の良い位置に固定する）。
   top（/identity のページの頭、SceneKind 'terrainTop'）: 橋本市の上から見下ろす構図で固定する。スクロールでは動かさない。
   空は写らないので太陽は描かず、色も昼のまま。地形は橋本市の位置から外へ立ち上がる。 */

import * as THREE from 'three';
import type { Kit } from '../kit';
import { clamp, damp, easeOut, lerp, smooth } from '../motion';
import { makeNoise, mulberry } from '../noise';
import type { SceneHandle } from '../types';

const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const DEG = Math.PI / 180;

export interface TerrainOptions {
  /** 橋本市の上から見下ろす構図で固定する（/identity） */
  top?: boolean;
}

export function buildTerrain(kit: Kit, opt: TerrainOptions = {}): SceneHandle {
  const top = !!opt.top;
  const sunset = !top;
  const low = kit.low;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 400);

  /* 高さ: 川の谷 + 山並み（乱数の種は固定なので毎回同じ地形） */
  const noise = makeNoise(20250701);
  const fbm = (x: number, z: number, o: number) => { let a = 0.5, f = 1, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; };
  const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const riverX = (z: number) => 3.6 * Math.sin(z * 0.041 + 0.6) + 1.9 * Math.sin(z * 0.097 + 2.1) + 0.5 * Math.sin(z * 0.23);
  function heightFn(x: number, z: number) {
    const d = Math.abs(x - riverX(z));
    const wx = x + 5 * noise(x * 0.018 + 5.2, z * 0.018 - 1.3), wz = z + 5 * noise(x * 0.018 - 7.7, z * 0.018 + 3.1);
    const f = fbm(wx * 0.05, wz * 0.05, 4) * 0.5 + 0.5;
    let rr = 1 - Math.abs(noise(wx * 0.036 + 3.3, wz * 0.036 - 8.1)); rr = rr * rr;
    const peaks = Math.pow(Math.max(0, fbm(wx * 0.085 + 9.1, wz * 0.085 - 4.4, 3)), 1.15) * 4.2;
    const range = 4.6 + 5.0 * ss(7, 26, d);
    const v = Math.pow(ss(1.4, 10.5, d), 1.3);
    const terrace = 0.2 * ss(2.0, 3.6, d) * (1 - ss(4.5, 7, d));
    return v * ((0.2 + 0.8 * (0.55 * f + 0.45 * rr) * 1.3) * range + peaks * ss(3, 9, d)) + terrace + 0.05 * noise(x * 0.6, z * 0.6);
  }
  const X0 = low ? -34 : -46, X1 = -X0, Z0 = 46, Z1 = low ? -104 : -128;
  const step = low ? 1.0 : 0.72;
  const NX = Math.round((X1 - X0) / step) + 1, NZ = Math.round((Z0 - Z1) / step) + 1;
  const HG = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) { const z = Z0 - j * step; for (let i = 0; i < NX; i++) HG[j * NX + i] = heightFn(X0 + i * step, z); }
  function H(x: number, z: number) {
    const fx = Math.min(NX - 1.001, Math.max(0, (x - X0) / step)), fz = Math.min(NZ - 1.001, Math.max(0, (Z0 - z) / step));
    const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
    const a = HG[j * NX + i], b = HG[j * NX + i + 1], c = HG[(j + 1) * NX + i], d = HG[(j + 1) * NX + i + 1];
    return tx + tz <= 1 ? a + (b - a) * tx + (c - a) * tz : d + (c - d) * (1 - tx) + (b - d) * (1 - tz);
  }

  /* 色（sRGB の値をそのまま使う）。夕陽の色はトップの地形だけに使う（uSunOn） */
  const U: Record<string, THREE.IUniform> = {
    uReveal: { value: 400 }, uOrigin: { value: new THREE.Vector2(0, 0) }, uScan: { value: 0 },
    uCam: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) }, uPR: { value: 1 }, uFogD: { value: 1 / 78 },
    uFog: { value: rgb('#F2F3F2') },
    // 川の色: 夕陽の構図では霧が暖かい色になり、青みが消えて灰色に見えるので、少し濃い青にする（top は昼の色のまま）
    uBase: { value: rgb('#F8F9FB') }, uShade: { value: rgb('#DCE3EC') }, uLine: { value: rgb('#1B3A62') }, uWater: { value: rgb(sunset ? WATER_SUN : '#C7D6F3') },
    uPoint: { value: rgb('#26476F') }, uEdge: { value: rgb('#E3A01A') },
    uLightDir: { value: new THREE.Vector3(-0.45, 0.78, 0.42).normalize() }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMouseOn: { value: 0 },
    // 断面線の間隔と等高線の濃さ。top は遠くから見下ろすので、断面線の間を広げ、等高線を濃くする（地図に近づける）
    uLz: { value: top ? TOP_LZ : 0.55 }, uLc: { value: top ? TOP_LC : 1 },
    // 夕陽: 空（天頂・地平線・太陽の方角の地平線）、太陽のにじみと円盤、奥の線の色
    uSunOn: { value: sunset ? 1 : 0 }, uSun: { value: new THREE.Vector3(0, 0.05, -1).normalize() }, uSunR: { value: low ? SUN_R_LOW : SUN_R },
    uSkyTop: { value: rgb(SKY_TOP) }, uSkyHor: { value: rgb(SKY_HOR) }, uSkyGlow: { value: rgb(SKY_GLOW) },
    uHalo: { value: rgb(SUN_HALO) }, uHaze: { value: rgb(SUN_HAZE) }, uSunCore: { value: rgb(SUN_CORE) }, uSunRim: { value: rgb(SUN_RIM) }, uLineFar: { value: rgb(LINE_FAR) },
  };
  const COMMON = /* glsl */`
    uniform float uReveal, uScan, uPR, uFogD, uMouseOn, uSunOn;
    uniform vec2 uOrigin, uRes, uMouse; uniform vec3 uCam, uFog, uSun, uSkyHor, uSkyGlow, uHalo, uHaze, uLineFar;
    float revealF(float d){ float r = clamp((uReveal - d) / 9.0, 0.0, 1.0); return r * r * (3.0 - 2.0 * r); }
    float fogF(float dist){ return 1.0 - exp(-pow(dist * uFogD, 1.5)); }
    float mouseF(vec2 uv){ vec2 d = (uv - uMouse) * vec2(uRes.x / uRes.y, 1.0); return smoothstep(0.24, 0.0, length(d)) * uMouseOn; }
    // 太陽からの角度（rad）
    float sunA(vec3 d){ return acos(clamp(dot(d, uSun), -1.0, 1.0)); }
    // 遠くの地形の霞が、太陽の方角ほど明るくなる割合（近いほど強い。広い光と狭い光の 2 つ）。空のにじみは空のシェーダーの glow
    float haloF(vec3 d){ float a = sunA(d); return exp(-a / 0.075) * 0.56 + exp(-a / 0.26) * 0.2; }
    // 地平線の色: 太陽の方角ほど杏色
    vec3 horizonC(vec3 d){
      vec2 h = normalize(d.xz + vec2(1e-5)), s = normalize(uSun.xz + vec2(1e-5));
      return mix(uSkyHor, uSkyGlow, pow(max(dot(h, s), 0.0), 7.0));
    }
    // 遠くの地形が溶ける色: 地平線の色に、太陽のまわりの霞（uHaze。空のにじみより淡い）を足す（top は昼の霧の色）
    vec3 hazeC(vec3 d){
      vec3 c = mix(horizonC(d), uHaze, clamp(haloF(d), 0.0, 1.0));
      return mix(uFog, c, uSunOn);
    }
  `;

  /* 地形の面: 白い模型のような面に、紺の断面線（z 一定）と淡い等高線。奥ほど線を暖かい色にし、地平線の色に溶かす */
  const terrainMat = new THREE.ShaderMaterial({
    uniforms: U, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: COMMON + `varying vec3 vW; varying vec3 vN;
      void main(){ vec3 p = position; p.y *= revealF(length(p.xz - uOrigin)); vW = p; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: COMMON + `
      uniform vec3 uBase, uShade, uLine, uWater, uLightDir, uEdge; uniform float uLz, uLc; varying vec3 vW; varying vec3 vN;
      void main(){
        float dO = length(vW.xz - uOrigin);
        if (dO > uReveal) discard;
        float dist = distance(vW, uCam);
        vec3 n = normalize(vN);
        vec2 uv = gl_FragCoord.xy / uRes;
        float diff = max(dot(n, uLightDir), 0.0);
        vec3 col = mix(uShade, uBase, 0.35 + 0.65 * diff);
        // 川: 頂点の補間ではなく、ここで川の中心からの距離を計算する（輪郭をくっきりさせる）
        float rx = 3.6 * sin(vW.z * 0.041 + 0.6) + 1.9 * sin(vW.z * 0.097 + 2.1) + 0.5 * sin(vW.z * 0.23);
        float rd = abs(vW.x - rx); float fr = max(fwidth(rd), 1e-4);
        float water = 1.0 - smoothstep(0.55 - fr, 0.55 + fr, rd);
        float bank = 1.0 - smoothstep(0.0, fr * 1.2, abs(rd - 0.55));
        // 夕陽: 奥ほど面に杏色を少し乗せる（明るさは保つ）。川には乗せない（青みを残す）
        float far = smoothstep(16.0, 80.0, dist) * uSunOn;
        col = mix(col, uSkyGlow, far * 0.22 * (1.0 - water));
        vec3 line = mix(uLine, uLineFar, far);
        float cz = vW.z / uLz; float fz = fwidth(cz);
        float lz = (1.0 - smoothstep(0.0, fz * 1.15, abs(fract(cz + 0.5) - 0.5))) * (1.0 - smoothstep(0.3, 0.8, fz));
        float c = vW.y / 0.6; float fc = fwidth(c);
        float lc = (1.0 - smoothstep(0.0, fc * 1.2, abs(fract(c + 0.5) - 0.5))) * (1.0 - smoothstep(0.35, 0.9, fc)) * smoothstep(0.3, 1.2, vW.y);
        float hT = smoothstep(0.2, 9.0, vW.y);
        float la = lz * (0.16 + 0.42 * hT) + lc * (0.05 + 0.08 * hT) * uLc;
        la *= mix(0.5, 1.0, smoothstep(10.0, 26.0, dist));
        la *= 1.0 + 1.5 * mouseF(uv);
        col = mix(col, line, clamp(la, 0.0, 0.8));
        // 夕陽の構図では水を濃くする（暖かい霧の中でも青く見えるように）
        col = mix(col, uWater, water * mix(0.5, 0.74, uSunOn));
        col = mix(col, line, bank * 0.35 * (1.0 - smoothstep(0.4, 1.0, fr)));
        // 登場: 立ち上がる縁だけ、一瞬金色に光る
        col += uEdge * smoothstep(4.0, 0.0, uReveal - dO) * uScan * 0.25;
        vec3 dir = normalize(vW - uCam); dir.y = max(dir.y, 0.0);
        col = mix(col, hazeC(normalize(dir)), fogF(dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  // 3×6 のタイルに分け、画面外のタイルは描かない
  const TX = 3, TZ = 6, tileCols = Math.ceil((NX - 1) / TX), tileRows = Math.ceil((NZ - 1) / TZ);
  for (let tz = 0; tz < TZ; tz++) for (let tx = 0; tx < TX; tx++) {
    const i0 = tx * tileCols, i1 = Math.min(NX - 1, i0 + tileCols), j0 = tz * tileRows, j1 = Math.min(NZ - 1, j0 + tileRows);
    if (i1 <= i0 || j1 <= j0) continue;
    const cols = i1 - i0 + 1, rows = j1 - j0 + 1;
    const pos = new Float32Array(cols * rows * 3), nor = new Float32Array(cols * rows * 3);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const v = ((j - j0) * cols + (i - i0)) * 3, h = HG[j * NX + i];
      pos[v] = X0 + i * step; pos[v + 1] = h; pos[v + 2] = Z0 - j * step;
      const hl = HG[j * NX + Math.max(0, i - 1)], hr = HG[j * NX + Math.min(NX - 1, i + 1)];
      const hn = HG[Math.max(0, j - 1) * NX + i], hs = HG[Math.min(NZ - 1, j + 1) * NX + i];
      const nx = hl - hr, ny = 2 * step, nz = hs - hn, L = Math.hypot(nx, ny, nz);
      nor[v] = nx / L; nor[v + 1] = ny / L; nor[v + 2] = nz / L;
    }
    const idx = new Uint32Array((rows - 1) * (cols - 1) * 6); let p = 0;
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1; idx[p++] = a; idx[p++] = b; idx[p++] = c; idx[p++] = b; idx[p++] = d; idx[p++] = c; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); if (geo.boundingSphere) geo.boundingSphere.radius += 2;
    scene.add(new THREE.Mesh(geo, terrainMat));
  }

  /* 稜線の点（紺の細かい点）。標高 2.2 以上、高いほど濃い。奥ほど線と同じ暖かい色にする */
  const pointMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: COMMON + `attribute float aR; varying float vA; varying float vFar;
      void main(){
        vec3 p = position; float dO = length(p.xz - uOrigin); float hFull = p.y;
        p.y = p.y * revealF(dO) + 0.05;
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        float dist = -mv.z;
        float s = (1.0 + aR * 0.9) * uPR * (11.0 / max(dist, 0.5));
        float a = 0.18 + 0.5 * smoothstep(0.5, 8.0, hFull);
        if (s < 1.0) { a *= s; s = 1.0; }
        gl_PointSize = min(s, 3.0 * uPR);
        vA = a * (1.0 - fogF(dist)) * step(dO, uReveal);
        vFar = smoothstep(16.0, 80.0, dist) * uSunOn;
      }`,
    fragmentShader: `uniform vec3 uPoint, uLineFar; varying float vA; varying float vFar;
      void main(){ vec2 c = gl_PointCoord - 0.5; float soft = 1.0 - smoothstep(0.16, 0.25, dot(c, c)); gl_FragColor = vec4(mix(uPoint, uLineFar, vFar), vA * soft); }`,
  });
  {
    const ps = low ? 0.62 : 0.44;
    const nx = Math.floor((X1 - X0) / ps), nz = Math.floor((Z0 - Z1) / ps), rand = mulberry(7);
    const arr: number[] = [], ar: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = X0 + (i + 0.5 + (rand() - 0.5) * 0.8) * ps, z = Z0 - (j + 0.5 + (rand() - 0.5) * 0.8) * ps, h = H(x, z);
      if (h < 2.2 || rand() > ss(2.2, 9.0, h) * 0.7 + 0.04) continue;
      arr.push(x, h, z); ar.push(rand());
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); geo.setAttribute('aR', new THREE.Float32BufferAttribute(ar, 1));
    geo.computeBoundingSphere();
    const pts = new THREE.Points(geo, pointMat); pts.frustumCulled = false; pts.renderOrder = 1; scene.add(pts);
  }

  /* 空: 天頂の淡い灰白 → 地平線の淡い金・杏色。太陽の円盤とにじみ。地平線より下は遠くの地形と同じ色（top は昼の空） */
  const skyMat = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false, depthTest: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: COMMON + `uniform vec3 uSkyTop, uSunCore, uSunRim; uniform float uSunR; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float e = d.y;
        vec3 hz = hazeC(d);
        float up = pow(smoothstep(-0.01, mix(0.5, 0.26, uSunOn), e), 0.85);
        vec3 col = mix(hz, mix(uFog, uSkyTop, uSunOn), up);
        if (uSunOn > 0.5) {
          float a = sunA(d), r = a / uSunR;
          // 空は、にじみを足す前の地平線の色から作る（にじみは下で 1 回だけ足す。2 回足すと、太陽のまわりが平らに明るくなる）
          col = mix(mix(horizonC(d), uSkyTop, up), hz, smoothstep(0.04, -0.05, e));
          // にじみ: 円盤の縁で最も強く、外へ向かって弱まる（半径の 2 倍あたりまで、まわりの空より明るい）。広く薄い光も足す
          float glow = 0.6 * exp(-max(r - 1.0, 0.0) / 0.75) + 0.13 * exp(-r / 4.0);
          col = mix(col, uHalo, clamp(glow, 0.0, 1.0) * smoothstep(-0.04, 0.02, e));
          // 円盤: 輪郭を柔らかくぼかす。中心から外へ、明るさが一方向に下がる（中心 → 縁 → にじみ → 空）
          float disc = 1.0 - smoothstep(0.84, 1.03, r);
          col = mix(col, mix(uSunCore, uSunRim, smoothstep(0.3, 1.0, r)), disc);
        }
        col = mix(col, hz, smoothstep(0.04, -0.05, e));
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* カメラ: スクロールの進み具合 p（0〜1）で谷を進む */
  const K = low ? K_LOW : K_PC;
  const look = new THREE.Vector3();
  let tIntro = 0, started = false, settled = false, calm = false, prog = 0.3, px = 0, py = 0, pOn = 0;
  let shift = 0, sunAz = 0, lookAz = 0, refAz = 0;
  /* top: 橋本市の上から見下ろす構図（固定）。地形は橋本市の位置から外へ立ち上がる */
  const T = low ? TOP_LOW : TOP_PC;
  if (top) { (U.uOrigin.value as THREE.Vector2).set(HUB_X, HUB_Z); U.uFogD.value = TOP_FOG; }
  else (U.uOrigin.value as THREE.Vector2).set(riverX(-4), -4);
  function placeTop() {
    look.set(HUB_X + T.ax + px * 0.9, T.ly, HUB_Z + T.az - py * 0.6);
    camera.position.set(look.x, look.y + Math.sin(T.pitch) * T.d, look.z + Math.cos(T.pitch) * T.d);
    camera.lookAt(look);
    sky.position.copy(camera.position);
    (U.uCam.value as THREE.Vector3).copy(camera.position);
  }
  function place(p: number) {
    const e = smooth(p);
    const z = lerp(K.z0, K.z1, e);
    const cx = riverX(z) + K.ox + px * 0.8;
    camera.position.set(cx, lerp(K.h0, K.h1, e) + H(cx, z) * 0.4 + py * 0.4, z);
    const lz = z - K.la;
    look.set(riverX(lz) + K.lx + px * 1.6, K.lh + py * 0.8, lz);
    camera.lookAt(look);
    lookAz = Math.atan2(look.x - camera.position.x, camera.position.z - look.z);
    sky.position.copy(camera.position);
    (U.uCam.value as THREE.Vector3).copy(camera.position);
  }
  /** 太陽の方角を決める。基準の構図（STILL_P）で、画面の横 SUN_X の位置に来るようにする（文章の段を避け、幅に合わせる） */
  const ray = new THREE.Vector3();
  function aimSun(w: number) {
    place(STILL_P);
    camera.updateMatrixWorld();
    // 960〜1199px は大きな文の右端が画面の 58〜52% にあるので、太陽を少し右へずらす（1200px 以上は SUN_X_PC）
    const x = w >= 960 ? SUN_X_PC + clamp((1200 - w) / 240, 0, 1) * 0.05 : SUN_X_NARROW;
    ray.set(x * 2 - 1, 0, 0.5).unproject(camera).sub(camera.position);
    sunAz = Math.atan2(ray.x, -ray.z);
    refAz = lookAz;
  }
  /** 太陽の向き。高さは読み込みで SUN_T 秒かけて少し昇り、止まる。
      横の向きは、カメラが谷に沿って向きを変えた分の SUN_FOLLOW_* だけ一緒に動かす */
  let follow = SUN_FOLLOW_NARROW;
  function setSun() {
    const k = settled ? 1 : easeOut(tIntro / SUN_T);
    const el = lerp(SUN_EL0, SUN_EL1, k) * DEG;
    const az = sunAz + (lookAz - refAz) * follow;
    (U.uSun.value as THREE.Vector3).set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  }
  const s: SceneHandle = {
    scene, camera, shadowDirty: false,
    resize(w, h, dw, dh) {
      // PC の段組み（960px 以上）では、谷の中心を画面の右寄り（横長 64%、縦長 62%）に置く（左に文章があるため）
      shift = !top && w >= 960 ? (w / h > 1.15 ? 0.64 : 0.62) : 0.5;
      const fullW = w * shift * 2;
      camera.fov = top ? T.fov : K.fov;
      camera.aspect = fullW / h;
      if (shift !== 0.5) camera.setViewOffset(fullW, h, 0, 0, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      (U.uRes.value as THREE.Vector2).set(dw || w, dh || h); U.uPR.value = (dw || w) / w;
      if (sunset) { follow = !low && w >= 960 ? SUN_FOLLOW_PC : SUN_FOLLOW_NARROW; aimSun(w); setSun(); }
    },
    start() { started = true; },
    isSettled: () => settled || tIntro >= (sunset ? SUN_T : INTRO),
    settle() { settled = true; tIntro = Math.max(INTRO, sunset ? SUN_T : 0); },
    update(dt, input) {
      if (started) tIntro += dt;
      calm = input.calm;
      const ti = settled ? 1 : clamp(tIntro / INTRO, 0, 1);
      // 登場: 地形が手前から奥へ 2.8 秒で立ち上がる
      U.uReveal.value = settled || ti >= 1 ? 400 : 2 + easeOut(ti) * (top ? TOP_REVEAL : 150);
      U.uScan.value = 1 - smooth((ti - 0.7) / 0.3);
      const sunDone = !sunset || settled || tIntro >= SUN_T;
      const hover = input.inside && !calm;
      const tx = hover ? input.nx : 0, ty = hover ? -input.ny : 0, tOn = hover ? 1 : 0;
      px = damp(px, tx, 2.5, dt || 1);
      py = damp(py, ty, 2.5, dt || 1);
      pOn = damp(pOn, tOn, 3, dt || 1);
      // カーソルの位置まで寄り終えたら（離れたときは元に戻り終えたら）、目標の値にそろえる。
      // カーソルを止めている間は描き直さない（ステージは、カーソルが動いたときだけ描き直す）
      if (Math.abs(px - tx) < 1e-3 && Math.abs(py - ty) < 1e-3 && Math.abs(pOn - tOn) < 3e-3) { px = tx; py = ty; pOn = tOn; }
      const ptrStill = px === tx && py === ty && pOn === tOn;
      (U.uMouse.value as THREE.Vector2).set((input.nx + 1) / 2, 1 - (input.ny + 1) / 2); U.uMouseOn.value = pOn;
      let still = true;
      if (top) placeTop();
      else {
        // 「視差効果を減らす」のときは、スクロールでカメラを動かさない（構図の良い位置に固定）
        const target = calm ? STILL_P : clamp(input.progress, 0, 1);
        prog = calm ? target : damp(prog, target, 3, dt || 1);
        if (Math.abs(prog - target) < 2e-4) prog = target;
        still = prog === target;
        place(prog);
        setSun();
      }
      // 登場と太陽が済み、カメラもカーソルへの寄りも止まったら描き直さない（カーソルが乗ったままでも）。
      // スクロールでカメラが動くとき・カーソルが動いたときは、ステージが変化を見て描き直す
      s.idle = ti >= 1 && still && ptrStill;
      s.frozen = s.idle && sunDone;
    },
  };
  return s;
}

/* トップの地形のカメラ。z0 / z1: 進み具合 0 / 1 の位置、h0 / h1: 高さ、ox: 川からの横のずれ、la: 注視点までの距離、lh: 注視点の高さ、lx: 注視点の横のずれ */
// PC の lx は -3（注視点を川の左へ）: 谷の奥が、大きな文の後ろではなく太陽の下に来る
const K_PC = { z0: 30, z1: -10, h0: 9.2, h1: 7.8, ox: -7.2, la: 34, lh: 6.4, lx: -3, fov: 38 };
const K_LOW = { z0: 30, z1: -8, h0: 11.5, h1: 9.5, ox: -2.4, la: 32, lh: 6.0, lx: 0.4, fov: 54 };
const INTRO = 2.8;           // 地形が立ち上がる秒数
/** 「視差効果を減らす」のときに固定する、構図の良い位置 */
const STILL_P = 0.42;
/* 夕陽（トップの地形だけ） */
const SKY_TOP = '#EDEFF2';   // 天頂（淡い灰白）
const SKY_HOR = '#F4EADB';   // 地平線（太陽と反対の方角）
const SKY_GLOW = '#F4DDBB';  // 地平線（太陽の方角。杏色）
/* 太陽の明るさは 中心 SUN_CORE → 縁 SUN_RIM → にじみ SUN_HALO → 空 の順に下がる（縁を空より濃くしない。金の輪に見えるため） */
const SUN_HALO = '#FEF0D6';  // 太陽のにじみ（空。縁のすぐ外で 7 割ほど混ぜる）
const SUN_HAZE = '#FAE5C3';  // 太陽の方角の、遠くの地形の霞（にじみより淡くする。明るくすると、稜線の上に 2 つ目の円が見えるため）
const SUN_CORE = '#FFFAF0';  // 太陽の中心
const SUN_RIM = '#FFF2DA';   // 太陽の縁（中心より少し暗く、すぐ外のにじみより明るい）
const LINE_FAR = '#B88A5E';  // 奥の稜線の線の色（手前は紺 #1B3A62）
const WATER_SUN = '#ABC4EF'; // 夕陽の構図の川の色（top は #C7D6F3）。暖かい霧が混ざっても青く見えるように、濃いめの青
const SUN_R = 2.9 * Math.PI / 180;      // 太陽の見かけの半径（PC）
const SUN_R_LOW = 3.2 * Math.PI / 180;  // 同（スマホ。画角が広いので少し大きく）
const SUN_X_PC = 0.66;       // 基準の構図で、太陽を置く画面の横の位置（PC 1200px 以上。大きな文の右端 ≈ 51% を避け、谷の奥の上に来る。960px で 0.71）
const SUN_X_NARROW = 0.6;    // 同（959px 以下）
const SUN_EL0 = 0.4;         // 太陽の高さ（度）: 読み込みの直後
const SUN_EL1 = 3.1;         // 同: 昇り終えたところ
const SUN_T = 4.2;           // 太陽が昇る秒数（画面に出てから 5 秒以内に止まる）
/** カメラの向きの変化に、太陽の横の向きが付いていく割合。
    PC（960px 以上）は 0.25（太陽はほぼ空に固定。スクロールでカメラが谷を進むと、谷の奥と一緒に右へ動く。
    0 にすると、章に入ってすぐの位置で太陽が大きな文に近づくので、少しだけ付いていく）。
    スマホと 959px 以下は 0.7（画角が狭いので、太陽が画面の外へ出ないように付いていく） */
const SUN_FOLLOW_PC = 0.25;
const SUN_FOLLOW_NARROW = 0.7;
/* top の構図と線（/identity）。d: 注視点からの距離、pitch: 見下ろす角度（rad）、ax / az: 注視点を橋本市の位置からずらす量、ly: 注視点の高さ */
const TOP_PC = { d: 58, pitch: 0.96, fov: 38, ax: -2, az: -6, ly: 1.5 };
const TOP_LOW = { d: 58, pitch: 0.96, fov: 40, ax: -2, az: -6, ly: 1.5 };
const TOP_LZ = 2.0;          // 断面線の間隔（トップは 0.55）
const TOP_LC = 1.8;          // 等高線の濃さ（トップは 1）
const TOP_FOG = 1 / 120;     // 霧（トップは 1 / 78）
const TOP_REVEAL = 64;       // 立ち上がる範囲（橋本市の位置からの距離）
/** 橋本市の位置（/identity の構図の中心）。川から北へ少し離れた所 */
const HUB_Z = -30;
const HUB_X = 3.6 * Math.sin(HUB_Z * 0.041 + 0.6) + 1.9 * Math.sin(HUB_Z * 0.097 + 2.1) + 0.5 * Math.sin(HUB_Z * 0.23) + 6.2;
