/* 取り組みの小さな立体（白いカードの上）: 吹き出し／研修のボードと円柱／ブラウザ */

import * as THREE from 'three';
import { addReveal, add, baseScene, parallax, rig, type Kit } from '../kit';
import { PI, activity, clamp, easeOut, easeOutBack, everyNth } from '../motion';
import type { SceneHandle } from '../types';

type Vec3 = [number, number, number];

function cardScene(kit: Kit, extent = 2.2) {
  return baseScene(kit, { extent, shadowOpacity: 0.12, env: 0.9, key: 2.2, light: [-2.6, 6, 4] });
}

/* 01 顧客対応の自動化: 磁器の吹き出し、コバルトの吹き出し、金の 3 点 */
export function buildChat(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = cardScene(kit);
  addReveal(kit, scene, { cells: 12 });
  const cam = rig({ fov: 26, target: [0, 0.95, 0], radius: 1.32, azim: -0.4, elev: 0.2, pad: 1.0 });
  const root = new THREE.Group(); scene.add(root);
  const b1 = new THREE.Group(); b1.position.set(-0.32, 1.32, -0.1); root.add(b1);
  add(b1, g.rbox(1.6, 0.6, 0.22, 0.14), m.porcelain);
  add(b1, g.rbox(0.22, 0.22, 0.18, 0.04), m.porcelain, [-0.56, -0.28, 0], [0, 0, PI / 4]);
  add(b1, g.rbox(0.92, 0.06, 0.03, 0.02), m.tick, [-0.16, 0.08, 0.12], [0, 0, 0], { cast: false });
  add(b1, g.rbox(0.62, 0.06, 0.03, 0.02), m.tick, [-0.31, -0.08, 0.12], [0, 0, 0], { cast: false });
  const b2 = new THREE.Group(); b2.position.set(0.42, 0.62, 0.18); root.add(b2);
  add(b2, g.rbox(1.12, 0.48, 0.22, 0.14), m.cobalt);
  add(b2, g.rbox(0.18, 0.18, 0.18, 0.04), m.cobalt, [0.42, -0.22, 0], [0, 0, PI / 4]);
  const dots = [-0.22, 0, 0.22].map((x) => add(b2, g.sphere(0.06), m.gold, [x, 0, 0.13]));
  // 奥に浮かぶガラスの小さな吹き出し
  const b3 = add(root, g.rbox(0.62, 0.36, 0.12, 0.1), m.glass, [0.78, 1.42, -0.5], [0, -0.3, 0]);
  const shadowTick = everyNth();
  let t = 0, started = false;
  // 金の点は数回跳ねたら止まる（約 3 秒。画面に出てから 5 秒以内）。カーソルが乗ると再び跳ねる
  const motion = activity(3);
  function layout() {
    const a = easeOutBack((t - 0.1) / 0.6, 1.5), b = easeOutBack((t - 0.45) / 0.6, 1.5), c = easeOutBack((t - 0.7) / 0.6, 1.5);
    b1.scale.setScalar(Math.max(0.001, a)); b2.scale.setScalar(Math.max(0.001, b)); b3.scale.setScalar(Math.max(0.001, c));
    const lt = motion.lt;
    b1.position.y = 1.32 + Math.sin(lt * 1.4) * 0.04; b2.position.y = 0.62 + Math.sin(lt * 1.4 + 1.6) * 0.04; b3.position.y = 1.42 + Math.sin(lt * 1.1 + 0.8) * 0.05;
    dots.forEach((d, i) => { const ph = (lt * 2.4 - i * 0.28) % 1.6; d.position.y = (ph < 0.5 && ph > 0 ? Math.sin((ph / 0.5) * PI) * 0.08 : 0) * motion.act; });
    root.rotation.y = Math.sin(lt * 0.5) * 0.12;
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t > 1.3,
    settle() { if (t < 1.5) t = 1.5; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      const act = motion.step(t, dt, input);
      layout(); parallax(cam, input, dt || 1);
      const moving = t < 1.3 || act > 0;
      s.shadowDirty = moving ? shadowTick(t < 1.3 ? 1 : 3) : false;
      s.idle = t > 1.3 && !input.inside;
      s.frozen = !moving && !input.inside && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}

/* 02 DX 人材育成支援: ボードとグラフの前に、同じ高さの磁器の円柱を 2 列に並べる */
export function buildTraining(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = cardScene(kit, 2.2);
  addReveal(kit, scene, { cells: 12 });
  const cam = rig({ fov: 26, target: [0, 0.6, -0.05], radius: 1.42, azim: -0.55, elev: 0.4, pad: 1.0 });
  const root = new THREE.Group(); scene.add(root);
  const board = new THREE.Group(); board.position.set(0, 0, -0.62); root.add(board);
  add(board, g.cyl(0.022, 0.8, 0.008), m.metal, [-0.6, 0.4, 0]);
  add(board, g.cyl(0.022, 0.8, 0.008), m.metal, [0.6, 0.4, 0]);
  add(board, g.rbox(1.6, 0.92, 0.07, 0.04), m.porcelain, [0, 1.12, 0]);
  const chart = ([[-0.36, 0.22, m.glassBlue], [-0.12, 0.34, m.cobalt], [0.12, 0.28, m.glassBlue], [0.36, 0.48, m.cobalt]] as const)
    .map(([x, h, mat]) => ({ o: add(board, g.rbox(0.16, h, 0.04, 0.015), mat, [x, 0.84 + h / 2, 0.05], [0, 0, 0], { cast: false }), h }));
  const pin = add(board, g.sphere(0.05), m.gold, [0.36, 0.84 + 0.48 + 0.1, 0.06], [0, 0, 0], { cast: false });
  const seats: { o: THREE.Mesh; d: number }[] = [];
  let k = 0;
  for (const z of [0.12, 0.56]) for (const x of [-0.5, 0, 0.5]) {
    const o = add(root, g.cyl(0.15, 0.24, 0.05), m.porcelain, [x + (z > 0.3 ? 0.1 : -0.06), 0.12, z]);
    seats.push({ o, d: 0.25 + k * 0.07 }); k++;
  }
  const shadowTick = everyNth();
  let t = 0, started = false;
  function layout() {
    board.scale.setScalar(Math.max(0.001, easeOutBack((t - 0.05) / 0.6, 1.3)));
    chart.forEach((c, i) => { const q = Math.max(0.001, easeOutBack((t - 0.5 - i * 0.12) / 0.5, 1.5)); c.o.scale.y = q; c.o.position.y = 0.84 + (c.h * q) / 2; });
    pin.scale.setScalar(Math.max(0.001, easeOutBack((t - 1.1) / 0.4, 2)));
    seats.forEach((q) => { const p = Math.max(0.001, easeOutBack((t - q.d) / 0.5, 1.7)); q.o.scale.set(p, p, p); });
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t >= 1.6,
    settle() { if (t < 1.8) t = 1.8; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      layout(); parallax(cam, input, dt || 1);
      const moving = t < 1.7;
      s.shadowDirty = moving ? shadowTick(1) : false;
      s.idle = !moving && !input.inside;
      s.frozen = s.idle && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}

/* 03 Web サイト制作・運用: 磁器のブラウザ、紺の上部、コバルトの帯、ガラスと磁器のカード、金のボタン、紺のカーソル */
export function buildWeb(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = cardScene(kit, 2.2);
  addReveal(kit, scene, { cells: 12 });
  const cam = rig({ fov: 26, target: [0, 0.98, 0], radius: 1.3, azim: -0.38, elev: 0.16, pad: 1.0 });
  const root = new THREE.Group(); scene.add(root);
  const win = new THREE.Group(); win.position.set(0, 1.0, 0); win.rotation.x = -0.08; root.add(win);
  add(win, g.rbox(2.0, 1.36, 0.08, 0.05), m.porcelain);
  add(win, g.rbox(2.0, 0.2, 0.1, 0.05), m.navy, [0, 0.58, 0.005]);
  [m.gold, m.porcelain, m.metal].forEach((mat, i) => add(win, g.sphere(0.032), mat, [-0.86 + i * 0.1, 0.58, 0.065], [0, 0, 0], { cast: false }));
  const defs: [THREE.BufferGeometry, THREE.Material, Vec3][] = [
    [g.rbox(1.76, 0.36, 0.05, 0.025), m.cobalt, [0, 0.24, 0.06]],
    [g.rbox(0.9, 0.05, 0.04, 0.015), m.tick, [-0.43, -0.03, 0.06]],
    [g.rbox(0.6, 0.05, 0.04, 0.015), m.tick, [-0.58, -0.13, 0.06]],
    [g.rbox(0.54, 0.3, 0.06, 0.03), m.glass, [-0.61, -0.4, 0.07]],
    [g.rbox(0.54, 0.3, 0.06, 0.03), m.porcelain, [0, -0.4, 0.07]],
    [g.rbox(0.54, 0.3, 0.06, 0.03), m.glassBlue, [0.61, -0.4, 0.07]],
    [g.rbox(0.3, 0.1, 0.06, 0.04), m.gold, [0.68, -0.05, 0.08]],
  ];
  const blocks = defs.map(([geo, mat, pos], i) => ({ o: add(win, geo, mat, pos, [0, 0, 0], { cast: false }), base: pos, d: 0.35 + i * 0.13 }));
  const cursor = add(root, g.cone(0.07, 0.2, 0.015), m.navy, [0.5, 0.8, 0.3]);
  const shadowTick = everyNth();
  let t = 0, started = false;
  // カーソルは金のボタンへ 1 回動いて止まる（画面に出てから 5 秒以内）。カーソルが乗ると再び動く
  const motion = activity(3);
  function layout() {
    win.scale.setScalar(Math.max(0.001, easeOutBack(t / 0.6, 1.3)));
    const lt = motion.lt;
    win.position.y = 1.0 + Math.sin(lt * 1.2) * 0.03;
    blocks.forEach((b) => { const p = clamp((t - b.d) / 0.5, 0, 1); b.o.visible = p > 0; b.o.position.set(b.base[0], b.base[1], b.base[2] + (1 - easeOut(p)) * 0.6); b.o.scale.setScalar(Math.max(0.001, easeOutBack(p, 1.5))); });
    // 止まるとき（lt が約 3.45）に、横の位置が金のボタンの上（sin が 0）に戻る速さ
    const ct = Math.max(0, lt - 1.4);
    cursor.position.set(0.68 + Math.sin(ct * 1.53) * 0.18, 0.96 + Math.cos(ct * 2.2) * 0.08, 0.32);
    cursor.rotation.set(0.5, 0, 0.55);
    cursor.visible = t > 1.3;
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t >= 1.9,
    settle() { if (t < 2.0) t = 2.0; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      const act = motion.step(t, dt, input);
      layout(); parallax(cam, input, dt || 1);
      const moving = t < 2 || act > 0;
      s.shadowDirty = moving ? shadowTick(t < 2 ? 1 : 3) : false;
      s.idle = t > 2 && !input.inside;
      s.frozen = !moving && !input.inside && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}
