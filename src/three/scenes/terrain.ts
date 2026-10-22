/* シーン 5: 地形「明るい昼の谷を、コバルトと金の光が流れる」
   線と点で描いた山並みと川の谷（和歌山県橋本市・紀の川のイメージ）。
   スクロールに合わせてカメラが谷をゆっくり進む。
   top（/identity のページの頭、SceneKind 'terrainTop'）: 橋本市の上から見下ろす構図で固定する。スクロールでは動かさない。
   地形は橋本市の印から外へ立ち上がり、光の筋は少し流れてから止まる。止まったあとに光るのは橋本市の印だけ。
   top を付けないとき（トップの 01 章）の見た目と動きは変わらない（uTop = 0 で同じ式になる）。 */

import * as THREE from 'three';
import type { Kit } from '../kit';
import { activity, clamp, damp, easeOut, lerp, smooth } from '../motion';
import { makeNoise, mulberry } from '../noise';
import type { SceneApi, SceneHandle } from '../types';

const rgb = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

export interface TerrainOptions {
  /** 橋本市の上から見下ろす構図で固定する（/identity） */
  top?: boolean;
}

export function buildTerrain(kit: Kit, api: SceneApi = {}, opt: TerrainOptions = {}): SceneHandle {
  const top = !!opt.top;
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

  /* 昼の色（sRGB の値をそのまま使う） */
  const U: Record<string, THREE.IUniform> = {
    uTime: { value: 0 }, uReveal: { value: 400 }, uOrigin: { value: new THREE.Vector2(0, 0) }, uScan: { value: 0 },
    uCam: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) }, uPR: { value: 1 }, uFogD: { value: 1 / 78 },
    uSkyTop: { value: rgb('#E6EDF6') }, uSkyHor: { value: rgb('#F5F4EF') }, uFog: { value: rgb('#F2F3F2') },
    uBase: { value: rgb('#F8F9FB') }, uShade: { value: rgb('#DCE3EC') }, uLine: { value: rgb('#1B3A62') }, uWater: { value: rgb('#C7D6F3') },
    uPoint: { value: rgb('#26476F') }, uStream: { value: rgb('#2453D6') }, uHead: { value: rgb('#E3A01A') },
    uSunDir: { value: new THREE.Vector3(-0.45, 0.78, 0.42).normalize() }, uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uMouseOn: { value: 0 }, uFlow: { value: 1 },
    // 断面線の間隔と等高線の濃さ。top は遠くから見下ろすので、断面線の間を広げ、等高線を濃くする（地図に近づける）
    uLz: { value: top ? TOP_LZ : 0.55 }, uLc: { value: top ? TOP_LC : 1 },
    // 橋本市の印の大きさと輪の濃さ。top は遠くから見るので印を大きくし、輪をいつも濃くする（トップは 1 と 0 で前と同じ）
    uPinS: { value: top ? TOP_PIN : 1 }, uPinR: { value: top ? 1 : 0 },
  };
  const COMMON = /* glsl */`
    uniform float uTime, uReveal, uScan, uPR, uFogD, uMouseOn, uFlow;
    uniform vec2 uOrigin, uRes, uMouse; uniform vec3 uCam, uFog;
    float revealF(float d){ float r = clamp((uReveal - d) / 9.0, 0.0, 1.0); return r * r * (3.0 - 2.0 * r); }
    float fogF(float dist){ return 1.0 - exp(-pow(dist * uFogD, 1.5)); }
    float mouseF(vec2 uv){ vec2 d = (uv - uMouse) * vec2(uRes.x / uRes.y, 1.0); return smoothstep(0.24, 0.0, length(d)) * uMouseOn; }
  `;

  /* 地形の面: 白い模型のような面に、紺の断面線（z 一定）と淡い等高線 */
  const terrainMat = new THREE.ShaderMaterial({
    uniforms: U, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    vertexShader: COMMON + `attribute float aRd; varying vec3 vW; varying vec3 vN; varying float vRd;
      void main(){ vec3 p = position; p.y *= revealF(length(p.xz - uOrigin)); vW = p; vN = normal; vRd = aRd; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: COMMON + `
      uniform vec3 uBase, uShade, uLine, uWater, uSunDir, uHead; uniform float uLz, uLc; varying vec3 vW; varying vec3 vN; varying float vRd;
      void main(){
        float dO = length(vW.xz - uOrigin);
        if (dO > uReveal) discard;
        float dist = distance(vW, uCam);
        vec3 n = normalize(vN);
        vec2 uv = gl_FragCoord.xy / uRes;
        float diff = max(dot(n, uSunDir), 0.0);
        vec3 col = mix(uShade, uBase, 0.35 + 0.65 * diff);
        float cz = vW.z / uLz; float fz = fwidth(cz);
        float lz = (1.0 - smoothstep(0.0, fz * 1.15, abs(fract(cz + 0.5) - 0.5))) * (1.0 - smoothstep(0.3, 0.8, fz));
        float c = vW.y / 0.6; float fc = fwidth(c);
        float lc = (1.0 - smoothstep(0.0, fc * 1.2, abs(fract(c + 0.5) - 0.5))) * (1.0 - smoothstep(0.35, 0.9, fc)) * smoothstep(0.3, 1.2, vW.y);
        float hT = smoothstep(0.2, 9.0, vW.y);
        float la = lz * (0.16 + 0.42 * hT) + lc * (0.05 + 0.08 * hT) * uLc;
        la *= mix(0.5, 1.0, smoothstep(10.0, 26.0, dist));
        la *= 1.0 + 1.5 * mouseF(uv);
        col = mix(col, uLine, clamp(la, 0.0, 0.8));
        // 川: 頂点の補間ではなく、ここで川の中心からの距離を計算する（輪郭をくっきりさせる）
        float rx = 3.6 * sin(vW.z * 0.041 + 0.6) + 1.9 * sin(vW.z * 0.097 + 2.1) + 0.5 * sin(vW.z * 0.23);
        float rd = abs(vW.x - rx); float fr = max(fwidth(rd), 1e-4);
        float water = 1.0 - smoothstep(0.55 - fr, 0.55 + fr, rd);
        float bank = 1.0 - smoothstep(0.0, fr * 1.2, abs(rd - 0.55));
        col = mix(col, uWater, water * 0.5);
        col = mix(col, uLine, bank * 0.35 * (1.0 - smoothstep(0.4, 1.0, fr)));
        col += uHead * smoothstep(4.0, 0.0, uReveal - dO) * uScan * 0.25;
        col = mix(col, uFog, fogF(dist));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  // 3×6 のタイルに分け、画面外のタイルは描かない
  const TX = 3, TZ = 6, tileCols = Math.ceil((NX - 1) / TX), tileRows = Math.ceil((NZ - 1) / TZ);
  for (let tz = 0; tz < TZ; tz++) for (let tx = 0; tx < TX; tx++) {
    const i0 = tx * tileCols, i1 = Math.min(NX - 1, i0 + tileCols), j0 = tz * tileRows, j1 = Math.min(NZ - 1, j0 + tileRows);
    if (i1 <= i0 || j1 <= j0) continue;
    const cols = i1 - i0 + 1, rows = j1 - j0 + 1;
    const pos = new Float32Array(cols * rows * 3), nor = new Float32Array(cols * rows * 3), rd = new Float32Array(cols * rows);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const v = ((j - j0) * cols + (i - i0)) * 3, h = HG[j * NX + i];
      pos[v] = X0 + i * step; pos[v + 1] = h; pos[v + 2] = Z0 - j * step; rd[v / 3] = Math.abs(pos[v] - riverX(pos[v + 2]));
      const hl = HG[j * NX + Math.max(0, i - 1)], hr = HG[j * NX + Math.min(NX - 1, i + 1)];
      const hn = HG[Math.max(0, j - 1) * NX + i], hs = HG[Math.min(NZ - 1, j + 1) * NX + i];
      const nx = hl - hr, ny = 2 * step, nz = hs - hn, L = Math.hypot(nx, ny, nz);
      nor[v] = nx / L; nor[v + 1] = ny / L; nor[v + 2] = nz / L;
    }
    const idx = new Uint32Array((rows - 1) * (cols - 1) * 6); let p = 0;
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1; idx[p++] = a; idx[p++] = b; idx[p++] = c; idx[p++] = b; idx[p++] = d; idx[p++] = c; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aRd', new THREE.BufferAttribute(rd, 1)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); if (geo.boundingSphere) geo.boundingSphere.radius += 2;
    scene.add(new THREE.Mesh(geo, terrainMat));
  }

  /* 稜線の点（紺の細かい点）。標高 2.2 以上、高いほど濃い */
  const pointMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: COMMON + `attribute float aR; varying float vA;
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
      }`,
    fragmentShader: `uniform vec3 uPoint; varying float vA;
      void main(){ vec2 c = gl_PointCoord - 0.5; float soft = 1.0 - smoothstep(0.16, 0.25, dot(c, c)); gl_FragColor = vec4(uPoint, vA * soft); }`,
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

  /* 光の筋: 川に沿う 3 本 + 川から集落（点）へ向かう支流。先頭だけ金色に光る */
  const sP: number[] = [], sS: number[] = [], sA: number[] = [], sI: number[] = [], nodeP: number[] = [], nodeA: number[] = [];
  const rnd = mulberry(42);
  function addPath(pts: [number, number, number][], speed: number, phase: number, period: number, kind: number) {
    let s = 0; const base = sS.length;
    for (let i = 0; i < pts.length; i++) {
      if (i) { s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); sI.push(base + i - 1, base + i); }
      sP.push(pts[i][0], pts[i][1], pts[i][2]); sS.push(s); sA.push(speed, phase, period, kind);
    }
    return s;
  }
  const ds = low ? 0.1 : 0.07;
  for (const lane of [{ o: -0.26, sp: 3.2, per: 9.0 }, { o: 0.02, sp: 5.0, per: 15.0 }, { o: 0.28, sp: 4.0, per: 12.0 }]) {
    const pts: [number, number, number][] = [];
    for (let z = Z0; z > Z1 + 4; z -= ds) { const x = riverX(z) + lane.o; pts.push([x, H(x, z) + 0.06, z]); }
    addPath(pts, lane.sp, rnd(), lane.per, 0);
  }
  // 支流（集落へ）。橋本市の印も 1 つの集落として置く
  const PIN_Z = -30, PIN_X = riverX(PIN_Z) + 6.2;
  const pinPos = new THREE.Vector3(PIN_X, H(PIN_X, PIN_Z) + 0.12, PIN_Z);
  const sites: { x: number; z: number; side: number; d: number; k: number }[] = [];
  const NS = low ? 12 : 20;
  for (let i = 0; i < NS; i++) {
    const zs = Z0 - 18 - (i + rnd() * 0.8) * ((Z0 - Z1 - 40) / NS);
    const side = (i % 2 ? 1 : -1) * (rnd() < 0.2 ? -1 : 1), d = 3.2 + rnd() * 6.5;
    sites.push({ x: riverX(zs) + side * d, z: zs, side, d, k: 0 });
  }
  sites.push({ x: PIN_X, z: PIN_Z, side: 1, d: PIN_X - riverX(PIN_Z), k: 1 });
  for (const st of sites) {
    const z0 = st.z + 2 + rnd() * 3, x0 = riverX(z0);
    const cx = x0 + st.side * st.d * 0.3, cz = st.z + 0.8;
    const len0 = Math.hypot(st.x - x0, st.z - z0), n = Math.max(12, Math.ceil(len0 * 1.2 / ds));
    const pts: [number, number, number][] = [];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * st.x, z = u * u * z0 + 2 * u * t * cz + t * t * st.z; pts.push([x, H(x, z) + 0.07, z]); }
    const speed = 1.7 + rnd() * 1.2, phase = st.k ? 0.15 : rnd(), period = len0 * 1.2 + 7 + rnd() * 7;
    const L = addPath(pts, speed, phase, period, 1);
    nodeP.push(st.x, H(st.x, st.z) + 0.1, st.z); nodeA.push(speed, phase, period, L, st.k);
  }
  const STREAM_V = COMMON + `
    attribute float aS; attribute vec4 aP; varying float vB; varying float vA;
    float streamB(){ float delta = fract((uTime * aP.x - aS) / aP.z + aP.y) * aP.z; return exp(-delta / mix(2.2, 1.4, aP.w)); }
    vec4 streamPos(out float dist, out float dO){
      vec3 p = position; dO = length(p.xz - uOrigin);
      p.y = (p.y - 0.06) * revealF(dO) + 0.06;
      vec4 mv = viewMatrix * vec4(p, 1.0); dist = -mv.z; return projectionMatrix * mv;
    }`;
  const streamFrag = `
    uniform vec3 uStream, uHead; uniform float uGlow; varying float vB; varying float vA;
    void main(){
      float soft = 1.0;
      if (uGlow > 0.5) { vec2 c = gl_PointCoord - 0.5; float r2 = dot(c, c) * 4.0; soft = exp(-r2 * 3.5) * max(0.0, 1.0 - r2); }
      vec3 col = uGlow > 0.5 ? uHead : mix(uStream, uHead, smoothstep(0.55, 0.95, vB));
      gl_FragColor = vec4(col, vA * soft);
    }`;
  const lineMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uGlow: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: STREAM_V + `
      void main(){ float dist, dO; gl_Position = streamPos(dist, dO); float b = streamB() * uFlow; vB = b;
        vA = (mix(0.32, 0.16, aP.w) + 0.68 * b) * (1.0 - fogF(dist * 0.85)) * revealF(dO + 8.0); }`,
    fragmentShader: streamFrag,
  });
  const glowMat = new THREE.ShaderMaterial({
    uniforms: { ...U, uGlow: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: STREAM_V + `
      void main(){ float dist, dO; gl_Position = streamPos(dist, dO); float b = streamB() * uFlow; vB = b;
        vA = pow(b, 1.4) * 0.85 * (1.0 - fogF(dist * 0.85)) * revealF(dO + 8.0);
        gl_PointSize = b < 0.62 ? 0.0 : max(2.0, (2.5 + 7.0 * b * b) * uPR * clamp(10.0 / dist, 0.35, 1.25)); }`,
    fragmentShader: streamFrag,
  });
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sP, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(sS, 1)); sg.setAttribute('aP', new THREE.Float32BufferAttribute(sA, 4));
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', sg.attributes.position); lg.setAttribute('aS', sg.attributes.aS); lg.setAttribute('aP', sg.attributes.aP); lg.setIndex(sI);
  const trails = new THREE.LineSegments(lg, lineMat); trails.frustumCulled = false; trails.renderOrder = 2;
  const glows = new THREE.Points(sg, glowMat); glows.frustumCulled = false; glows.renderOrder = 3;
  scene.add(trails, glows);
  // 集落の印: 紺の小さな輪。光が届くと金色に光る
  const nodeMat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: COMMON + `uniform float uPinS; attribute vec4 aP; attribute float aK; varying float vF; varying float vA; varying float vK;
      void main(){
        vec3 p = position; float dO = length(p.xz - uOrigin); p.y = (p.y - 0.1) * revealF(dO) + 0.1;
        vec4 mv = viewMatrix * vec4(p, 1.0); float dist = -mv.z; gl_Position = projectionMatrix * mv;
        float delta = fract((uTime * aP.x - aP.w) / aP.z + aP.y) * aP.z; vF = exp(-delta / 1.6) * uFlow; vK = aK;
        vA = (1.0 - fogF(dist)) * revealF(dO + 10.0);
        gl_PointSize = (8.0 + 12.0 * vF + 8.0 * aK * uPinS) * uPR * clamp(10.0 / dist, 0.4, 1.3);
      }`,
    fragmentShader: `uniform vec3 uLine, uHead; uniform float uPinR; varying float vF; varying float vA; varying float vK;
      void main(){
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float ring = smoothstep(0.12, 0.0, abs(r - 0.74)) * (0.5 + 0.5 * max(vF, vK * uPinR));
        float core = smoothstep(0.32, 0.12, r);
        vec3 col = mix(uLine, uHead, max(vF, vK));
        gl_FragColor = vec4(col, (ring * 0.85 + core) * vA);
      }`,
  });
  const nodeK: number[] = []; for (let i = 0; i < nodeA.length; i += 5) nodeK.push(nodeA[i + 4]);
  const nodeA4: number[] = []; for (let i = 0; i < nodeA.length; i += 5) nodeA4.push(nodeA[i], nodeA[i + 1], nodeA[i + 2], nodeA[i + 3]);
  const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(nodeP, 3)); ng.setAttribute('aP', new THREE.Float32BufferAttribute(nodeA4, 4)); ng.setAttribute('aK', new THREE.Float32BufferAttribute(nodeK, 1));
  const nodes = new THREE.Points(ng, nodeMat); nodes.frustumCulled = false; nodes.renderOrder = 4; scene.add(nodes);
  // top: 大きくした印が手前の斜面に欠けないように、地形の奥行きを無視して描く
  if (top) nodeMat.depthTest = false;

  /* 空: 天頂の淡い青 → 地平線の温かい白 */
  const skyMat = new THREE.ShaderMaterial({
    uniforms: U, depthWrite: false, depthTest: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uSkyTop, uSkyHor, uFog; varying vec3 vDir;
      void main(){ vec3 d = normalize(vDir); float e = d.y;
        vec3 col = mix(uSkyHor, uSkyTop, pow(smoothstep(-0.02, 0.5, e), 0.8));
        col = mix(col, uFog, smoothstep(0.04, -0.05, e));
        gl_FragColor = vec4(col, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat);
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* カメラ: スクロールの進み具合 p（0〜1）で谷を進む */
  const K = low
    ? { z0: 30, z1: -8, h0: 11.5, h1: 9.5, ox: -2.4, la: 32, lh: 2.6, lx: 0.4, fov: 54 }
    : { z0: 30, z1: -10, h0: 9.2, h1: 7.8, ox: -7.2, la: 34, lh: 3.1, lx: 1.2, fov: 38 };
  const look = new THREE.Vector3(), tmpV = new THREE.Vector3();
  let time = 0, tIntro = 0, started = false, settled = false, still = false, prog = 0.3, px = 0, py = 0, pOn = 0;
  let cssW = 1, cssH = 1, shift = 0;
  const INTRO = 2.8;
  /** 「視差効果を減らす」のときに固定する、構図の良い位置 */
  const STILL_P = 0.42;
  /* top: 橋本市の上から見下ろす構図（固定）。地形は印から外へ立ち上がる */
  const T = low ? TOP_LOW : TOP_PC;
  let flow = activity(TOP_HOLD);
  if (top) { (U.uOrigin.value as THREE.Vector2).set(PIN_X, PIN_Z); U.uFogD.value = TOP_FOG; }
  else (U.uOrigin.value as THREE.Vector2).set(riverX(-4), -4);
  function placeTop() {
    look.set(PIN_X + T.ax + px * 0.9, T.ly, PIN_Z + T.az - py * 0.6);
    camera.position.set(look.x, look.y + Math.sin(T.pitch) * T.d, look.z + Math.cos(T.pitch) * T.d);
    camera.lookAt(look);
    sky.position.copy(camera.position);
    (U.uCam.value as THREE.Vector3).copy(camera.position);
  }
  function place(p: number) {
    const e = smooth(p);
    const z = lerp(K.z0, K.z1, e) + (still ? 0 : Math.sin(time * 0.05) * 0.5);
    const cx = riverX(z) + K.ox + px * 0.8;
    camera.position.set(cx, lerp(K.h0, K.h1, e) + H(cx, z) * 0.4 + py * 0.4, z);
    const lz = z - K.la;
    look.set(riverX(lz) + K.lx + px * 1.6, K.lh + py * 0.8, lz);
    camera.lookAt(look);
    sky.position.copy(camera.position);
    (U.uCam.value as THREE.Vector3).copy(camera.position);
  }
  const s: SceneHandle = {
    scene, camera, shadowDirty: false,
    resize(w, h, dw, dh) {
      cssW = w; cssH = h;
      // PC の段組み（960px 以上）では、谷の中心を画面の右寄り（横長 64%、縦長 62%）に置く（左に文章があるため）
      shift = !top && w >= 960 ? (w / h > 1.15 ? 0.64 : 0.62) : 0.5;
      const fullW = w * shift * 2;
      camera.fov = top ? T.fov : K.fov;
      camera.aspect = fullW / h;
      if (shift !== 0.5) camera.setViewOffset(fullW, h, 0, 0, w, h); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
      (U.uRes.value as THREE.Vector2).set(dw || w, dh || h); U.uPR.value = (dw || w) / w;
    },
    start() { started = true; },
    isSettled: () => settled || tIntro >= INTRO,
    settle() { settled = true; tIntro = INTRO; if (time < 7.4) time = 7.4; },
    setStill(on) { still = on; },
    update(dt, input) {
      if (started) { tIntro += dt; if (!still) time += dt; }
      const ti = settled ? 1 : clamp(tIntro / INTRO, 0, 1);
      // 登場: 地形が手前から奥へ 2.8 秒で立ち上がる。光の筋はその後半から流れ始める
      U.uReveal.value = settled || ti >= 1 ? 400 : 2 + easeOut(ti) * (top ? TOP_REVEAL : 150);
      U.uScan.value = 1 - smooth((ti - 0.7) / 0.3);
      U.uTime.value = time;
      U.uFlow.value = smooth((ti - 0.35) / 0.5);
      if (top) { updateTop(dt, input, ti); return; }
      // 「視差効果を減らす」のときは、スクロールでカメラを動かさない（構図の良い位置に固定）
      const fixed = still || input.calm;
      const target = fixed ? STILL_P : clamp(input.progress, 0, 1);
      prog = fixed ? target : damp(prog, target, 3, dt || 1);
      const pin = input.inside && !still && !input.calm;
      px = damp(px, pin ? input.nx : 0, 2.5, dt || 1);
      py = damp(py, pin ? -input.ny : 0, 2.5, dt || 1);
      pOn = damp(pOn, pin ? 1 : 0, 3, dt || 1);
      (U.uMouse.value as THREE.Vector2).set((input.nx + 1) / 2, 1 - (input.ny + 1) / 2); U.uMouseOn.value = pOn;
      place(prog);
      if (api.onPin) {
        camera.updateMatrixWorld();
        tmpV.copy(pinPos).project(camera);
        const vis = tmpV.z < 1 && tmpV.x > -0.95 && tmpV.x < 0.95 && tmpV.y > -0.8 && tmpV.y < 0.75 && U.uReveal.value > 60;
        api.onPin((tmpV.x + 1) / 2 * cssW, (1 - tmpV.y) / 2 * cssH, vis);
      }
      // 光の筋だけが流れている（カメラが止まっている）ときは 30fps に落とす
      s.idle = ti >= 1 && Math.abs(prog - target) < 1e-3 && pOn < 0.01 && Math.abs(px) < 1e-3;
    },
  };
  /* top: スクロールでは動かさない。光の筋は TOP_HOLD 秒流れてから止まり、カーソルが乗ったときだけ流れる。
     「視差効果を減らす」の完成形では光の筋を流さない（光るのは橋本市の印だけ） */
  function updateTop(dt: number, input: Parameters<SceneHandle['update']>[1], ti: number) {
    const act = flow.step(tIntro, dt, input);
    U.uFlow.value = still ? 0 : smooth((ti - 0.35) / 0.5) * act;
    const hover = input.inside && !still && !input.calm;
    px = damp(px, hover ? input.nx : 0, 2.5, dt || 1);
    py = damp(py, hover ? -input.ny : 0, 2.5, dt || 1);
    pOn = damp(pOn, hover ? 1 : 0, 3, dt || 1);
    if (!hover && pOn < 0.003) { pOn = 0; if (Math.abs(px) < 1e-3) px = 0; if (Math.abs(py) < 1e-3) py = 0; }
    (U.uMouse.value as THREE.Vector2).set((input.nx + 1) / 2, 1 - (input.ny + 1) / 2); U.uMouseOn.value = pOn;
    placeTop();
    if (api.onPin) {
      camera.updateMatrixWorld();
      tmpV.copy(pinPos).project(camera);
      const vis = tmpV.z < 1 && Math.abs(tmpV.x) < 0.92 && Math.abs(tmpV.y) < 0.92 && U.uReveal.value > 12;
      api.onPin((tmpV.x + 1) / 2 * cssW, (1 - tmpV.y) / 2 * cssH, vis);
    }
    s.idle = ti >= 1 && pOn === 0 && px === 0 && py === 0;
    s.frozen = s.idle && (act === 0 || still);
  }
  // 「3Dの動きを再生」: 橋本市の印から地形を立ち上げ直す
  if (top) s.replay = () => { settled = false; tIntro = 0; flow = activity(TOP_HOLD); };
  return s;
}

/* top の構図と線（/identity）。d: 注視点からの距離、pitch: 見下ろす角度（rad）、ax / az: 注視点を印からずらす量、ly: 注視点の高さ */
const TOP_PC = { d: 58, pitch: 0.96, fov: 38, ax: -2, az: -6, ly: 1.5 };
const TOP_LOW = { d: 58, pitch: 0.96, fov: 40, ax: -2, az: -6, ly: 1.5 };
const TOP_LZ = 2.0;          // 断面線の間隔（トップは 0.55）
const TOP_LC = 1.8;          // 等高線の濃さ（トップは 1）
const TOP_FOG = 1 / 120;     // 霧（トップは 1 / 78）
const TOP_HOLD = 7;          // 光の筋が流れる秒数
const TOP_PIN = 5;           // 橋本市の印の大きさ（トップは 1）
const TOP_REVEAL = 64;       // 立ち上がる範囲（印からの距離）
