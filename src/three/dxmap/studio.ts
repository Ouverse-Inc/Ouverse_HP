/* 惑星儀の照明。撮影スタジオの光を写り込ませ、左上の手前から主の光、右の奥から青い縁の光を当てる。
   入口・業種・画面の例のどの段でも、同じ光を使う（強さだけを engine.ts が変える） */

import * as THREE from 'three';
import { SPACE } from './palette';
import { GLEAM } from './score';

/** 描き分けの層。模型は盤への写り込みに描かない。盤の下描きは、盤だけを描く */
export const LAYER = { models: 1, plate: 2 };

/** 写り込みに使う光の板: 幅, 高さ, 位置, 色, 強さ */
const SOFTBOXES: readonly (readonly [number, number, readonly [number, number, number], string, number])[] = [
  [8, 3.4, [-1, 9, 2], '#eaf1ff', 12],
  [1.2, 9, [-9, 3, 1], '#7fa9ff', 9],
  [0.8, 8, [9, 3, -2], '#ffd9a0', 10],
  [7, 0.5, [0, 2.4, -10], '#ffffff', 7],
  [5, 0.35, [3, 5, 9], '#cfe0ff', 5],
  [16, 5, [0, 1.5, 12], '#26406e', 1.2],
];

/** 金属とガラスに写り込む、撮影スタジオの絵を作る */
export function bakeRoom(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const room = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer);
  room.background = new THREE.Color(0x04060a);
  const panels = SOFTBOXES.map(([w, h, at, color, strength]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide }));
    p.position.set(...at);
    p.lookAt(0, 0, 0);
    room.add(p);
    return p;
  });
  const baked = pmrem.fromScene(room, 0.012);
  pmrem.dispose();
  for (const p of panels) { p.geometry.dispose(); p.material.dispose(); }
  return baked;
}

export interface Studio {
  key: THREE.SpotLight; rim: THREE.DirectionalLight;
  /** 画面の例を開いた時に、左へ並んだ球だけを照らす光 */
  fill: THREE.DirectionalLight;
  /** 盤の中央の暖かい光 */
  lamp: THREE.PointLight;
  /** 盤を走る光の頭に付けて、まわりを照らす [金, 銀] */
  sparks: readonly THREE.PointLight[];
  /** 写り込みの絵を作る。描画面が失われた後にもう一度呼ぶ */
  light(): void;
  dispose(): void;
}

export function setUpStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene): Studio {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.background = new THREE.Color(SPACE);
  scene.fog = new THREE.Fog(SPACE, 17, 33);
  scene.environmentIntensity = 0.55;

  const key = new THREE.SpotLight(0xe8f0ff, 760, 44, 0.62, 0.8, 1.8);
  key.position.set(-6, 13, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight(0x5f8dff, 1.6), fill = new THREE.DirectionalLight(0xe8f0ff, 0), lamp = new THREE.PointLight(0xffc27a, 4.6, 9, 1.9);
  rim.position.set(8, 4, -9);
  fill.position.set(-6, 13, 9);
  const sparks = [0xffc27a, 0x9fc4ff].map((color) => new THREE.PointLight(color, 0, GLEAM.lamp[1], GLEAM.lamp[2]));
  for (const l of [key, rim, lamp, ...sparks]) l.layers.enable(LAYER.plate);
  scene.add(key, key.target, rim, fill, lamp, ...sparks);

  let baked: THREE.WebGLRenderTarget | null = null;
  const light = () => {
    baked?.dispose();
    baked = bakeRoom(renderer);
    scene.environment = baked.texture;
  };
  light();
  return { key, rim, fill, lamp, sparks, light, dispose() { baked?.dispose(); key.dispose(); } };
}
