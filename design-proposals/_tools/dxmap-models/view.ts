/* モデルを、サイトと同じ光・同じ材質・同じガラスの球に入れて描く（shots.mjs が開く。サイトには入らない） */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { createGlass, sunInGlass } from '../../../src/three/dxmap/glass';
import { createMetals, createModelMaterials, fitInBall } from '../../../src/three/dxmap/materials';
import { setUpStudio } from '../../../src/three/dxmap/studio';

const W = 1500, H = 1000;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
setUpStudio(renderer, scene);
renderer.setScissorTest(true);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const models = createModelMaterials(), metals = createMetals(), shell = createGlass();
// 金の球は、ここには無い
sunInGlass.value.set(0, -9, 0, 0);
const CUT = Math.acos(-0.42);

async function planet(url: string) {
  const { scene: model } = await loader.loadAsync(url);
  const { scale, sink } = fitInBall(model);
  models.apply(model);
  models.floor.value = -sink;
  const g = new THREE.Group(), holder = new THREE.Group();
  holder.scale.setScalar(scale);
  holder.position.y = -sink;
  holder.add(model);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), shell);
  glass.renderOrder = 20;
  g.add(holder, glass, new THREE.Mesh(new THREE.SphereGeometry(0.985, 64, 24, 0, Math.PI * 2, CUT, Math.PI - CUT), metals.ink));
  return { g, holder };
}

function draw(p: { g: THREE.Group; holder: THREE.Group }, x: number, y: number, size: number, turn: number, elev: number, dist: number) {
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
  cam.position.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist);
  cam.lookAt(0, -0.02, 0);
  p.holder.rotation.y = turn;
  scene.add(p.g);
  renderer.setViewport(x, y, size, size);
  renderer.setScissor(x, y, size, size);
  renderer.render(scene, cam);
  scene.remove(p.g);
}

/** 1 体の確認の 1 枚: 細かい版を 3 方向から大きく、右に軽い版（下の 4 つは入口・業務の画面での大きさ）。細かい版が無いものは軽い版で描く */
async function sheet(id: string) {
  const t = performance.now(), lite = await planet(`./out/${id}.lite.glb?${t}`), full = await planet(`./out/${id}.full.glb?${t}`).catch(() => lite);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clear();
  draw(full, 0, 200, 800, 0.25, 0.48, 3.3);           // 業種に入ったときの見え方
  draw(full, 800, 500, 500, 0.25 + 2.1, 0.4, 3.1);
  draw(full, 800, 0, 500, 0.25 - 0.5, 0.3, 2.0);
  draw(lite, 1300, 800, 200, 0.25, 0.48, 2.9);
  [40, 70, 100, 140].reduce((y, px) => { draw(lite, 1330, y, px, 0.25, 0.48, 2.9); return y + px + 20; }, 200);
}
Object.assign(window, { sheet });
