/* /ai-future の頭の小さな立体: ヒーローの縮小版。
   台座の上に紺の板、ガラスの立方体と青い円柱、すりガラスの板、紺の台、アルミの円盤が積み上がり、最後に金の球（AI）が乗る。
   部品はヒーローと同じ材料・同じ落ち方。目盛りは乗るたびに青く点き、金の球が乗ると最後の 1 つが金になる。
   登場のあとは止まる。カーソルが入ったときだけ、金の球が小さく跳ねて輪が広がる。スクロールには連動させない（読みもののページのため） */

import * as THREE from 'three';
import { addReveal, add, baseScene, blob, dial, parallax, rig, type Kit } from '../kit';
import { PI, activity, clamp, dropMotion, easeOut } from '../motion';
import type { SceneHandle } from '../types';

type Vec3 = [number, number, number];

interface Part {
  grp: THREE.Group;
  rest: THREE.Vector3;
  half: number;
  level: number;
  isAI: boolean;
  delay: number;
  H: number;
}

export function buildFuture(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = baseScene(kit, { extent: 2.3, floor: false, light: [2.4, 7.4, 3.9], key: 2.4, env: 0.8 });
  addReveal(kit, scene, { cells: 13 });
  const cam = rig({ fov: 22, target: [0, 0.88, 0], radius: 1.76, azim: -0.62, elev: 0.31, pad: 1.0 });
  blob(kit, scene, 4.0, [0, 0.003, 0], 0.2);
  const root = new THREE.Group(); scene.add(root);
  const base = dial(kit, root, { r: 1.6, T: 0.14 });
  const T = base.top;
  const parts: Part[] = [];
  const P = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: Vec3, half: number, level: number, rot: Vec3 = [0, 0, 0]) => {
    const grp = new THREE.Group(); grp.position.set(...pos); grp.visible = false; root.add(grp);
    add(grp, geo, mat, [0, 0, 0], rot);
    const part: Part = { grp, rest: new THREE.Vector3(...pos), half, level, isAI: false, delay: 0, H: 0 };
    parts.push(part);
    return part;
  };
  const slabTop = T + 0.26;
  const A = P(g.rbox(1.9, 0.26, 1.2, 0.06), m.navy, [0, T + 0.13, -0.08], 0.13, 0);
  const B = P(g.rbox(0.76, 0.76, 0.76, 0.07), m.glass, [-0.5, slabTop + 0.38, -0.16], 0.38, 1);
  const C = P(g.cyl(0.34, 0.76, 0.05), m.cobalt, [0.52, slabTop + 0.38, -0.18], 0.38, 1);
  const K = P(g.sphere(0.2), m.porcelain, [-1.08, T + 0.2, 0.5], 0.2, 0);
  const E = P(g.rbox(0.34, 0.34, 0.34, 0.05), m.glassBlue, [1.0, T + 0.17, 0.74], 0.17, 0, [0, 0.55, 0]);
  const plankY = slabTop + 0.76;
  const F = P(g.rbox(1.86, 0.16, 0.74, 0.05), m.frost, [0, plankY + 0.08, -0.17], 0.08, 2);
  const top = plankY + 0.16;
  const H = P(g.cyl(0.24, 0.4, 0.04), m.navy, [0.02, top + 0.2, -0.17], 0.2, 3);
  const I = P(g.cyl(0.34, 0.06, 0.03), m.metal, [0.02, top + 0.4 + 0.03, -0.17], 0.03, 4);
  const Y = P(g.sphere(0.3), m.gold, [0.02, top + 0.46 + 0.3, -0.17], 0.3, 5);
  Y.isAI = true;

  // 0.15 秒おきに 1 個ずつ落ちる。金の球だけ 0.32 秒遅れる（ヒーローと同じ間）
  const order = [A, B, C, K, E, F, H, I, Y];
  order.forEach((p, i) => { p.delay = 0.2 + i * 0.15 + (p.isAI ? 0.32 : 0); p.H = p.isAI ? 2.6 : 2.2 + p.level * 0.2; });
  const total = order.length, fall = 0.46, ticks = base.ticks.length;
  const doneAt = Y.delay + fall + 0.5;
  // 完成後に 1 回だけ、視点を 0.14 rad 回して戻す（約 3.4 秒）。その後はカーソルが入ったときだけ動く
  const motion = activity(doneAt + 4);
  const swayFrom = doneAt - 0.6, swayDur = 3.4;

  // 金の球が乗った瞬間（とカーソルが入ったとき）に広がる輪
  const ringMat = new THREE.MeshBasicMaterial({ color: '#E9AE2C', transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.Mesh(g.torus(0.34, 0.009), ringMat);
  ring.rotation.x = PI / 2; ring.position.copy(Y.rest); root.add(ring);

  // ringAt: カーソルが入ってからの秒（輪をもう一度広げる）。9 は「広げない」
  let t = 0, started = false, still = false, lit = -1, hop = 9, ringAt = 9, shadowDrawn = false;

  function layout() {
    let landed = 0;
    for (const p of parts) {
      const mo = dropMotion(t - p.delay, p.H, fall);
      if (mo.landed) landed++;
      p.grp.visible = mo.visible;
      const hopY = p.isAI && hop < 0.55 ? Math.sin((hop / 0.55) * PI) * 0.2 : 0;
      p.grp.position.y = p.rest.y - p.half + p.half * mo.sy + mo.y + hopY;
      p.grp.scale.set(mo.sxz, mo.sy, mo.sxz);
      p.grp.rotation.y = mo.landed ? 0 : (1 - clamp((t - p.delay) / fall, 0, 1)) * 0.8;
    }
    if (landed !== lit) {
      lit = landed;
      // 部品は 9 個、目盛りは 12 個。乗った割合だけ青く点け、金の球が乗ったら最後の 1 つを金にする
      const done = landed === total;
      base.light(done ? ticks : Math.round((landed / total) * (ticks - 1)), done);
    }
    const rl = t - (Y.delay + fall);
    const rt = rl >= 0 && rl < 1.1 ? rl : ringAt;
    if (rt > 0 && rt < 1.1) { const q = rt / 1.1; ring.scale.setScalar(1 + easeOut(q) * 2.0); ringMat.opacity = (1 - q) * 0.85; ring.position.y = Y.grp.position.y - 0.1; }
    else ringMat.opacity = 0;
  }

  const s: SceneHandle = {
    scene, camera: cam.camera, shadowDirty: true, frozen: false,
    resize(w, h) { cam.st.pad = w < 600 ? 0.97 : 1.0; cam.resize(w, h); },
    start() { started = true; },
    isSettled: () => t >= doneAt,
    // 完成した形（広がる輪が消えたあと）。カメラは正面の構図
    settle() { if (t < doneAt + 1.2) t = doneAt + 1.2; started = true; hop = 9; ringAt = 9; if (still) motion.lt = 0; layout(); s.shadowDirty = true; },
    setStill(on) { still = on; if (on) { motion.lt = 0; hop = 9; ringAt = 9; } },
    // 「動きを再生」を押したとき: はじめから組み上げ直す
    replay() { t = 0; started = true; motion.lt = 0; motion.act = 1; motion.hold = doneAt + 4; lit = -1; hop = 9; ringAt = 9; parts.forEach((p) => { p.grp.visible = false; }); s.shadowDirty = true; },
    update(dt, input) {
      if (started) t += dt;
      motion.step(t, dt, input);
      // 完成後、カーソルが入ると金の球が小さく跳ね、輪がもう一度広がる
      if (motion.entered && t > doneAt + 0.6 && !still) { hop = 0; ringAt = -0.22; }
      hop += dt; ringAt += dt;
      // calm（「視差効果を減らす」の人が再生したとき）・静止のときは、カメラを回さない
      cam.st.oAz = still || input.calm ? 0 : Math.sin(PI * clamp((motion.lt - swayFrom) / swayDur, 0, 1)) * 0.14;
      layout();
      const moving = (started && t < doneAt + 1.2) || hop < 0.6 || (ringAt > 0 && ringAt < 1.2);
      s.shadowDirty = moving || !shadowDrawn;
      if (s.shadowDirty) shadowDrawn = true;
      s.idle = !moving && !input.inside;
      s.frozen = !moving && motion.act === 0 && !input.inside && Math.abs(cam.st.pAz) < 1e-3 && Math.abs(cam.st.pEl) < 1e-3;
      if (still) cam.place(); else parallax(cam, input, dt || 1, 0.16, 0.05);
    },
  };
  return s;
}
