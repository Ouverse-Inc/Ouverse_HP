// お金の流れに並び替えるとき、5 つの球が当たらない渡り方を探して src/three/dxmap/trips.json に書く。
//   node design-proposals/_tools/dxmap-trips.mjs        … 表に無い組だけを探して足し、使わなくなった組を外す（overview の money の業務か、placement.ts の置き場所を変えたら流す。置き場所を変えたときは --all で全部を探し直す）
//   node design-proposals/_tools/dxmap-trips.mjs check  … 検査だけ。球どうし・中央の台・画面の端とのすき間と、業態の光の道
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(name, from, next) { try { return next(name, from); } catch (e) { if (!name.startsWith('.')) throw e; return next(`${name}.ts`, from); } },
  load(url, about, next) { return url.endsWith('.json') ? { format: 'json', source: readFileSync(fileURLToPath(url), 'utf8'), shortCircuit: true } : next(url, about); },
});
const THREE_D = '../../src/three/dxmap/', PAGE = new URL('../../src/pages/dxmap/', import.meta.url), FILE = fileURLToPath(new URL(`${THREE_D}trips.json`, import.meta.url));
const { stationOf, along, tripsOf } = await import(`${THREE_D}money.ts`), { SLOTS, jobPlace } = await import(`${THREE_D}placement.ts`), { route, onDeck, front } = await import(`${THREE_D}route.ts`);
const COMMON = readFileSync(new URL('content.ts', PAGE), 'utf8').match(/const COMMON = \[([^\]]+)/)[1].match(/[^',\s]+/g), KINDS = ['step', 'step', 'step', 'step', 'step', 'cost', 'core', ...COMMON.map(() => 'common')], count = {};
const places = KINDS.map((k) => jobPlace[k](count[k] = (count[k] ?? -1) + 1)), PARTS = ['step', 'step', 'step', 'step', 'step', 'cost', 'core', 'bill', 'pay'];
const mode = process.argv[2];

/** すき間（マイナスは当たり）: 球どうし・中央の台・画面の端 */
const GAP = 0.06, HUB = 1.45, RIGHT = 7.7, FRONT = 5.35;
function measure(trips, n = 60) {
  let ball = 9, hub = 9, edge = 9, cost = 0;
  for (let i = 0; i <= n; i++) {
    const at = trips.map((t) => { const e = along(t, i / n), p = onDeck(e.angle, e.distance); return { x: p.x, z: p.z, r: e.radius }; });
    at.forEach((p, a) => {
      const h = Math.hypot(p.x, p.z) - HUB - p.r, e = Math.min(RIGHT - p.x, FRONT - p.z);
      hub = Math.min(hub, h); edge = Math.min(edge, e);
      cost += Math.max(0, -h) * 6 + Math.max(0, -e) * 6;
      for (const q of at.slice(0, a)) { const g = Math.hypot(p.x - q.x, p.z - q.z) - p.r - q.r; ball = Math.min(ball, g); cost += Math.max(0, GAP - g) * 8; }
    });
  }
  return { ball, hub, edge, cost: (cost / n) * 60 + trips.reduce((s, { way: [b, from, to] }) => s + Math.abs(b) * 0.25 + (1 - to + from) * 0.6, 0) };
}
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
/** 焼きなまし。[ふくらみ, 出る時, 着く時, 奥を回るか] を少しずつ動かす */
function search(jobs) {
  const from = jobs.map((j) => places[j]), turns = from.map((p, n) => { const d = stationOf(n).angle - front(p.angle); return Math.abs(d) > 70 ? [0, 0, -Math.sign(d)] : [0]; });
  let best = { cost: Infinity };
  for (let go = 0; go < 260 && !(go > 40 && best.hit <= 0); go++) {
    let ways = from.map((_, n) => [-1.4 + random() * 3.6, random() * 0.4, 1 - random() * 0.4, turns[n][Math.floor(random() * turns[n].length)]]), now = measure(tripsOf(jobs, from, ways), 30), heat = 1.6;
    for (let i = 0; i < 3000; i++, heat *= 0.9975) {
      const n = Math.floor(random() * 5), k = Math.floor(random() * 3), w = ways.map((x) => [...x]);
      w[n][k] = clamp(w[n][k] + (random() - 0.5) * [1.6, 0.3, 0.3][k], [-1.8, 0, 0.5][k], [2.6, 0.48, 1][k]);
      if (w[n][2] - w[n][1] < 0.46) continue;
      const next = measure(tripsOf(jobs, from, w), 30);
      if (next.cost < now.cost || random() < Math.exp((now.cost - next.cost) / heat)) { ways = w; now = next; }
    }
    const fixed = ways.map((x) => x.map((y) => +y.toFixed(2))), m = measure(tripsOf(jobs, from, fixed), 120), hit = Math.max(0, -m.ball) + Math.max(0, -m.hub - 0.02) + Math.max(0, -m.edge - 0.02), cost = m.cost + hit * 400;
    if (cost < best.cost) best = { cost, hit, ways: fixed };
  }
  return best.ways;
}

const old = JSON.parse(readFileSync(FILE, 'utf8')), out = {}, bad = [], low = { ball: 9, hub: 9, edge: 9 };
let styles = 0;
for (const f of readdirSync(new URL('overview/', PAGE)).sort()) {
  const read = (dir) => JSON.parse(readFileSync(new URL(`${dir}/${f}`, PAGE), 'utf8')), { money, styles: list } = read('overview'), { flow, core } = read('cases'), id = f.slice(0, -5);
  const names = [...flow.map((x) => x.name), core.name, '会計', ...COMMON], jobs = SLOTS.map((s) => names.indexOf(money[s].job)), key = jobs.join('-');
  if (!(mode === '--all' ? null : old[key]) && mode === 'check') { bad.push(`${id}: ${key} の渡り方が表に無い`); continue; }
  out[key] ??= (mode === '--all' ? undefined : old[key]) ?? search(jobs);
  const m = measure(tripsOf(jobs, jobs.map((j) => places[j]), out[key]), 240);
  for (const k in low) low[k] = Math.min(low[k], m[k]);
  if (m.ball < 0 || m.hub < -0.02 || m.edge < -0.02) bad.push(`${id}: ${key} 球 ${m.ball.toFixed(2)} 台 ${m.hub.toFixed(2)} 端 ${m.edge.toFixed(2)}`);
  for (const s of list) {
    styles++;
    const lit = s.jobs.map((n) => names.indexOf(n)), r = route(lit.map((j) => ({ part: PARTS[j] ?? 'arc', ...places[j] })));
    // 光の止まる所が、業務の球の足元にある
    const off = r.stops.some((stop, i) => { let far = 0, k = 0; while (k < r.points.length - 1 && far < stop - 1e-6) { far += r.points[k].distanceTo(r.points[k + 1]); k++; } const p = onDeck(places[lit[i]].angle, places[lit[i]].distance); return Math.hypot(r.points[k].x - p.x, r.points[k].z - p.z) > 0.05; });
    if (off || r.stops.length !== lit.length || r.points.some((p) => !Number.isFinite(p.x + p.y + p.z))) bad.push(`${id}: ${s.name} の光の道`);
  }
}
if (mode !== 'check') writeFileSync(FILE, `${JSON.stringify(out)}\n`);
console.log(`並び ${Object.keys(out).length}・業態 ${styles}・すき間の最小 ${Object.entries(low).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' ')}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
