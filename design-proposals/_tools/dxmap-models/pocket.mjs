// スマホ・タブレット用の模型を作る。使い方: node pocket.mjs [id …]（id を省くと、業種と業務の全部。5 つずつ並べて流す）
//   入り: src/assets/dxmap/<id>.lite.glbz（bake.mjs が作る軽い版）
//   出し: src/assets/dxmap/pocket/<id>.glbz（業種の 24）/ out/pocket/<id>.glbz（業務の 16。絵 jobs.webp を撮るときだけ使う）
// 軽い版との違い: 影を実行時に計算しない。まわりの遮り（やわらかい影）と主の光の影を、頂点の色に焼き込む。
//   COLOR_0 の rgb = 影まで掛けた色の平方根（8 ビットでも暗い所が割れないように。読む側で 2 乗する）、a = パレットの番号 / 16。
//   球の内側いっぱいに入る倍率と深さは、先に頂点へ掛けておく。extras.fit の倍率は 1 で、床の深さだけを残す。
import { spawn } from 'node:child_process';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { PALETTE } from '../../../src/three/dxmap/palette.ts';
import { gltfpack, readGlb, writeGlb } from './bake.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url)), SITE = fileURLToPath(new URL('../../../src/assets/dxmap/', import.meta.url)), OUT = join(HERE, 'out/pocket/');
/** 奥が透ける物。影を焼かず、別のメッシュにする */
const CLEAR = new Set(['glass', 'mesh', 'water']);
/** 主の光の向き（studio.ts の key） */
const KEY = new THREE.Vector3(-6, 13, 5).normalize();
/** 床の青を沈める割合（models.ts の床と同じ考え） */
const FLOOR_TINT = [0.2, 0.27, 0.4];
/** 床の三角形を、影が出る細かさまで割る長さ */
const FLOOR_EDGE = 0.1;
const golden = (n, at) => Array.from({ length: n }, (_, i) => at(Math.sqrt((i + 0.5) / n), i * 2.399963));
/** 半球に散らした向き。遮りを数える */
const SKY_DIRS = golden(56, (r, a) => [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
/** 主の光のまわりに少し散らした向き。影の縁をやわらかくする */
const SUN_DIRS = (() => {
  const t = new THREE.Vector3(1, 0, 0).cross(KEY).normalize(), b = KEY.clone().cross(t);
  return golden(14, (r, a) => KEY.clone().addScaledVector(t, r * 0.16 * Math.cos(a)).addScaledVector(b, r * 0.16 * Math.sin(a)).normalize());
})();

/** 三角形の並び（9 数ずつ）に、光線が当たるか。箱の二分木で探す */
function caster(tri) {
  const n = tri.length / 9, order = Uint32Array.from({ length: n }, (_, i) => i), mid = new Float32Array(n * 3), boxes = [], nodes = [];
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) mid[i * 3 + a] = (tri[i * 9 + a] + tri[i * 9 + 3 + a] + tri[i * 9 + 6 + a]) / 3;
  const build = (from, to) => {
    const me = nodes.length / 3, b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    nodes.push(from, to, -1);
    for (let i = from; i < to; i++) for (let v = 0; v < 9; v++) { const x = tri[order[i] * 9 + v], a = v % 3; b[a] = Math.min(b[a], x); b[a + 3] = Math.max(b[a + 3], x); }
    boxes.push(...b);
    if (to - from <= 4) return me;
    const size = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], axis = size.indexOf(Math.max(...size)), half = (from + to) >> 1;
    order.subarray(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis]);
    build(from, half);
    nodes[me * 3 + 2] = build(half, to);
    return me;
  };
  build(0, n);
  const stack = new Int32Array(128);
  return (o, d, far) => {
    const inv = [1 / d[0], 1 / d[1], 1 / d[2]];
    let top = 0;
    stack[top++] = 0;
    walk: while (top) {
      const k = stack[--top];
      let near = -Infinity, end = far;
      for (let a = 0; a < 3; a++) {
        const p = (boxes[k * 6 + a] - o[a]) * inv[a], q = (boxes[k * 6 + 3 + a] - o[a]) * inv[a];
        near = Math.max(near, Math.min(p, q)); end = Math.min(end, Math.max(p, q));
        if (near > end || end < 0) continue walk;
      }
      if (nodes[k * 3 + 2] >= 0) { stack[top++] = k + 1; stack[top++] = nodes[k * 3 + 2]; continue; }
      for (let i = nodes[k * 3]; i < nodes[k * 3 + 1]; i++) {
        const t = order[i] * 9, ax = tri[t], ay = tri[t + 1], az = tri[t + 2];
        const ux = tri[t + 3] - ax, uy = tri[t + 4] - ay, uz = tri[t + 5] - az, vx = tri[t + 6] - ax, vy = tri[t + 7] - ay, vz = tri[t + 8] - az;
        const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz;
        if (Math.abs(det) < 1e-12) continue;
        const sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, u = (sx * px + sy * py + sz * pz) / det;
        if (u < 0 || u > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
        if (v < 0 || u + v > 1) continue;
        const hit = (vx * qx + vy * qy + vz * qz) / det;
        if (hit > 1e-4 && hit < far) return true;
      }
    }
    return false;
  };
}

/** 床の三角形を、短い辺になるまで割る */
function splitFloor(part, floor) {
  const { pos, nrm } = part, start = pos.length / 3, flat = (i) => Math.abs(pos[i * 3 + 1] - floor) < 0.012;
  const long = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) > FLOOR_EDGE;
  for (let pass = 0; pass < 9; pass++) {
    const out = [], made = new Map(), ix = part.idx;
    let cut = false;
    const half = (a, b) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (!made.has(key)) { made.set(key, pos.length / 3); for (let c = 0; c < 3; c++) { pos.push((pos[a * 3 + c] + pos[b * 3 + c]) / 2); nrm.push((nrm[a * 3 + c] + nrm[b * 3 + c]) / 2); } }
      return made.get(key);
    };
    for (let i = 0; i < ix.length; i += 3) {
      const t = [ix[i], ix[i + 1], ix[i + 2]], edges = t.every(flat) ? [0, 1, 2].filter((k) => long(t[k], t[(k + 1) % 3])) : [];
      if (!edges.length) { out.push(...t); continue; }
      cut = true;
      if (edges.length === 3) { const [a, b, c] = t, x = half(a, b), y = half(b, c), z = half(c, a); out.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
      // 割る辺から始まるように並べ直す
      const first = edges.length === 1 ? edges[0] : [0, 1, 2].find((k) => edges.includes(k) && edges.includes((k + 2) % 3)), [a, b, c] = [0, 1, 2].map((k) => t[(first + k) % 3]), x = half(a, b);
      if (edges.length === 1) out.push(a, x, c, x, b, c); else { const z = half(c, a); out.push(a, x, z, x, b, c, x, c, z); }
    }
    part.idx = out;
    if (!cut || pos.length / 3 > start + 3000) return;
  }
}

/** 軽い版を読んで、材質ごとに、球の中の大きさと位置にそろえた頂点を返す */
async function read(id) {
  const data = gunzipSync(await readFile(join(SITE, `${id}.lite.glbz`)));
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
  scene.updateMatrixWorld(true);
  let fit = null;
  const parts = new Map(), v = new THREE.Vector3();
  scene.traverse((o) => { fit ??= o.userData.fit ?? null; });
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const { position, normal, color } = o.geometry.attributes, turn = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), at = new Map(), ix = o.geometry.index;
    const add = (i) => {
      const name = PALETTE[Math.round(color.getX(i) * 255)].name;
      let part = parts.get(name);
      if (!part) parts.set(name, part = { pos: [], nrm: [], idx: [] });
      if (!at.has(i)) {
        at.set(i, part.pos.length / 3);
        v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).multiplyScalar(fit.scale);
        part.pos.push(v.x, v.y - fit.sink, v.z);
        v.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
        part.nrm.push(v.x, v.y, v.z);
      }
      part.idx.push(at.get(i));
    };
    for (let k = 0; k < ix.count; k++) add(ix.getX(k));
  });
  return { parts, sink: fit.sink };
}

async function bake(id) {
  const { parts, sink } = await read(id), floor = -sink, lit = ([name]) => !CLEAR.has(name) && name !== 'light';
  for (const [name, part] of parts) if (lit([name])) splitFloor(part, floor);
  const solid = [];
  for (const [, p] of [...parts].filter(lit)) for (const i of p.idx) solid.push(p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]);
  const hit = caster(new Float32Array(solid)), groups = { solid: { pos: [], nrm: [], col: [], idx: [] }, clear: { pos: [], nrm: [], col: [], idx: [] } };
  for (const [name, p] of parts) {
    const out = groups[CLEAR.has(name) ? 'clear' : 'solid'], base = out.pos.length / 3, tone = PALETTE.findIndex((l) => l.name === name), color = new THREE.Color(PALETTE[tone].color);
    for (const i of p.idx) out.idx.push(i + base);
    for (let i = 0; i < p.pos.length; i += 3) {
      const at = p.pos.slice(i, i + 3), n = p.nrm.slice(i, i + 3);
      let shade = 1;
      if (lit([name])) {
        const o = at.map((x, k) => x + n[k] * 0.006), side = new THREE.Vector3(...(Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]])).normalize(), up = new THREE.Vector3(...n).cross(side);
        const open = SKY_DIRS.filter(([a, b, c]) => !hit(o, [side.x * a + up.x * b + n[0] * c, side.y * a + up.y * b + n[1] * c, side.z * a + up.z * b + n[2] * c], 0.55)).length / SKY_DIRS.length;
        const sun = n[0] * KEY.x + n[1] * KEY.y + n[2] * KEY.z > 0 ? SUN_DIRS.filter((d) => !hit(o, d.toArray(), 3)).length / SUN_DIRS.length : 1;
        shade = (0.2 + 0.8 * open ** 1.25) * (0.42 + 0.58 * sun);
      }
      const tint = Math.abs(at[1] - floor) < 0.012 ? FLOOR_TINT : [1, 1, 1];
      out.pos.push(...at); out.nrm.push(...n);
      out.col.push(...[color.r, color.g, color.b].map((c, k) => Math.sqrt(c * tint[k] * shade)), tone / 16);
    }
  }
  return { glb: compose(groups), sink, tris: groups.solid.idx.length / 3 };
}

function compose(groups) {
  const bufferViews = [], accessors = [], blocks = [], primitives = [], materials = [];
  let at = 0;
  const put = (array, type, componentType, target, more) => {
    bufferViews.push({ buffer: 0, byteOffset: at, byteLength: array.byteLength, target });
    blocks.push(Buffer.from(array.buffer));
    at += array.byteLength;
    return accessors.push({ bufferView: bufferViews.length - 1, componentType, count: array.length / { SCALAR: 1, VEC3: 3, VEC4: 4 }[type], type, ...more }) - 1;
  };
  for (const [name, g] of Object.entries(groups)) {
    if (!g.idx.length) continue;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    g.pos.forEach((x, i) => { min[i % 3] = Math.min(min[i % 3], x); max[i % 3] = Math.max(max[i % 3], x); });
    primitives.push({ attributes: { POSITION: put(new Float32Array(g.pos), 'VEC3', 5126, 34962, { min: min.map(Math.fround), max: max.map(Math.fround) }), NORMAL: put(new Float32Array(g.nrm), 'VEC3', 5126, 34962), COLOR_0: put(new Float32Array(g.col), 'VEC4', 5126, 34962) }, indices: put(new Uint32Array(g.idx), 'SCALAR', 5125, 34963), material: materials.push({ name, ...(name === 'clear' && { alphaMode: 'BLEND' }) }) - 1 });
  }
  return writeGlb({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'body', mesh: 0 }], meshes: [{ primitives }], materials, accessors, bufferViews, buffers: [{ byteLength: at }] }, Buffer.concat(blocks));
}

async function run(id) {
  const { glb, sink, tris } = await bake(id), raw = join(OUT, `${id}.raw.glb`), packed = join(OUT, `${id}.packed.glb`);
  await writeFile(raw, glb);
  await gltfpack(['-i', raw, '-o', packed, '-cc', '-km', '-kn', '-kv', '-vp', '12', '-vn', '8', '-vc', '8']);
  const { json, bin } = readGlb(await readFile(packed));
  json.nodes[json.scenes[0].nodes[0]].extras = { fit: { scale: 1, sink: +sink.toFixed(3) } };
  const done = gzipSync(writeGlb(json, bin), { level: 9 });
  await writeFile(join(id.startsWith('job-') ? OUT : join(SITE, 'pocket'), `${id}.glbz`), done);
  console.log(`✓ ${id.padEnd(16)} ${(done.length / 1024).toFixed(0)}KB tris=${tris}`);
}

const named = process.argv.slice(2);
await MeshoptDecoder.ready;
await mkdir(OUT, { recursive: true });
await mkdir(join(SITE, 'pocket'), { recursive: true });
if (named.length) for (const id of named) await run(id);
else {
  const ids = (await readdir(SITE)).filter((f) => f.endsWith('.lite.glbz')).map((f) => f.replace('.lite.glbz', '')), LANES = 8;
  const codes = await Promise.all(Array.from({ length: LANES }, (_, k) => new Promise((ok) => spawn(process.execPath, [import.meta.filename, ...ids.filter((_, i) => i % LANES === k)], { stdio: 'inherit' }).on('exit', ok))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
