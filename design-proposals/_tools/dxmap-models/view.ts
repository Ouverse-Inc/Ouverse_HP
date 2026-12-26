/* モデルを、サイトと同じ材質・同じガラスの惑星に入れて描く（shots.mjs が開く。サイトには入らない） */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MODEL_SCALE, MODEL_Y, bakeEnvironment, createModelMaterials, createShellMaterial } from '../../../src/three/dxmap/materials';

const W = 1500, H = 1000;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.setClearColor(0x050d1c);
renderer.setScissorTest(true);
document.body.append(renderer.domElement);
const env = bakeEnvironment(renderer);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function planet(url: string, dim: boolean) {
  const { scene: model } = await loader.loadAsync(url);
  createModelMaterials(env, dim).apply(model);
  const g = new THREE.Group();
  const holder = new THREE.Group();
  holder.scale.setScalar(MODEL_SCALE);
  holder.position.y = MODEL_Y;
  holder.add(model);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), createShellMaterial(env));
  shell.renderOrder = 9;
  g.add(holder, shell);
  const s = new THREE.Scene();
  const key = new THREE.PointLight(0xffe2ae, 3.4, 0, 0);
  key.position.set(4, 1, -2);
  s.add(new THREE.AmbientLight(0x7f9fd2, 1.15), key, g);
  return { s, holder };
}

function draw(p: { s: THREE.Scene; holder: THREE.Group }, x: number, y: number, size: number, turn: number, elev: number, dist: number) {
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
  cam.position.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist);
  cam.lookAt(0, -0.02, 0);
  p.holder.rotation.y = turn;
  renderer.setViewport(x, y, size, size);
  renderer.setScissor(x, y, size, size);
  renderer.render(p.s, cam);
}

/** 1 体の確認の 1 枚: 細かい版を 3 方向から大きく、右に軽い版（下の 4 つは入口での大きさ） */
async function sheet(id: string, dim: boolean) {
  const t = performance.now();
  const [full, lite, liteDim] = await Promise.all([planet(`./out/${id}.full.glb?${t}`, false), planet(`./out/${id}.lite.glb?${t}`, false), planet(`./out/${id}.lite.glb?${t}`, true)]);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clear();
  draw(full, 0, 200, 800, 0.25, 0.72, 3.3);           // 業種に入ったときの見え方
  draw(full, 800, 500, 500, 0.25 + 2.1, 0.5, 3.1);
  draw(full, 800, 0, 500, 0.25 - 1.6, 0.3, 2.4);
  draw(lite, 1300, 800, 200, 0.25, 0.6, 2.9);
  [70, 100, 130].reduce((y, px) => { draw(lite, 1330, y, px, 0.25, 0.6, 2.9); return y + px + 20; }, 300);
  if (dim) draw(liteDim, 1330, 100, 130, 0.25, 0.6, 2.9);
}
Object.assign(window, { sheet });
