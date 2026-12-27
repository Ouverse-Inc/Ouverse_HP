/* dxmap-pocket.mjs が開くページの中身。スマホ版の 3D の部品をそのまま使って、絵を撮る */
import * as THREE from 'three';
import { createLoader, type Read } from '../../src/three/dxmap/loader';
import { createMetals } from '../../src/three/dxmap/metals';
import { CELL, addLights, createShapes, makeBall, rad } from '../../src/three/dxmap/pocket/parts';
import { createSky } from '../../src/three/dxmap/pocket/sky';
import { bakeRoom } from '../../src/three/dxmap/studio';

const read: Read = (url) => fetch(url).then((r) => r.arrayBuffer());

/** 描いた直後の絵を読む。ガラスの光は、濃さ（alpha）より明るいことがある。そのまま書き出すと色が欠けるので、濃さを光まで上げる */
function png(from: HTMLCanvasElement) {
  const { width, height } = from, gl = from.getContext('webgl2')!, raw = new Uint8Array(width * height * 4), to = document.createElement('canvas'), c = to.getContext('2d')!, image = new ImageData(width, height);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = ((height - 1 - y) * width + x) * 4, o = (y * width + x) * 4, a = Math.max(raw[i], raw[i + 1], raw[i + 2], raw[i + 3]);
    for (let k = 0; k < 3; k++) image.data[o + k] = a ? (raw[i + k] / a) * 255 : 0;
    image.data[o + 3] = a;
  }
  to.width = width;
  to.height = height;
  c.putImageData(image, 0, 0);
  return to.toDataURL('image/png');
}

/** 球を 6 列に並べた 1 枚。urls は並びの順の模型、cell は 1 マスの px、tilt は見下ろす角度 */
export async function atlas(urls: string[], cell: number, tilt: number) {
  const canvas = document.createElement('canvas'), rows = Math.ceil(urls.length / 6), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2);
  renderer.setSize(cell * 6, cell * rows, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  renderer.autoClear = false;
  const scene = new THREE.Scene(), load = createLoader(read), Z = 5.5;
  scene.environment = bakeRoom(renderer).texture;
  scene.environmentIntensity = 0.55;
  addLights(scene, [0, 0, 3]);
  const ball = makeBall(scene, createShapes(), createMetals(), [2.6, 4.05, 5.5], { value: new THREE.Vector4(0, 1.36, 0, 1.06) });
  // マスの下の端は、盤に立つ所の少し下
  const half = CELL.size / 2, camera = new THREE.OrthographicCamera(-half, half, CELL.size - CELL.below, -CELL.below, 0.1, 60), a = rad(tilt);
  camera.position.set(0, Math.sin(a) * 20, Z + Math.cos(a) * 20);
  camera.lookAt(0, 0, Z);
  for (const [i, url] of urls.entries()) {
    ball.setModel(await load.load(url));
    ball.put(0, Z, CELL.radius, 0, 1, 0.22);
    ball.light(0, 0);
    ball.twin.visible = false;
    renderer.setViewport((i % 6) * cell, (rows - 1 - Math.floor(i / 6)) * cell, cell, cell);
    renderer.render(scene, camera);
  }
  return png(canvas);
}

/** 入口の 1 枚。R は手前の球の半径（px）。what: hero 手前の球だけ（透ける）/ empty 模型の入っていない手前の球 / rest 手前の球の無い盤 */
export async function still(what: 'hero' | 'empty' | 'rest', picks: number[], modelUrls: string[], atlasUrl: string, width: number, height: number, spot: { x: number; foot: number; R: number }) {
  const shots: string[] = [];
  for (const i of picks) {
    const canvas = document.createElement('canvas'), sky = await createSky({ canvas, count: 24, start: i, tier: 'high', calm: true, modelUrl: (n) => modelUrls[n], atlasUrl, marks: [], read, first: () => 'still', cut: new Promise(() => {}), onMove() {}, onFront() {}, onLost() {} });
    sky.layout({ width, height, sky: spot, industry: spot, rail: null });
    await Promise.all([sky.ready(i - 1), sky.ready(i), sky.ready(i + 1)]);
    await sky.begin(false);
    sky.still(what);
    shots.push(png(canvas));
    sky.dispose();
  }
  return shots;
}
