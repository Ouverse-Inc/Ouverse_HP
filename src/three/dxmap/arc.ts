/* 画面の例を開いた時に、左の業務の球が並ぶ真鍮の弧と目盛り。カメラのすぐ前に、画面の位置から逆算して置く */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cut, type Uniforms } from './field';
import type { Metals } from './metals';
import { railX, railY } from './rail';

const SEGMENTS = 160, SIDES = 8, MARKS = 108;

export function createArc(scene: THREE.Scene, metals: Metals, u: Uniforms) {
  const group = new THREE.Group(), brass = cut(metals.brass, u, { still: true }), steel = cut(metals.steel, u, { still: true });
  const line = new THREE.Mesh(new THREE.BufferGeometry(), brass), marks = new THREE.Mesh(new THREE.BufferGeometry(), steel);
  for (const m of [line, marks]) { m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; group.add(m); }
  group.visible = false;
  scene.add(group);
  let perMark = 1;
  return {
    group,
    /** place: 1440×810 の位置（y は画面の真ん中から）を世界座標へ */
    build(place: (x: number, y: number) => THREE.Vector3) {
      const y0 = railY(0, 0), y1 = railY(9, 0), at = (y: number, off = 0) => { const q = railX(y), a = Math.atan2(y - 51, q + 268); return place(q + Math.cos(a) * off, y + Math.sin(a) * off); };
      line.geometry.dispose();
      marks.geometry.dispose();
      line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 80 }, (_, i) => at(y0 + ((y1 - y0) * i) / 79))), SEGMENTS, 0.011, SIDES);
      const up = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion();
      const parts = Array.from({ length: MARKS + 1 }, (_, i) => {
        const y = y0 + ((y1 - y0) * i) / MARKS, a = at(y, -4), b = at(y, -4 - (i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5)), g = new THREE.CylinderGeometry(0.006, 0.006, a.distanceTo(b), 6), c = a.clone().add(b).multiplyScalar(0.5);
        return g.applyQuaternion(turn.setFromUnitVectors(up, b.sub(a).normalize())).translate(c.x, c.y, c.z);
      });
      marks.geometry = mergeGeometries(parts)!;
      perMark = marks.geometry.index!.count / (MARKS + 1);
      parts.forEach((g) => g.dispose());
    },
    /** 弧のうち a〜b（0〜1）だけを描く */
    draw(a: number, b: number) {
      group.visible = b > a + 0.1;
      if (!group.visible) return;
      const from = Math.round(a * SEGMENTS), to = Math.round(b * SEGMENTS), first = Math.ceil(a * MARKS), last = Math.floor(b * MARKS);
      line.geometry.setDrawRange(from * SIDES * 6, Math.max(0, to - from) * SIDES * 6);
      marks.geometry.setDrawRange(first * perMark, Math.max(0, last - first + 1) * perMark);
    },
  };
}
