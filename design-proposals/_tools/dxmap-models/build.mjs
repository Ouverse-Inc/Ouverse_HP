// DX マップのモデルを作る。使い方: node build.mjs [id …]（省くと全部）
//   industries/<id>.py を Blender で動かし、gltfpack で圧縮する。
//   out/<id>.full.glb … 業種に入ったときの細かい版（500KB 以内）
//   out/<id>.lite.glb … 入口で読む軽い版（24 体の合計 2.5MB 以内）
// Blender 5.2（brew）と npx が要る。--install を付けると、サイトが読む分を src/assets/dxmap/ へ写す。
import { execFile } from 'node:child_process';
import { copyFile, mkdir, readdir, stat } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HERE = fileURLToPath(new URL('.', import.meta.url));
const OUT = join(HERE, 'out');
const SITE = fileURLToPath(new URL('../../../src/assets/dxmap/', import.meta.url));
const FULL_MAX = 500 * 1024, LITE_MAX = 100 * 1024;
/** 細かい版をサイトに置く業種（中に入れる業種だけ） */
const ENTERABLE = ['construction'];

const args = process.argv.slice(2);
const install = args.includes('--install');
const named = args.filter((a) => !a.startsWith('--'));
const ids = named.length ? named : (await readdir(join(HERE, 'industries'))).filter((f) => f.endsWith('.py')).map((f) => f.slice(0, -3));
await mkdir(OUT, { recursive: true });
await mkdir(SITE, { recursive: true });

async function variant(id, lite) {
  const raw = join(OUT, `${id}.${lite ? 'lite' : 'full'}.raw.glb`), glb = raw.replace('.raw', '');
  const { stdout } = await run('blender', ['-b', '--factory-startup', '--python-use-system-env', '--python-exit-code', '1', '-P', join(HERE, 'industries', `${id}.py`), '--', raw],
    { env: { ...process.env, PYTHONPATH: HERE, DX_LITE: lite ? '1' : '0', PYTHONDONTWRITEBYTECODE: '1' }, maxBuffer: 1 << 26 })
    .catch((e) => { throw new Error(`${id}: Blender で失敗\n${String(e.stdout).split('\n').slice(-25).join('\n')}${e.stderr}`); });
  const info = stdout.match(/DXMODEL (.*)/)?.[1] ?? '?';
  // 細かい版は動く部品（クレーン）の名前を残す。軽い版は材質ごとに 1 つにまとめる
  await run('npx', ['-y', 'gltfpack@1.3.0', '-i', raw, '-o', glb, '-cc', '-km', ...(lite ? ['-si', '0.5', '-sa', '-vp', '11'] : ['-kn'])]);
  return { info, size: (await stat(glb)).size, glb };
}

let failed = false, liteTotal = 0;
async function one(id) {
  try {
    const [full, lite] = await Promise.all([variant(id, false), variant(id, true)]);
    liteTotal += lite.size;
    const over = full.size > FULL_MAX || lite.size > LITE_MAX;
    failed ||= over;
    console.log(`${over ? '✗' : '✓'} ${id.padEnd(14)} 細かい版 ${(full.size / 1024).toFixed(0)}KB ${full.info} / 軽い版 ${(lite.size / 1024).toFixed(0)}KB`);
    if (install) {
      await copyFile(lite.glb, join(SITE, `${id}.lite.glb`));
      if (ENTERABLE.includes(id)) await copyFile(full.glb, join(SITE, `${id}.full.glb`));
    }
  } catch (e) { failed = true; console.error(String(e.message ?? e)); }
}
const queue = [...ids];
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() >> 2) }, async () => { while (queue.length) await one(queue.shift()); }));
console.log(`軽い版の合計 ${(liteTotal / 1024).toFixed(0)}KB（${ids.length} 体）`);
process.exit(failed ? 1 : 0);
