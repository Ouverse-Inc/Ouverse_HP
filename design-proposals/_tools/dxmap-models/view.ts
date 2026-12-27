/* モデルを、サイトと同じ光・同じ材質・同じガラスの球に入れて描く（shots.mjs が開く。サイトには入らない） */
import * as THREE from 'three';
import { createUniforms } from '../../../src/three/dxmap/field';
import { createMetals } from '../../../src/three/dxmap/metals';
import { createLoader } from '../../../src/three/dxmap/loader';
import { Holder } from '../../../src/three/dxmap/models';
import { TOUCH } from '../../../src/three/dxmap/score';
import { LAYER, setUpStudio } from '../../../src/three/dxmap/studio';
import { createBalls } from '../../../src/three/dxmap/swarm';

const W = 1500, H = 1000;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
document.body.append(renderer.domElement);
const scene = new THREE.Scene(), world = new THREE.Group(), camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
scene.add(world);
// 盤の中央の灯りは、球の外にある物なので消す
setUpStudio(renderer, scene).lamp.intensity = 0;
renderer.shadowMap.autoUpdate = true;
renderer.setScissorTest(true);
camera.layers.enable(LAYER.models);
// 金の球は、ここには無い
const balls = createBalls(world, camera, createMetals(), createUniforms(), { value: new THREE.Vector4(0, -9, 0, 0) }), loader = createLoader((url) => fetch(url).then((r) => r.arrayBuffer()));

async function planet(url: string) {
  const model = await loader.load(url), holder = new Holder(world);
  holder.set(model);
  return holder;
}

function draw(p: Holder, x: number, y: number, size: number, turn: number, elev: number, dist: number, light: number) {
  camera.position.set(0, Math.sin(elev) * dist, Math.cos(elev) * dist);
  camera.lookAt(0, -0.02, 0);
  p.put(0, 0, 0, 1, turn, 0, light, true);
  balls.globe(0, 0, 0, 1, 0, true);
  balls.flush();
  renderer.setViewport(x, y, size, size);
  renderer.setScissor(x, y, size, size);
  renderer.render(scene, camera);
  p.hide();
}

/** 1 体の確認の 1 枚: 細かい版を 3 方向から大きく、右に軽い版（下の 4 つは入口・業務の画面での大きさ） */
async function sheet(id: string) {
  const t = performance.now(), job = id.startsWith('job-'), light = job ? TOUCH.jobLift[0] : TOUCH.lift[0];
  const lite = await planet(`./out/${id}.lite.glbz?${t}`), full = job ? lite : await planet(`./out/${id}.full.glbz?${t}`);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.clear();
  draw(full, 0, 200, 800, 0.25, 0.48, 3.3, light); // 業種に入ったときの見え方
  draw(full, 800, 500, 500, 0.25 + 2.1, 0.4, 3.1, light);
  draw(full, 800, 0, 500, 0.25 - 0.5, 0.3, 2.0, light);
  draw(lite, 1300, 800, 200, 0.25, 0.48, 2.9, light);
  [40, 70, 100, 140].reduce((y, px) => { draw(lite, 1330, y, px, 0.25, 0.48, 2.9, light); return y + px + 20; }, 200);
}
Object.assign(window, { sheet });
