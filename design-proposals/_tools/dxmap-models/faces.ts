/* 裏向きの面が見えている所を数える（faces.mjs が開く。サイトには入らない）
   サイトの材質は表の面しか描かないので、裏向きの面がいちばん手前に来た所は、穴が開いて見える */
import * as THREE from 'three';
import { createLoader } from '../../../src/three/dxmap/loader';
import { PALETTE } from '../../../src/three/dxmap/palette';
import { TILTS, TURNS } from './orient.mjs';

/** 1 回に描く大きさ（px） */
const PX = 256;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setSize(PX, PX);
document.body.append(renderer.domElement);
const gl = renderer.getContext(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20), loader = createLoader((url) => fetch(url).then((r) => r.arrayBuffer()));

/** 赤: 裏なら 1 / 緑: 色の番号 / 青: 明るさ。pocket は、番号の入れ方が違う */
const look = (pocket: boolean) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `attribute vec4 color; varying vec3 vN; flat varying float vTone; void main() { vN = normalize(normalMatrix * normal); vTone = ${pocket ? 'floor(color.a * 16. + .5)' : 'floor(color.r * 255. + .5)'}; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: 'varying vec3 vN; flat varying float vTone; void main() { gl_FragColor = vec4(gl_FrontFacing ? 0. : 1., vTone / 255., .3 + .7 * max(0., dot(vN, normalize(vec3(-.4, .7, .6)))), 1.); }',
});
const looks = { site: look(false), pocket: look(true) };
const raw = new Uint8Array(PX * PX * 4);

async function count(url: string) {
  const model = await loader.load(url), holder = new THREE.Group(), body = model.root.clone(), clear: THREE.Object3D[] = [];
  body.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; if ((o.material as THREE.Material).name !== 'solid') clear.push(o); o.material = url.includes('/pocket/') ? looks.pocket : looks.site; });
  // スマホ用は、大きさと深さがもう頂点に掛かっている
  holder.scale.setScalar(model.fit.scale);
  holder.position.y = url.includes('/pocket/') ? 0 : -model.fit.sink;
  holder.add(body);
  scene.add(holder);
  const by: Record<string, number> = {}, shots: { back: number; data: ImageData }[] = [];
  let all = 0, back = 0;
  for (const tilt of TILTS) for (const turn of TURNS) {
    const a = (tilt * Math.PI) / 180, data = new ImageData(PX, PX);
    camera.position.set(0, Math.sin(a) * 5, Math.cos(a) * 5);
    camera.lookAt(0, 0, 0);
    holder.rotation.y = turn;
    let here = 0;
    // 1 回目は、透けない物だけ（ガラスの奥の裏も数える）。2 回目は、透ける物の裏だけを足す
    for (const pass of [0, 1]) {
      if (pass && !clear.length) break;
      for (const o of clear) o.visible = !!pass;
      renderer.render(scene, camera);
      gl.readPixels(0, 0, PX, PX, gl.RGBA, gl.UNSIGNED_BYTE, raw);
      for (let i = 0; i < raw.length; i += 4) {
        if (!raw[i + 2]) continue;
        const at = ((PX - 1 - Math.floor(i / 4 / PX)) * PX + ((i / 4) % PX)) * 4, tone = PALETTE[raw[i + 1]], bad = raw[i] > 127 && (!pass || tone.kind !== 'solid');
        if (!pass) { all++; data.data.set([raw[i + 2] * 0.55, raw[i + 2] * 0.65, raw[i + 2] * 0.8, 255], at); }
        if (bad) { here++; by[tone.name] = (by[tone.name] ?? 0) + 1; data.data.set([255, 0, 200, 255], at); }
      }
    }
    back += here;
    shots.push({ back: here, data });
  }
  scene.remove(holder);
  // 写しは、向きの違う 3 枚（正面・いちばん多い向き・横）
  const sheet = document.createElement('canvas'), c = sheet.getContext('2d')!, worst = shots.reduce((a, b) => (b.back > a.back ? b : a));
  sheet.width = PX * 2; sheet.height = PX;
  [shots[TURNS.length + 3], worst].forEach((s, i) => c.putImageData(s.data, PX * i, 0));
  return { share: back / all, worst: worst.back / (all / shots.length), by, png: sheet.toDataURL('image/png') };
}
Object.assign(window, { count });
