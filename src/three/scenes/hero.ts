/* シーン 1: ヒーロー「部品が積み上がって仕組みになり、最後に AI の部品（金の球）が乗る」 */

import * as THREE from 'three';
import { addReveal, add, baseScene, blob, dial, parallax, rig, type Kit } from '../kit';
import { PI, activity, clamp, damp, dropMotion, easeOut, smooth } from '../motion';
import type { SceneApi, SceneHandle } from '../types';

type Vec3 = [number, number, number];

interface Part {
  grp: THREE.Group;
  mesh: THREE.Mesh;
  rest: THREE.Vector3;
  half: number;
  level: number;
  /** カーソルが乗ったときの小さな跳ね（経過秒） */
  hop: number;
  isAI: boolean;
  /** 形の原点が底面にある（アーチ） */
  anchored: boolean;
  delay: number;
  H: number;
}

export function buildHero(kit: Kit, api: SceneApi = {}): SceneHandle {
  const { m, g } = kit;
  const gm = kit.heroGlass || m; // dpr 3 のスマホではヒーローだけ本物のガラス
  const { scene } = baseScene(kit, { extent: 2.6, mapSize: kit.shadowHero, floor: false, light: [2.4, 7.4, 3.9], key: 2.5, env: 0.8 });
  addReveal(kit, scene, { cells: 15 }, kit.transmission || !!kit.heroGlass);
  const cam = rig({ fov: 24, target: [0, 1.24, 0], radius: 2.5, azim: -0.62, elev: 0.31, pad: 0.98 });
  blob(kit, scene, 4.7, [0, 0.003, 0], 0.22);
  const root = new THREE.Group(); scene.add(root);
  // 台座と目盛り（12 個）。部品が 1 つ乗るごとに 1 つ青くなり、最後は金
  const base = dial(kit, root, { r: 1.95, T: 0.16 });
  const T = base.top;
  const parts: Part[] = [];
  const P = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: Vec3, half: number, level: number, rot: Vec3 = [0, 0, 0], anchored = false) => {
    const grp = new THREE.Group(); grp.position.set(...pos); grp.visible = false; root.add(grp);
    const mesh = add(grp, geo, mat, [0, 0, 0], rot);
    const part: Part = { grp, mesh, rest: new THREE.Vector3(...pos), half, level, hop: 9, isAI: false, anchored, delay: 0, H: 0 };
    parts.push(part);
    return part;
  };
  const slabTop = T + 0.3;
  const A = P(g.rbox(2.35, 0.3, 1.5, 0.06), m.navy, [0, T + 0.15, -0.12], 0.15, 0);
  const B = P(g.rbox(0.98, 0.98, 0.98, 0.07), gm.glass, [-0.66, slabTop + 0.49, -0.3], 0.49, 1);
  const C = P(g.cyl(0.45, 0.98, 0.05), m.cobalt, [0.68, slabTop + 0.49, -0.32], 0.49, 1);
  const L = P(g.torus(0.24, 0.045), m.metal, [-0.4, T + 0.045, 1.02], 0.045, 0, [PI / 2, 0, 0]);
  const D = P(g.sphere(0.26), m.porcelain, [0.04, slabTop + 0.26, 0.36], 0.26, 1);
  const plankY = slabTop + 0.98;
  const F = P(g.rbox(2.3, 0.2, 0.86, 0.05), gm.frost, [0, plankY + 0.1, -0.31], 0.1, 2);
  const E = P(g.rbox(0.42, 0.42, 0.42, 0.05), gm.glassBlue, [1.3, T + 0.21, 0.92], 0.21, 0, [0, 0.55, 0]);
  const top = plankY + 0.2;
  const G = P(g.arch(0.46, 0.22, 0.46), m.cobalt, [-0.48, top, -0.31], 0.26, 3, [0, 0, 0], true);
  const H = P(g.cyl(0.25, 0.52, 0.04), m.navy, [0.66, top + 0.26, -0.31], 0.26, 3);
  const K = P(g.sphere(0.23), gm.glass, [-1.6, T + 0.23, -0.5], 0.23, 0);
  const I = P(g.cyl(0.36, 0.07, 0.03), m.metal, [0.66, top + 0.52 + 0.035, -0.31], 0.035, 4);
  const archTop = top + 0.46 + 0.05;
  const Y = P(g.sphere(0.34), m.gold, [-0.48, archTop + 0.34, -0.31], 0.34, 5);
  Y.isAI = true;

  // 0.15 秒おきに 1 個ずつ落ちる。金の球だけ 0.32 秒遅れる
  const order = [A, B, C, L, D, F, E, G, H, K, I, Y];
  order.forEach((p, i) => { p.delay = 0.2 + i * 0.15 + (p.isAI ? 0.32 : 0); p.H = p.isAI ? 3.0 : 2.6 + p.level * 0.22; });
  const total = order.length, fall = 0.46;
  const doneAt = Y.delay + fall + 0.5;
  // 完成後のカメラの往復（±0.42 rad・20 秒）は 1 往復だけ。その後はカーソルが乗ったときだけ動く
  const motion = activity(doneAt + 20);

  // 金の球が乗った瞬間に広がる輪
  const ringMat = new THREE.MeshBasicMaterial({ color: '#E9AE2C', transparent: true, opacity: 0, depthWrite: false });
  const ring = new THREE.Mesh(g.torus(0.4, 0.01), ringMat);
  ring.rotation.x = PI / 2; ring.position.copy(Y.rest); root.add(ring);

  const ray = new THREE.Raycaster();
  const meshes = parts.map((p) => p.mesh);
  const tmp = new THREE.Vector2();
  let t = 0, started = false, landedCount = -1, spin = 0, explode = 0, exTarget = 0, still = false, shadowDrawn = false;
  let hovered: Part | null = null;

  function layout() {
    let landed = 0;
    for (const p of parts) {
      const mo = dropMotion(t - p.delay, p.H, fall);
      if (mo.landed) landed++;
      p.grp.visible = mo.visible;
      const hopY = p.hop < 0.5 ? Math.sin((p.hop / 0.5) * PI) * 0.18 : 0;
      // 分解図: 段（level）ごとに上へ離し、部品の間にすき間を見せる。横へは少しだけ広げる
      const lift = explode * p.level * 0.4;
      const bottom = p.anchored ? p.rest.y : p.rest.y - p.half;
      p.grp.position.y = (p.anchored ? bottom : bottom + p.half * mo.sy) + mo.y + hopY + lift;
      p.grp.scale.set(mo.sxz, mo.sy, mo.sxz);
      p.grp.rotation.y = mo.landed ? 0 : (1 - clamp((t - p.delay) / fall, 0, 1)) * 0.8;
      const spread = explode * 0.16;
      p.grp.position.x = p.rest.x * (1 + spread);
      p.grp.position.z = p.rest.z * (1 + spread);
    }
    if (landed !== landedCount) {
      landedCount = landed; api.onParts?.(landed, total);
      base.light(landed, landed === total);
    }
    const rt = t - (Y.delay + fall);
    if (rt > 0 && rt < 1.1) { const q = rt / 1.1; ring.scale.setScalar(1 + easeOut(q) * 2.2); ringMat.opacity = (1 - q) * 0.9; ring.position.y = Y.grp.position.y - 0.1; }
    else ringMat.opacity = 0;
  }

  const s: SceneHandle = {
    scene, camera: cam.camera, shadowDirty: true, frozen: false,
    resize(w, h) { cam.st.pad = w < 600 ? 0.9 : 1.04; cam.resize(w, h); },
    start() { started = true; },
    isSettled: () => t >= doneAt,
    // 完成した形（広がる輪が消えたあと）。カメラは正面の構図に戻す
    settle() { if (t < doneAt + 0.8) t = doneAt + 0.8; started = true; if (still) { spin = 0; explode = 0; motion.lt = 0; } layout(); s.shadowDirty = true; },
    setStill(on) { still = on; if (on) { spin = 0; explode = 0; motion.lt = 0; } },
    // 「動きを再生」を押したとき: はじめから組み上げ直す
    replay() { t = 0; started = true; spin = 0; motion.lt = 0; motion.act = 1; motion.hold = doneAt + 20; landedCount = -1; parts.forEach((p) => { p.grp.visible = false; }); s.shadowDirty = true; },
    update(dt, input) {
      if (started) t += dt;
      motion.step(t, dt, input);
      // スクロールで章の外へ出ていく間に、部品が段ごとに離れる（分解図）
      exTarget = still ? 0 : smooth(input.scrollOut * 2.0);
      explode = still ? 0 : damp(explode, exTarget, 6, dt || 1);
      if (!still && t > doneAt - 0.4) spin = Math.min(1, spin + dt * 0.5);
      // calm（「視差効果を減らす」の人が再生したとき）は、カメラを回さない
      const sway = input.calm ? 0 : Math.sin((motion.lt / 20) * PI * 2) * 0.42 * smooth(spin);
      cam.st.oAz = sway + explode * 0.32;
      cam.st.oEl = explode * 0.1;
      cam.st.ty = explode * 0.95;   // 広がった分だけ注視点を上げ、距離を引いて枠に収める
      cam.st.zoom = 1 + explode * 0.34;
      for (const p of parts) p.hop += dt;
      // 完成後、カーソルが乗った部品が小さく跳ねる
      if (input.inside && !input.calm && t > doneAt && !still) {
        tmp.set(input.nx, -input.ny);
        ray.setFromCamera(tmp, cam.camera);
        const hit = ray.intersectObjects(meshes, false)[0];
        const obj = hit ? parts.find((p) => p.mesh === hit.object) ?? null : null;
        if (obj && obj !== hovered && obj.hop > 0.5) obj.hop = 0;
        hovered = obj;
      } else hovered = null;
      layout();
      const hopping = parts.some((p) => p.hop < 0.5);
      const exMoving = Math.abs(explode - exTarget) > 1e-4;
      const moving = (started && t < doneAt + 1.2) || hopping || exMoving;
      s.shadowDirty = moving || !shadowDrawn;
      if (s.shadowDirty) shadowDrawn = true;
      s.idle = !moving && !input.inside;
      s.frozen = !moving && motion.act === 0 && spin >= 1 && !input.inside && Math.abs(cam.st.pAz) < 1e-3 && Math.abs(cam.st.pEl) < 1e-3;
      if (still) cam.place(); else parallax(cam, input, dt || 1, 0.18, 0.05);
    },
  };
  return s;
}
