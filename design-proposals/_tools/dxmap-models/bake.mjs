// 模型を焼き固める。使い方: node bake.mjs [--install] [id …]（id を省くと out/ にある分すべて）
//   入り: out/<id>.<kind>.raw.glb（Blender の書き出し。build.mjs が作る）
//   出し: out/<id>.<kind>.glbz（GLB を gzip -9 した物。拡張子を .gz にしないのは、サーバーが勝手に Content-Encoding を付けるのを避けるため）
// 中身: 節 `body`、動くクレーンがある模型だけ、その下に節 `crane`（translation が軸の位置。頂点は軸からの相対）。
//   各節の下に、材質の名前が solid・veil・clear のメッシュが最大 1 枚ずつ。属性は POSITION・NORMAL・COLOR_0 だけ。
//   COLOR_0.r = パレット（src/three/dxmap/palette.ts）の番号 / 255。読み込み側は round(r*255) で戻す。g・b は 0、a は 1。
//   body の節の extras.fit = { scale, sink }（GLTFLoader では userData.fit）。球の内側いっぱいに入る倍率と沈める深さを、圧縮した後の全頂点（クレーンも含む）で解いた値。
// 軽い版の間引きは、材質ごとに分かれている段階で行う（まとめた後に間引くと、色の境目が崩れる）。
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';
import { KINDS, PALETTE } from '../../../src/three/dxmap/palette.ts';
import { LEAST, orient } from './orient.mjs';

const run = promisify(execFile);
const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = join(HERE, 'out');
const SITE = fileURLToPath(new URL('../../../src/assets/dxmap/', import.meta.url));

/** 材質の名前 → パレットの番号。名前は kit.py の MATERIALS と同じ */
const INDEX = new Map(PALETTE.map((look, i) => [look.name, i]));
/** 動く部品の軸（y が上の座標）。Blender の (cx, cy, 0) は (cx, 0, −cy) になる。construction.py の cx,cy=.48,.5 */
const PIVOT = { construction: [0.48, 0, -0.5] };
/** 位置の精度。細かい版は gltfpack の既定（14 ビット）、軽い版は 11 ビット。今までの圧縮と同じ */
const PRECISION = { full: [], lite: ['-vp', '11'] };
/** 軽い版の間引き。材質ごとに分かれている段階で、今までと同じ設定で行う */
const THIN = ['-si', '0.5', '-sa'];
/** 裏が見える所を直すときに、増やしてよい大きさ */
const MORE = 1.05;
/** 入口で最初から細かい版を読む業種。build.mjs の HERO と合わせる */
const HERO = 'construction';

let tool = null;
/** npx が入れた gltfpack の実体を 1 回だけ探す（1 回ごとに npx を起こすと 3 秒ずつ掛かる） */
export const gltfpack = async (args) => {
  tool ??= run('npx', ['-y', '-p', 'gltfpack@1.3.0', '-c', 'command -v gltfpack']).then((r) => r.stdout.trim());
  return run(await tool, args, { maxBuffer: 1 << 26 });
};

// ======== GLB の読み書き（読むのは POSITION・NORMAL・添字だけ。画像も animation も無い）
const CHUNK = { json: 0x4e4f534a, bin: 0x004e4942 };
const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const GET = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' };
const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

export function readGlb(buf) {
  let at = 12, json = null, bin = null;
  while (at + 8 <= buf.length) {
    const len = buf.readUInt32LE(at), type = buf.readUInt32LE(at + 4), body = buf.subarray(at + 8, at + 8 + len);
    if (type === CHUNK.json) json = JSON.parse(body.toString('utf8'));
    if (type === CHUNK.bin) bin = body;
    at += 8 + len;
  }
  return { json, bin };
}

export function writeGlb(json, bin) {
  const pad = (b, fill) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4), fill)]) : b);
  const head = (len, type) => { const h = Buffer.alloc(8); h.writeUInt32LE(len, 0); h.writeUInt32LE(type, 4); return h; };
  const j = pad(Buffer.from(JSON.stringify(json), 'utf8'), 0x20), b = pad(bin, 0);
  const top = Buffer.alloc(12);
  top.writeUInt32LE(0x46546c67, 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(12 + 8 + j.length + 8 + b.length, 8);
  return Buffer.concat([top, head(j.length, CHUNK.json), j, head(b.length, CHUNK.bin), b]);
}

/** 1 つの accessor を、詰めた並びで読む */
export function readAccessor({ json, bin }, i) {
  const a = json.accessors[i], n = COMPS[a.type], unit = SIZE[a.componentType], get = GET[a.componentType];
  const view = json.bufferViews[a.bufferView], from = (view.byteOffset ?? 0) + (a.byteOffset ?? 0), step = view.byteStride || unit * n;
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const out = a.componentType === 5126 ? new Float32Array(a.count * n) : new Uint32Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](from + k * step + c * unit, true);
  return out;
}

// ======== まとめ
/** 節ごと（body・crane）・材質の種類ごとに頂点を集める。座標はどちらも body の節から見たもので、crane だけ最後に軸を引く */
function collect(id, glb) {
  const { json } = glb, parts = new Map();
  const take = (mesh, crane) => {
    for (const p of mesh.primitives) {
      if ((p.mode ?? 4) !== 4) throw new Error(`${id}: 三角形でない描き方のメッシュがあります`);
      if (p.attributes.NORMAL === undefined) throw new Error(`${id}: NORMAL の無いメッシュがあります`);
      const name = json.materials[p.material].name, index = INDEX.get(name);
      if (index === undefined) throw new Error(`${id}: パレットに無い材質「${name}」があります`);
      const key = `${crane ? 'crane' : 'body'}/${PALETTE[index].kind}`;
      let part = parts.get(key);
      if (!part) parts.set(key, (part = { pos: [], nrm: [], col: [], idx: [] }));
      const pos = readAccessor(glb, p.attributes.POSITION), nrm = readAccessor(glb, p.attributes.NORMAL);
      const idx = p.indices === undefined ? null : readAccessor(glb, p.indices);
      const base = part.pos.length / 3, count = pos.length / 3;
      for (const v of pos) part.pos.push(v);
      for (const v of nrm) part.nrm.push(v);
      for (let k = 0; k < count; k++) part.col.push(index, 0, 0, 255);
      for (let k = 0; k < (idx ? idx.length : count); k++) part.idx.push(base + (idx ? idx[k] : k));
    }
  };
  const walk = (i, crane) => {
    const node = json.nodes[i];
    // Blender は +Y 上に直した座標を頂点に書き、節には変換を付けない。付いていたら、まとめ方が狂うので止める
    if (node.matrix || node.translation || node.rotation || node.scale) throw new Error(`${id}: 節「${node.name}」に変換が付いています`);
    const mine = crane || (node.name ?? '').includes('crane');
    if (node.mesh !== undefined) take(json.meshes[node.mesh], mine);
    for (const c of node.children ?? []) walk(c, mine);
  };
  for (const i of json.scenes[json.scene ?? 0].nodes) walk(i, false);
  const pivot = PIVOT[id];
  for (const [key, part] of parts) if (key.startsWith('crane/')) {
    if (!pivot) throw new Error(`${id}: 動く部品があるのに、軸が PIVOT に書いてありません`);
    for (let k = 0; k < part.pos.length; k++) part.pos[k] -= pivot[k % 3];
  }
  return parts;
}

/** 模型が球の内側いっぱいに入る倍率と、床を球の中心から沈める深さ。src/three/dxmap/models.ts の Holder が使う */
function fitInBall(verts) {
  const BINS = 96, TOP = 3, rim = new Float32Array(BINS).fill(-1);
  for (let k = 0; k < verts.length; k += 3) {
    const bin = Math.min(BINS - 1, Math.max(0, Math.ceil((verts[k + 1] / TOP) * BINS)));
    rim[bin] = Math.max(rim[bin], Math.hypot(verts[k], verts[k + 2]));
  }
  let best = { score: 0, scale: 0.6, sink: 0.42 };
  for (let sink = 0.3; sink <= 0.56; sink += 0.02) {
    let scale = 1;
    for (let i = 0; i < BINS; i++) {
      if (rim[i] < 0) continue;
      const y = (i / BINS) * TOP, a = rim[i] ** 2 + y ** 2, b = -2 * y * sink, c = sink ** 2 - 0.955 ** 2;
      if (a > 1e-6) scale = Math.min(scale, (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a));
    }
    const score = scale - Math.abs(sink - 0.44) * 0.12;
    if (score > best.score) best = { score, scale, sink };
  }
  return { scale: best.scale, sink: best.sink };
}

/** まとめた頂点から、圧縮前の GLB を組む */
function build(id, parts) {
  const bufferViews = [], accessors = [], meshes = [], materials = [], nodes = [], blocks = [];
  let at = 0;
  const put = (data, target) => {
    const pad = (4 - (at % 4)) % 4;
    if (pad) { blocks.push(Buffer.alloc(pad)); at += pad; }
    bufferViews.push({ buffer: 0, byteOffset: at, byteLength: data.byteLength, target });
    blocks.push(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
    at += data.byteLength;
    return bufferViews.length - 1;
  };
  const acc = (view, componentType, type, count, extra) => accessors.push({ bufferView: view, componentType, count, type, ...extra }) - 1;
  const primitives = (group) => KINDS.flatMap((kind) => {
    const part = parts.get(`${group}/${kind}`);
    if (!part?.idx.length) return [];
    const pos = new Float32Array(part.pos), nrm = new Float32Array(part.nrm), col = new Uint8Array(part.col), idx = new Uint32Array(part.idx);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < pos.length; k++) { const c = k % 3; min[c] = Math.min(min[c], pos[k]); max[c] = Math.max(max[c], pos[k]); }
    let material = materials.findIndex((m) => m.name === kind);
    if (material < 0) material = materials.push({ name: kind }) - 1;
    return [{
      attributes: {
        POSITION: acc(put(pos, 34962), 5126, 'VEC3', pos.length / 3, { min, max }),
        NORMAL: acc(put(nrm, 34962), 5126, 'VEC3', nrm.length / 3),
        COLOR_0: acc(put(col, 34962), 5121, 'VEC4', col.length / 4, { normalized: true }),
      },
      indices: acc(put(idx, 34963), 5125, 'SCALAR', idx.length),
      material,
    }];
  });
  const node = (name, translation) => {
    const prims = primitives(name);
    if (!prims.length) return -1;
    meshes.push({ name, primitives: prims });
    return nodes.push({ name, mesh: meshes.length - 1, ...(translation ? { translation } : {}) }) - 1;
  };
  node('body');
  if (!nodes.length) throw new Error('頂点がありません');
  const crane = node('crane', PIVOT[id]);
  if (crane >= 0) nodes[0].children = [crane];
  const bin = Buffer.concat(blocks);
  return writeGlb({ asset: { version: '2.0', generator: 'dxmap bake.mjs' }, scene: 0, scenes: [{ nodes: [0] }], nodes, meshes, materials, accessors, bufferViews, buffers: [{ byteLength: bin.length }] }, bin);
}

/** 圧縮した GLB を three.js で読み、ブラウザが見るとおりの頂点で fit を出して、body の節の extras に入れる。三角形の数も数える */
async function inscribeFit(glb) {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
  scene.updateMatrixWorld(true);
  const verts = [], m = [];
  let tris = 0;
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    o.matrixWorld.toArray(m);
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      verts.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    tris += (o.geometry.index?.count ?? pos.count) / 3;
  });
  const { json, bin } = readGlb(glb), body = json.nodes.find((n) => n.name === 'body');
  body.extras = { fit: fitInBall(new Float32Array(verts)) };
  return { glb: writeGlb(json, bin), tris };
}

// ======== 1 体を焼く
/** out/<id>.<kind>.raw.glb → out/<id>.<kind>.glbz。戻り値の size は gzip した後の大きさ、faces は直した面の数 */
export async function bake(id, kind) {
  const raw = join(OUT, `${id}.${kind}.raw.glb`);
  // 軽い版は、材質ごとに分かれているうちに間引く。-noq で量子化はせず、精度は最後の 1 回だけに任せる
  let source = raw;
  if (kind === 'lite') {
    source = join(OUT, `${id}.lite.thin.glb`);
    await gltfpack(['-i', raw, '-o', source, '-noq', '-km', '-kn', '-kv', ...THIN]);
  }
  const parts = collect(id, readGlb(await readFile(source))), mend = orient(parts, (key) => (key.startsWith('crane/') ? PIVOT[id] : [0, 0, 0]));
  /** 圧縮までして、大きさを見る */
  const pack = async (now) => {
    const merged = join(OUT, `${id}.${kind}.merged.glb`), packed = join(OUT, `${id}.${kind}.packed.glb`);
    await writeFile(merged, build(id, now));
    // -km: solid・veil・clear の名前を残す / -kn: body・crane を外から動かせるように残す / -kv: COLOR_0 を落とさせない
    await gltfpack(['-i', merged, '-o', packed, '-cc', '-km', '-kn', '-kv', ...PRECISION[kind]]);
    const { glb, tris } = await inscribeFit(await readFile(packed));
    return { glb, tris, gz: gzipSync(glb, { level: 9 }) };
  };
  // 裏が見える所を直す。直す前より MORE を超えて重くなるなら、狭くしか見えない所からあきらめる
  const plain = await pack(parts);
  let done = plain, faces = { turned: 0, doubled: 0, least: 0 };
  for (const least of LEAST) {
    const now = mend(least);
    if (!now.faces.turned && !now.faces.doubled) break;
    done = await pack(now.parts);
    faces = now.faces;
    if (done.gz.length <= plain.gz.length * MORE) break;
  }
  const { glb, tris, gz } = done;
  await writeFile(join(OUT, `${id}.${kind}.baked.glb`), glb);
  const file = join(OUT, `${id}.${kind}.glbz`);
  await writeFile(file, gz);
  return { file, size: gz.length, tris, faces };
}

// ======== 使い方
if (import.meta.filename === process.argv[1]) {
  const args = process.argv.slice(2), install = args.includes('--install'), named = args.filter((a) => !a.startsWith('--'));
  const have = new Set((await readdir(OUT)).filter((f) => f.endsWith('.raw.glb')).map((f) => f.replace(/\.(full|lite)\.raw\.glb$/, '')));
  const ids = named.length ? named : [...have].sort();
  const work = ids.flatMap((id) => ['full', 'lite'].map((kind) => ({ id, kind })));
  await mkdir(SITE, { recursive: true });
  let failed = false;
  const queue = [...work], done = [];
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, queue.length)) }, async () => {
    while (queue.length) {
      const { id, kind } = queue.shift();
      try {
        const out = await bake(id, kind);
        done.push({ id, kind, ...out });
        console.log(`✓ ${`${id}.${kind}`.padEnd(22)} ${(out.size / 1024).toFixed(0)}KB tris=${out.tris} 裏返した面 ${out.faces.turned}・裏に足した面 ${out.faces.doubled}${out.faces.least ? `（見える広さ ${out.faces.least} 以上）` : ''}`);
        if (install && !(id.startsWith('job-') && kind === 'full')) await copyFile(out.file, join(SITE, `${id}.${kind}.glbz`));
      } catch (e) { failed = true; console.error(`✗ ${id}.${kind}: ${e.message ?? e}`); }
    }
  }));
  const sum = (pick) => done.filter(pick).reduce((n, d) => n + d.size, 0);
  console.log(`業種の入口 ${(sum((d) => !d.id.startsWith('job-') && (d.id === HERO ? d.kind === 'full' : d.kind === 'lite')) / 1024 / 1024).toFixed(2)}MB / 業務の軽い版 ${(sum((d) => d.id.startsWith('job-') && d.kind === 'lite') / 1024).toFixed(0)}KB`);
  process.exit(failed ? 1 : 0);
}
