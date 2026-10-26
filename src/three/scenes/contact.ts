/* お問い合わせの横で浮かぶ立体。約 3 秒浮かんで回ってから、ゆっくり止まる（画面に出てから 5 秒以内）。カーソルが乗ると再び動く */

import * as THREE from 'three';
import { addReveal, add, baseScene, parallax, rig, type Kit } from '../kit';
import { activity, easeOutBack } from '../motion';
import type { SceneHandle } from '../types';

type Vec3 = [number, number, number];

export function buildContact(kit: Kit): SceneHandle {
  const { m, g } = kit;
  const { scene } = baseScene(kit, { shadow: false, env: 0.9, key: 2.2, light: [-3, 5, 5] });
  addReveal(kit, scene, { cells: 12, bg: '#F1F4F9' });
  const cam = rig({ fov: 28, target: [0, 0, 0], radius: 1.7, azim: 0, elev: 0.06, pad: 1.0 });
  const root = new THREE.Group(); scene.add(root);
  // 金の球、ガラスの輪、紺の立方体、すりガラスの板（回さず揺らす）、磁器の球、アルミの輪、青いガラスの立方体
  const defs: [THREE.BufferGeometry, THREE.Material, Vec3, Vec3, boolean?][] = [
    [g.sphere(0.46), m.gold, [0.12, 0.04, 0.1], [0, 0, 0]],
    [g.torus(0.42, 0.13), m.glass, [-0.95, 0.72, -0.2], [0.9, 0.3, 0]],
    [g.rbox(0.62, 0.62, 0.62, 0.08), m.navy, [1.05, -0.7, -0.35], [0.5, 0.6, 0.2]],
    [g.rbox(0.78, 0.5, 0.08, 0.04), m.frost, [-0.82, -0.72, 0.3], [0.2, 0.42, 0.22], true],
    [g.sphere(0.17), m.porcelain, [1.05, 0.85, 0.25], [0, 0, 0]],
    [g.torus(0.22, 0.035), m.metal, [-0.2, -1.05, 0.5], [1.1, 0.2, 0]],
    [g.rbox(0.36, 0.36, 0.36, 0.05), m.glassBlue, [0.55, 0.95, -0.6], [0.4, 0.3, 0.2]],
  ];
  const items = defs.map(([geo, mat, pos, rot, sway], i) => ({
    o: add(root, geo, mat, pos, rot, { cast: false, receive: false }),
    base: new THREE.Vector3(...pos), rot: new THREE.Euler(...rot), ph: i * 1.3, d: i * 0.1, sway: !!sway,
  }));
  let t = 0, started = false;
  const motion = activity(3);
  function layout() {
    const lt = motion.lt;
    items.forEach((it) => {
      it.o.scale.setScalar(Math.max(0.001, easeOutBack((t - it.d) / 0.7, 1.5)));
      it.o.position.set(it.base.x, it.base.y + Math.sin(lt * 0.9 + it.ph) * 0.07, it.base.z);
      if (it.sway) it.o.rotation.set(it.rot.x + Math.sin(lt * 0.5 + it.ph) * 0.12, it.rot.y + Math.sin(lt * 0.36) * 0.28, it.rot.z);
      else it.o.rotation.set(it.rot.x + lt * 0.12, it.rot.y + lt * 0.18, it.rot.z);
    });
  }
  const s: SceneHandle = {
    scene, camera: cam.camera, resize: cam.resize, shadowDirty: false,
    start() { started = true; },
    isSettled: () => t > 1.4,
    settle() { if (t < 1.6) t = 1.6; started = true; layout(); },
    update(dt, input) {
      if (started) t += dt;
      const act = motion.step(t, dt, input);
      layout(); parallax(cam, input, dt || 1, 0.25, 0.12);
      s.idle = t > 1.4 && !input.inside;
      s.frozen = t > 1.4 && act === 0 && !input.inside && Math.abs(cam.st.pAz) < 1e-3;
    },
  };
  return s;
}
