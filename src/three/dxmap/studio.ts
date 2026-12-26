/* 惑星儀の照明。撮影スタジオの光を写り込ませ、左上の手前から主の光、右の奥から青い縁の光を当てる。
   入口・業務・画面の例のどの段でも、同じ光を使う */

import * as THREE from 'three';

export const SPACE = 0x061021;
export const EXPOSURE = 1.25;

/** 写り込みに使う光の板: 幅, 高さ, 位置, 色, 強さ */
const SOFTBOXES: readonly (readonly [number, number, readonly [number, number, number], string, number])[] = [
  [8, 3.4, [-1, 9, 2], '#eaf1ff', 12],
  [1.2, 9, [-9, 3, 1], '#7fa9ff', 9],
  [0.8, 8, [9, 3, -2], '#ffd9a0', 10],
  [7, 0.5, [0, 2.4, -10], '#ffffff', 7],
  [5, 0.35, [3, 5, 9], '#cfe0ff', 5],
  [16, 5, [0, 1.5, 12], '#26406e', 1.2],
];

export interface Studio {
  key: THREE.SpotLight;
  /** 磨いた金属に写す絵を、いまの場面を at から見回して 1 回だけ作る。hide は写さないもの */
  reflect(scene: THREE.Scene, at: THREE.Vector3, hide: readonly THREE.Object3D[]): THREE.Texture;
  dispose(): void;
}

/** renderer と scene を、惑星儀の色と光にする */
export function setUpStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Studio {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const room = new THREE.Scene(), panels = new THREE.Group();
  room.background = new THREE.Color(0x04060a);
  for (const [w, h, at, color, strength] of SOFTBOXES) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide, fog: false }));
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    panels.add(panel);
  }
  room.add(panels);
  const pmrem = new THREE.PMREMGenerator(renderer), made = [pmrem.fromScene(room, 0.012)];
  scene.background = new THREE.Color(SPACE);
  scene.environment = made[0].texture;
  scene.environmentIntensity = 0.55;

  const key = new THREE.SpotLight(0xe8f0ff, 760, 44, 0.62, 0.8, 1.8);
  key.position.set(-6, 13, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0003;
  const rim = new THREE.DirectionalLight(0x5f8dff, 1.6);
  rim.position.set(8, 4, -9);
  scene.add(key, key.target, rim);
  return {
    key,
    reflect(target, at, hide) {
      const was = hide.map((o) => o.visible);
      hide.forEach((o) => { o.visible = false; });
      target.add(panels);
      const shot = pmrem.fromScene(target, 0, 0.05, 60, { size: 512, position: at });
      room.add(panels);
      hide.forEach((o, i) => { o.visible = was[i]; });
      made.push(shot);
      return shot.texture;
    },
    dispose() {
      for (const p of panels.children as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[]) { p.geometry.dispose(); p.material.dispose(); }
      made.forEach((t) => t.dispose());
      pmrem.dispose();
      key.shadow.map?.dispose();
    },
  };
}
