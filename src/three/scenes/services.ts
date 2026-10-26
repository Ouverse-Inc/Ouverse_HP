/* サービスの 3 つ: ヒーローと同じ台座（文字盤）・紺の板・ガラスの立方体を、別の組み方で使う。
   目盛りは組み上がりに合わせて青く点き、最後の 1 つが金になる（ヒーローと同じ）。
   登場の動きが終わったら止まる。カーソルが乗ったときだけ動く（本文の横で動き続けないように） */

import * as THREE from 'three';
import { addReveal, add, baseScene, blob, dial, parallax, rig, type Kit } from '../kit';
import { PI, activity, clamp, dropMotion, easeOutBack, everyNth, lerp, smooth } from '../motion';
import type { SceneHandle } from '../types';

/* シーン 2: データ活用「伸びる棒グラフと予測の線」 */
export function buildData(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = baseScene(kit, { extent: 2.6, floor: false, light: [-3, 7, 4] });
  addReveal(kit, scene, { cells: 14 });
  const cam = rig({ fov: 26, target: [0, 0.9, 0], radius: 2.12, azim: -0.52, elev: 0.4, pad: 1.0 });
  blob(kit, scene, 4.3, [0, 0.003, 0], 0.18);
  const root = new THREE.Group(); scene.add(root);
  const base = dial(kit, root, { r: 1.8, T: 0.14 });
  add(root, g.rbox(2.96, 0.12, 0.74, 0.04), m.navy, [0, base.top + 0.06, -0.18]);
  const top = base.top + 0.12;
  const xs = [-1.2, -0.6, 0, 0.6, 1.2], hs = [0.5, 0.86, 0.7, 1.14, 1.62];
  const mats = [m.glass, m.cobalt, m.glassBlue, m.cobalt, m.navy];
  const bars = xs.map((x, i) => ({ o: add(root, g.rbox(0.42, hs[i], 0.42, 0.05), mats[i], [x, top + hs[i] / 2, -0.18]), h: hs[i], delay: 0.15 + i * 0.13 }));
  const dots = ([[-1.0, 0.56, m.metal], [-0.56, 0.7, m.porcelain], [-0.12, 0.6, m.glassBlue]] as const)
    .map(([x, z, mat], i) => ({ o: add(root, g.rbox(0.2, 0.2, 0.2, 0.04), mat, [x, base.top + 0.1, z]), delay: 0.05 + i * 0.08 }));
  const pts = xs.map((x, i) => new THREE.Vector3(x, top + hs[i] + 0.3, -0.18));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
  const TS = 120, RS = 10;
  const tube = add(root, new THREE.TubeGeometry(curve, TS, 0.026, RS, false), m.gold, [0, 0, 0], [0, 0, 0], { cast: true, receive: false });
  const tubeCount = TS * RS * 6;
  const knots = pts.map((p) => add(root, g.sphere(0.055), m.gold, [p.x, p.y, p.z]));
  const ball = add(root, g.sphere(0.16), m.gold, [pts[4].x, pts[4].y + 0.2, pts[4].z]);
  const shadowTick = everyNth();
  let t = 0, started = false, hop = 9;
  const end = 2.6;
  // 視点の回転は組み上げのあと少しだけ続け、画面に出てから 5 秒以内に止める
  const motion = activity(end + 0.4);
  function layout() {
    bars.forEach((b) => { const k = Math.max(0.001, easeOutBack((t - b.delay) / 0.7, 1.3)); b.o.scale.y = k; b.o.position.y = top + (b.h * k) / 2; b.o.visible = t > b.delay; });
    dots.forEach((d) => { const p = easeOutBack((t - d.delay) / 0.45, 2); d.o.scale.setScalar(Math.max(0.001, p)); d.o.visible = t > d.delay; });
    // 金の予測線を左から引く
    const lp = smooth((t - 1.0) / 1.1);
    tube.geometry.setDrawRange(0, Math.floor((lp * tubeCount) / (RS * 6)) * RS * 6);
    tube.visible = lp > 0;
    knots.forEach((k, i) => { const p = easeOutBack((lp - i / 4) / 0.12, 2.2); k.scale.setScalar(Math.max(0.001, clamp(p, 0, 1.3))); k.visible = lp >= i / 4 - 0.001 && lp > 0; });
    const bm = dropMotion(t - 2.05, 1.4, 0.4);
    ball.visible = bm.visible;
    // 球は乗ったら止まる。カーソルが乗ったときだけ小さく跳ねる
    const hopY = hop < 0.55 ? Math.sin((hop / 0.55) * PI) * 0.16 : 0;
    ball.position.y = pts[4].y + 0.06 + 0.16 * bm.sy + bm.y + hopY + 0.02;
    ball.scale.set(bm.sxz, bm.sy, bm.sxz);
    base.light(Math.floor(clamp(t / 2.2, 0, 1) * 11) + (bm.landed ? 1 : 0), bm.landed);
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t >= end,
    settle() { if (t < end + 1.5) t = end + 1.5; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      motion.step(t, dt, input);
      if (motion.entered && t > end) hop = 0;
      hop += dt;
      // calm（「視差効果を減らす」の端末）は、視点を回さない
      cam.st.oAz = input.calm ? 0 : Math.sin(motion.lt * 0.32) * 0.16;
      layout(); parallax(cam, input, dt || 1);
      const moving = t < end + 0.2 || hop < 0.6;
      s.shadowDirty = moving ? shadowTick(1) : false;
      s.idle = !moving && !input.inside;
      // calm のときは視点が回らないので、組み上がったら止める
      s.frozen = s.idle && (motion.act === 0 || input.calm) && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}

/* シーン 3: 業務自動化「書類がデータに変わるコンベア」。歯車はアルミ 1 枚を、ベルトの下に半分隠す */
export function buildFlow(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = baseScene(kit, { extent: 2.8, floor: false, light: [-3, 7, 4.5] });
  addReveal(kit, scene, { cells: 14 });
  const cam = rig({ fov: 26, target: [0, 0.92, 0.04], radius: 1.98, azim: -0.5, elev: 0.42, pad: 1.0 });
  blob(kit, scene, 4.6, [0, 0.003, 0], 0.18);
  const root = new THREE.Group(); scene.add(root);
  const base = dial(kit, root, { r: 1.95, T: 0.14 });
  const up = new THREE.Group(); up.position.y = base.top; root.add(up);
  add(up, g.rbox(0.34, 0.7, 0.72, 0.05), m.porcelain, [-1.2, 0.35, 0]);
  add(up, g.rbox(0.34, 0.7, 0.72, 0.05), m.porcelain, [1.2, 0.35, 0]);
  add(up, g.rbox(3.3, 0.22, 0.92, 0.06), m.navy, [0, 0.82, 0]);
  const beltTop = 0.93;
  const rollers = [-1.66, 1.66].map((x) => add(up, g.cyl(0.14, 0.96, 0.03), m.metal, [x, 0.82, 0], [PI / 2, 0, 0]));
  const ridges: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) ridges.push(add(up, g.rbox(0.04, 0.02, 0.8, 0.008), m.tick, [0, beltTop + 0.01, 0], [0, 0, 0], { cast: false }));
  add(up, g.arch(0.62, 0.49, 0.3, 0.84), m.cobalt, [0.05, 0, 0], [0, PI / 2, 0]);
  const lampY = 0.84 + 0.62 + 0.06 + 0.1;
  const lampMat = m.gold.clone(); lampMat.emissive = new THREE.Color('#E9AE2C'); lampMat.emissiveIntensity = 0;
  const lamp = add(up, g.sphere(0.1), lampMat, [0.05, lampY, 0]);
  // 運ばれるもの: すりガラスの書類 → ゲートを通ると青い立方体（データ）
  const items: { paper: THREE.Mesh; cube: THREE.Mesh; off: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const paper = add(up, g.rbox(0.44, 0.06, 0.34, 0.02), m.frost, [0, 0, 0]);
    add(paper, g.rbox(0.44, 0.06, 0.34, 0.02), m.frost, [0.03, 0.07, -0.02], [0, 0.12, 0]);
    const cube = add(up, g.rbox(0.34, 0.34, 0.34, 0.05), m.cobalt, [0, 0, 0]);
    items.push({ paper, cube, off: i / 4 });
  }
  // 歯車: 中心をベルトの下端に置き、上半分をベルトの中に隠す（下に見える半分だけが回る）
  const gear = add(up, g.gear(0.3, 12, 0.07, 0.07, 0.05), m.metal, [-0.62, 0.71, 0.36], [PI / 2, 0, 0]);
  const shadowTick = everyNth();
  let t = 0, started = false, flow = 0;
  const Lb = 3.2, speed = 0.36;
  const motion = activity(3);
  function layout() {
    const intro = smooth(t / 0.9);
    root.scale.setScalar(lerp(0.88, 1, easeOutBack(t / 0.9, 1.2)));
    ridges.forEach((r, i) => { const x = ((i / ridges.length) * Lb + flow) % Lb - Lb / 2; r.position.x = x; r.scale.set(clamp((1.6 - Math.abs(x)) / 0.18, 0, 1), 1, 1); });
    rollers.forEach((r) => { r.rotation.y = -flow / 0.14; });
    let glow = 0;
    items.forEach((it) => {
      const x = ((it.off * Lb + flow) % Lb) - Lb / 2;
      const isData = x > 0.05;
      const edge = clamp((1.55 - Math.abs(x)) / 0.22, 0, 1);
      const pop = Math.exp(-Math.abs(x - 0.05) * 9);
      glow = Math.max(glow, pop);
      it.paper.visible = !isData; it.cube.visible = isData;
      const k = edge * (1 + (isData ? pop * 0.22 : 0));
      it.paper.position.set(x, beltTop + 0.035 + (1 - edge) * 0.3, 0.02);
      it.paper.scale.setScalar(Math.max(0.001, k * intro));
      it.cube.position.set(x, beltTop + 0.17 * Math.max(0.001, k) + (1 - edge) * 0.3, 0);
      it.cube.scale.setScalar(Math.max(0.001, k * intro));
      it.cube.rotation.y = x * 0.6;
    });
    lampMat.emissiveIntensity = glow * 0.8;
    lamp.scale.setScalar(1 + glow * 0.22);
    gear.rotation.y = -flow / 0.3;
    base.light(Math.round(clamp(t / 1.4, 0, 1) * 11) + (t > 1.6 ? 1 : 0), t > 1.6);
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t > 1.2,
    settle() { if (t < 2.2) t = 2.2; if (flow < 0.62) flow = 0.62; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      // ベルトは登場から約 3 秒（書類が 1 枚ゲートを通るまで）流れ、ゆっくり止まる（画面に出てから 5 秒以内）。カーソルが乗ると再び流れる
      const act = motion.step(t, dt, input);
      flow += dt * speed * smooth(t / 0.9) * act;
      layout(); parallax(cam, input, dt || 1);
      const moving = t < 1.2 || act > 0;
      s.shadowDirty = moving ? shadowTick(2) : false;
      s.idle = t > 1.2 && !input.inside;
      s.frozen = !moving && !input.inside && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}

/* シーン 4: DX コンサル「階段と方位磁針」。球は一段ずつ上り、頂上で止まる */
export function buildPath(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = baseScene(kit, { extent: 2.8, floor: false, light: [-3.2, 7, 4.2] });
  addReveal(kit, scene, { cells: 14 });
  const cam = rig({ fov: 26, target: [0, 0.86, 0.1], radius: 2.12, azim: -0.72, elev: 0.44, pad: 1.0 });
  blob(kit, scene, 4.4, [0, 0.003, 0], 0.18);
  const root = new THREE.Group(); scene.add(root);
  const base = dial(kit, root, { r: 1.95, T: 0.14 });
  const up = new THREE.Group(); up.position.y = base.top; root.add(up);
  const n = 5, w = 0.6, gap = 0.02;
  const mats = [m.porcelain, m.porcelain, m.glass, m.cobalt, m.navy];
  const steps: { o: THREE.Mesh; h: number; x: number; delay: number }[] = [];
  for (let i = 0; i < n; i++) {
    const h = 0.26 * (i + 1), x = (i - (n - 1) / 2) * (w + gap);
    steps.push({ o: add(up, g.rbox(w, h, 1.0, 0.05), mats[i], [x, h / 2, -0.15]), h, x, delay: 0.1 + i * 0.12 });
  }
  const last = steps[n - 1];
  const ball = add(up, g.sphere(0.15), m.gold, [steps[0].x, steps[0].h + 0.15, 0.08]);
  const compass = new THREE.Group(); compass.position.set(-1.0, 0, 0.88); compass.scale.setScalar(1.12); up.add(compass);
  add(compass, g.cyl(0.42, 0.14, 0.05), m.porcelain, [0, 0.07, 0]);
  add(compass, g.torus(0.405, 0.03), m.metal, [0, 0.14, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    add(compass, g.rbox(0.035, 0.02, 0.09, 0.008), i === 0 ? m.cobalt : m.tick, [Math.sin(a) * 0.28, 0.142, Math.cos(a) * 0.28], [0, a, 0], { cast: false });
  }
  const needle = new THREE.Group(); needle.position.y = 0.19; compass.add(needle);
  const nGeo = g.cone(0.08, 0.31, 0.015);
  add(needle, nGeo, m.cobalt, [0, 0, 0], [PI / 2, 0, 0]).scale.set(1, 1, 0.42);
  add(needle, nGeo, m.navy, [0, 0, 0], [-PI / 2, 0, 0]).scale.set(1, 1, 0.42);
  add(needle, g.sphere(0.045), m.gold, [0, 0.022, 0]);
  const goal = Math.atan2(last.x - compass.position.x, -0.15 - compass.position.z);
  const shadowTick = everyNth();
  let t = 0, started = false, swayAt = 0.4;
  const climbStart = 1.0, hop = 0.48;
  const climbEnd = climbStart + (n - 1) * hop;
  // 視点の回転は上り終えたあと少しだけ続け、画面に出てから 5 秒以内に止める
  const motion = activity(climbEnd + 0.1);
  function layout() {
    steps.forEach((st) => { const k = Math.max(0.001, easeOutBack((t - st.delay) / 0.6, 1.4)); st.o.scale.y = k; st.o.position.y = (st.h * k) / 2; st.o.visible = t > st.delay; });
    const ct = t - climbStart;
    let bx = steps[0].x, by = steps[0].h, sq = 0, sc = 1;
    if (ct < 0) { sc = Math.max(0.001, easeOutBack((t - 0.6) / 0.4, 2)); ball.visible = t > 0.6; }
    else {
      ball.visible = true;
      const i = Math.floor(ct / hop);
      if (i < n - 1) {
        const q = (ct - i * hop) / hop, a = steps[i], b = steps[i + 1];
        bx = lerp(a.x, b.x, q); by = lerp(a.h, b.h, q) + Math.sin(q * PI) * 0.34;
        sq = q < 0.18 ? 0.16 * (1 - q / 0.18) : 0;
      } else {
        const r = ct - (n - 1) * hop;
        bx = last.x; by = last.h;
        sq = r < 0.6 ? 0.18 * Math.exp(-r * 10) * Math.cos(r * 22) : 0;
      }
    }
    ball.position.set(bx, by + 0.15 * (1 - sq), 0.08);
    ball.scale.set(sc * (1 + sq * 0.5), sc * (1 - sq), sc * (1 + sq * 0.5));
    // 針は揺れてから頂上を向いて止まる。カーソルが乗ると、もう一度揺れて向き直る
    const st = t - swayAt;
    const sw = st > 0 ? Math.exp(-st * 1.6) * Math.cos(st * 7) * 1.4 : 0;
    needle.rotation.y = goal + sw;
    compass.scale.setScalar(1.12 * Math.max(0.001, easeOutBack((t - 0.3) / 0.5, 1.8)));
    base.light(Math.round(clamp(t / climbEnd, 0, 1) * 11) + (t > climbEnd ? 1 : 0), t > climbEnd);
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: true,
    start() { started = true; },
    isSettled: () => t > climbEnd + 0.4,
    settle() { if (t < climbEnd + 4) t = climbEnd + 4; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      motion.step(t, dt, input);
      if (motion.entered && t > climbEnd + 1) swayAt = t;
      // calm（「視差効果を減らす」の端末）は、視点を回さない
      cam.st.oAz = input.calm ? 0 : Math.sin(motion.lt * 0.3) * 0.08;
      layout(); parallax(cam, input, dt || 1);
      const moving = t < climbEnd + 0.8 || t - swayAt < 3;
      s.shadowDirty = moving ? shadowTick(t < 1.2 ? 1 : 2) : false;
      s.idle = !moving && !input.inside;
      // calm のときは視点が回らないので、上り終えたら止める
      s.frozen = s.idle && (motion.act === 0 || input.calm) && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}
