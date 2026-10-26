/* 形（ジオメトリ）と小さなテクスチャ */

import * as THREE from 'three';
import { PI } from './motion';

type Pt = [number, number];

function latheProfile(points: Pt[], segs: number) {
  const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
  g.computeVertexNormals();
  return g;
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, n: number, out: Pt[]) {
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
}

/** 角の丸い円柱（中心が原点） */
export function roundedCylinder(r: number, h: number, b: number, segs: number) {
  b = Math.min(b, r * 0.5, h * 0.5);
  const p: Pt[] = [[0, -h / 2]];
  arc(r - b, -h / 2 + b, b, -PI / 2, 0, 6, p);
  arc(r - b, h / 2 - b, b, 0, PI / 2, 6, p);
  p.push([0, h / 2]);
  return latheProfile(p, segs);
}

/** 角の丸い円すい（底が y=0） */
export function roundedCone(r: number, h: number, b: number, segs: number) {
  const p: Pt[] = [[0, 0]];
  arc(r - b, b, b, -PI / 2, 0, 5, p);
  const tip = 0.03;
  arc(0, h - tip, tip, 0.25, PI / 2, 5, p);
  p.push([0, h]);
  return latheProfile(p, segs);
}

/** アーチ（xy 平面、脚の下端が y=0、z は中央）。上端は y = R + 2*bevel */
export function archGeometry(R: number, r: number, depth: number, legs = 0, bevel = 0.03) {
  const s = new THREE.Shape();
  s.moveTo(-R, -legs); s.lineTo(-R, 0);
  s.absarc(0, 0, R, PI, 0, true);
  s.lineTo(R, -legs); s.lineTo(r, -legs); s.lineTo(r, 0);
  s.absarc(0, 0, r, 0, PI, false);
  s.lineTo(-r, -legs); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 48 });
  g.translate(0, legs + bevel, -depth / 2);
  g.computeVertexNormals();
  return g;
}

/** 歯車（寝かせた状態。厚みは y 方向） */
export function gearGeometry(R: number, teeth: number, toothDepth: number, thick: number, hole: number) {
  const s = new THREE.Shape();
  const r0 = R - toothDepth;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * PI * 2, p = (PI * 2) / teeth;
    const pts: Pt[] = [[r0, a], [R, a + p * 0.16], [R, a + p * 0.44], [r0, a + p * 0.6]];
    pts.forEach(([rr, aa], k) => {
      const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr;
      if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y);
    });
    for (let k = 1; k <= 3; k++) { const aa = a + p * 0.6 + p * 0.4 * (k / 3); s.lineTo(Math.cos(aa) * r0, Math.sin(aa) * r0); }
  }
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, PI * 2, true); s.holes.push(h);
  const bevel = 0.022;
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -thick / 2); g.rotateX(-PI / 2); g.computeVertexNormals();
  return g;
}

/** 床に落ちる柔らかい影（接地感）の模様 */
export function blobTexture() {
  const S = 256, data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const d = Math.hypot(x + 0.5 - S / 2, y + 0.5 - S / 2) / (S / 2);
    const a = d >= 1 ? 0 : Math.pow(1 - d, 1.6) * (1 - d * d * 0.25);
    const i = (y * S + x) * 4; data[i] = data[i + 1] = data[i + 2] = Math.round(a * 255); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S);
  t.colorSpace = THREE.NoColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}
