// DX マップのモデルを作る。使い方: node build.mjs [--install] [id …]（id を省くと全部）
//   industries/<id>.py（業種）と jobs/<id>.py（業務の小さな模型）を Blender で動かし、gltfpack で圧縮して out/ に置く。
//   <id>.full.glb … 細かい版（500KB 以内）。業種に入ったときに読む
//   <id>.lite.glb … 軽い版（業種 100KB・業務 60KB 以内）。入口と、業務の球に使う
// Blender 5.2（brew）と npx が要る。--install を付けると、サイトが読む分を src/assets/dxmap/ へ写す。
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = join(HERE, 'out');
const SITE = fileURLToPath(new URL('../../../src/assets/dxmap/', import.meta.url));
const KB = 1024;
/** 入口で最初から細かい版を読む業種。src/pages/dxmap/loadEngine.ts の HERO と合わせる */
const HERO = 'construction';

const args = process.argv.slice(2);
const install = args.includes('--install');
const named = args.filter((a) => !a.startsWith('--'));
const scripts = async (dir) => (await readdir(join(HERE, dir))).filter((f) => f.endsWith('.py')).map((f) => f.slice(0, -3));
const ids = named.length ? named : [...await scripts('industries'), ...await scripts('jobs')];
await mkdir(OUT, { recursive: true });
await mkdir(SITE, { recursive: true });

async function sculpt(id, script, lite) {
  const raw = join(OUT, `${id}.${lite ? 'lite' : 'full'}.raw.glb`);
  const { stdout } = await run('blender', ['-b', '--factory-startup', '--python-use-system-env', '--python-exit-code', '1', '-P', script, '--', raw],
    { env: { ...process.env, PYTHONPATH: HERE, DX_LITE: lite ? '1' : '0', PYTHONDONTWRITEBYTECODE: '1' }, maxBuffer: 1 << 26 })
    .catch((e) => { throw new Error(`${id}: Blender で失敗\n${String(e.stdout).split('\n').slice(-25).join('\n')}${e.stderr}`); });
  return { raw, info: stdout.match(/DXMODEL (.*)/)?.[1] ?? '?' };
}
/** 細かい版だけ、動く部品（クレーン）の名前を残す。ほかは材質ごとに 1 つにまとめる */
const PACK = { full: ['-kn'], lite: ['-si', '0.5', '-sa', '-vp', '11'] };
async function pack(id, raw, kind) {
  const glb = join(OUT, `${id}.${kind}.glb`);
  await run('npx', ['-y', 'gltfpack@1.3.0', '-i', raw, '-o', glb, '-cc', '-km', ...PACK[kind]]);
  return { glb, size: (await stat(glb)).size };
}

let failed = false;
async function one(id) {
  try {
    const job = existsSync(join(HERE, 'jobs', `${id}.py`)), script = join(HERE, job ? 'jobs' : 'industries', `${id}.py`);
    const [fine, coarse] = await Promise.all([sculpt(id, script, false), sculpt(id, script, true)]);
    const [full, lite] = await Promise.all([pack(id, fine.raw, 'full'), pack(id, coarse.raw, 'lite')]);
    const over = full.size > 500 * KB || lite.size > (job ? 60 : 100) * KB;
    failed ||= over;
    const kb = (x) => `${(x.size / KB).toFixed(0)}KB`;
    console.log(`${over ? '✗' : '✓'} ${id.padEnd(14)} 細かい版 ${kb(full)} ${fine.info} / 軽い版 ${kb(lite)} ${coarse.info}`);
    if (!install) return;
    for (const [kind, x] of Object.entries(job ? { lite } : { full, lite })) await copyFile(x.glb, join(SITE, `${id}.${kind}.glb`));
  } catch (e) { failed = true; console.error(String(e.message ?? e)); }
}
const queue = [...ids];
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 2) }, async () => { while (queue.length) await one(queue.shift()); }));
const entry = await scripts('industries');
const total = (await Promise.all(entry.map((i) => stat(join(OUT, `${i}.${i === HERO ? 'full' : 'lite'}.glb`)).then((s) => s.size, () => 0)))).reduce((a, b) => a + b, 0);
if (total > 2.5 * KB * KB) failed = true;
console.log(`入口で読む ${entry.length} 体の合計 ${(total / KB / KB).toFixed(2)}MB（上限 2.5MB）`);
process.exit(failed ? 1 : 0);
