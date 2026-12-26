// 入口の 24 個の球の置き場所を探す（焼きなまし）。出てきた行を src/three/dxmap/placement.ts の PLACES に写す。
// 使い方: node design-proposals/_tools/dxmap-place.mjs <種> [回数] [前の結果の JSON] [polish]   … 種を変えて何本か流し、rest（守れなかった量）が 0 で s（大きさ）が一番大きいものを選ぶ
// 並びは data.ts、球の大きさと今の角度は placement.ts から読む。前の結果を渡さなければ、今の置き場所から始める（種が 100 より大きいときは、ばらばらの所から）
// polish を付けると、大きくは動かさずに、重なりを無くすことだけを優先して詰める
// 単位は 1440×810 の 1px。大きい球の間、名前、一覧・題・右上のボタンに重ならないことを、行き来の両端と真ん中の 3 か所で確かめる
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { INDUSTRIES } from '../../src/pages/dxmap/data.ts';
import { ORBITS, PLACES, STRETCH } from '../../src/three/dxmap/placement.ts';

const SEED = +(process.argv[2] ?? 1), ITER = +(process.argv[3] ?? 60000), start = process.argv[4] && JSON.parse(readFileSync(process.argv[4], 'utf8')), POLISH = process.argv[5] === 'polish';
const IDS = INDUSTRIES.map((d) => d.id), now0 = IDS.map((id) => PLACES[id]), HERO = IDS.indexOf('construction');
// choreography.ts の DRIFT.swing と、orrery.ts の金の球と同じ値にする
const SWAY = 0.045, SUN = { y: 0.98, r: 0.78 };
/** 大きい球（名前を出す球）の、名前の幅と高さ */
const NAMES = { construction: [122, 47], manufacturing: [52, 39], logistics: [140, 39], wholesale: [52, 39], retail: [52, 39], automotive: [148, 39], rental: [137, 39], media: [167, 39], life: [166, 39] };
const BIG = {}, NAME = {};
now0.forEach((p, i) => { if (p.label !== 'number') { BIG[i] = p.radius; NAME[i] = NAMES[IDS[i]].slice(); } });
const SMALL = now0.find((p) => p.label === 'number').radius;
for (const n of Object.values(NAME)) n[0] *= 1.03; // 1280 では、文字が画面に対して 3% 大きい
const AREA = { l: 466, r: 1412, t: 98, b: 782 }, FIXED = [[44, 60, 574, 146], [44, 146, 404, 184], [1176, 24, 1400, 78]];
const standing = (r) => r + 0.32 * Math.min(1, r * 2.2);

const cam = new T.PerspectiveCamera(24, 1, 0.1, 80), up = (30 / 180) * Math.PI;
cam.position.set(-0.6, 0.35 + 22 * Math.sin(up), 0.1 + 22 * Math.cos(up));
cam.lookAt(0, 0.35, 0.1);
cam.updateMatrixWorld();
const M = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, F = 1 / Math.tan((12 / 180) * Math.PI);
const see = (x, y, z) => { const w = M[3] * x + M[7] * y + M[11] * z + M[15]; return [(M[0] * x + M[4] * y + M[8] * z + M[12]) / w, (M[1] * x + M[5] * y + M[9] * z + M[13]) / w, w]; };

let seed = SEED * 7919 + 13;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const boxGap = (a, b) => Math.max(Math.max(a[0] - b[2], b[0] - a[2]), Math.max(a[1] - b[3], b[1] - a[3]));
const ballGap = (box, c) => Math.hypot(Math.max(box[0] - c[0], 0, c[0] - box[2]), Math.max(box[1] - c[1], 0, c[1] - box[3])) - c[2];
const radius = (i) => BIG[i] ?? SMALL, bigs = Object.keys(BIG).map(Number);

function pose(q, sway) {
  const balls = [], names = [];
  for (let i = 0; i < 24; i++) {
    const orbit = ORBITS[(i / 6) | 0], a = q.a[i] + (sway * SWAY) / (1 + orbit * 0.2), r = radius(i), x = Math.cos(a) * orbit * STRETCH, z = Math.sin(a) * orbit;
    const p = see(x, standing(r), z), foot = see(x, 0, z), c = [q.ox + p[0] * q.s, q.oy - p[1] * q.s, ((r * F) / p[2]) * q.s], fx = q.ox + foot[0] * q.s, fy = q.oy - foot[1] * q.s;
    balls.push(c);
    if (BIG[i]) { const [w, h] = NAME[i]; names.push(q.side[i] ? [c[0] + c[2] + 12, c[1] - h * 0.62, c[0] + c[2] + 12 + w, c[1] + h * 0.38] : [fx - w / 2, fy + 11, fx + w / 2, fy + 11 + h]); } else names.push([fx - 10, fy + 7, fx + 10, fy + 21]);
  }
  const s = see(0, SUN.y, 0);
  return { balls, names, sun: [q.ox + s[0] * q.s, q.oy - s[1] * q.s, ((SUN.r * F) / s[2]) * q.s] };
}
function broken(q) {
  let sum = 0;
  const need = (gap, min) => { if (gap < min) sum += min - gap + 4; };
  for (const sway of [-1, 0, 1]) {
    const { balls, names, sun } = pose(q, sway), k = sway ? 0.6 : 1; // 両端では、あいだが少し詰まってもよい
    for (let i = 0; i < 24; i++) {
      const c = balls[i], n = names[i], big = !!BIG[i];
      need(c[0] - c[2] - AREA.l, 0); need(AREA.r - c[0] - c[2], 0); need(c[1] - c[2] - AREA.t, 0); need(AREA.b - c[1] - c[2], 0);
      need(n[0] - AREA.l, 0); need(AREA.r - n[2], 0); need(AREA.b - n[3], 0);
      need(Math.hypot(c[0] - sun[0], c[1] - sun[1]) - c[2] - sun[2], i === HERO ? -4 : 10 * k);
      need(ballGap(n, sun), 9 * k);
      need(ballGap([sun[0] - 60, sun[1], sun[0] + 60, sun[1] + sun[2] * 1.42], c), i === HERO ? -30 : 0);
      for (const f of FIXED) { need(ballGap(f, c), 12 * k); need(boxGap(f, n), 12 * k); }
      for (let j = 0; j < 24; j++) {
        if (j !== i) need(ballGap(n, balls[j]), 8 * k);
        if (j > i) { need(Math.hypot(c[0] - balls[j][0], c[1] - balls[j][1]) - c[2] - balls[j][2], (big && BIG[j] ? 20 : big || BIG[j] ? 10 : 22) * k); need(boxGap(n, names[j]), 8 * k); }
      }
    }
  }
  return sum;
}
function cost(q) {
  const { balls } = pose(q, 0);
  let even = 0, hole = 0, small = 0;
  for (const i of bigs) { let m = 1e9; for (const j of bigs) if (j !== i) m = Math.min(m, Math.hypot(balls[i][0] - balls[j][0], (balls[i][1] - balls[j][1]) * 1.3) - balls[i][2] - balls[j][2]); even += Math.min(m, 70); }
  // 小さい球は固めず、散らす
  for (let i = 0; i < 24; i++) if (!BIG[i]) { let m = 1e9; for (let j = 0; j < 24; j++) if (j !== i && !BIG[j]) m = Math.min(m, Math.hypot(balls[i][0] - balls[j][0], (balls[i][1] - balls[j][1]) * 1.3) - balls[i][2] - balls[j][2]); small += Math.min(m, 60); }
  for (const [x, y] of [[1300, 690], [620, 690], [960, 690], [1300, 470], [560, 450], [1300, 230], [660, 260]]) hole += Math.max(0, Math.min(...bigs.map((i) => Math.hypot(balls[i][0] - x, balls[i][1] - y))) - 120);
  for (const i of bigs) if (balls[i][1] < 150 && balls[i][0] < 720) hole += 60;
  return -Math.min(q.s, 430) * 3 + broken(q) * (POLISH ? 80 : start ? 8 : 3) - even * 0.3 - small * 0.12 + hole * 0.4 + Math.abs(q.a[HERO] - 2.15) * 150
    + Math.max(0, 425 - q.oy) * 1.5; // 盤が上に寄ると、奥の山並みが切れる
}

const from = start ?? { a: now0.map((p) => p.angle), side: now0.flatMap((p, i) => (p.label === 'side' ? [i] : [])), s: 400, ox: 974, oy: 435 };
let now = { a: from.a.slice(), side: Array.from({ length: 24 }, (_, i) => from.side.includes(i)), s: from.s, ox: from.ox, oy: from.oy };
if (!start && SEED > 100) now.a = now.a.map(() => rnd() * 6.283);
let c0 = cost(now), best = { c: c0, q: now };
for (let t = 0; t < ITER; t++) {
  const k = 1 - t / ITER, heat = (POLISH ? 4 : start ? 24 : 60) * k * k + 0.3, q = { ...now, a: now.a.slice(), side: now.side.slice() }, m = rnd();
  if (m < 0.75) { const i = (rnd() * 24) | 0; q.a[i] = (q.a[i] + (rnd() < 0.25 && !POLISH ? rnd() * 6.283 : (rnd() - 0.5) * (POLISH ? 0.15 : 0.6) * (k + 0.04)) + 6.283) % 6.283; }
  else if (m < 0.82) { const i = bigs[(rnd() * bigs.length) | 0]; if (i !== HERO) q.side[i] = !q.side[i]; }
  else if (m < 0.9) q.s += (rnd() - 0.5) * 24 * (k + 0.05);
  else { q.ox += (rnd() - 0.5) * 40 * (k + 0.05); q.oy += (rnd() - 0.5) * 30 * (k + 0.05); }
  const c = cost(q);
  if (c < c0 || rnd() < Math.exp((c0 - c) / heat)) { now = q; c0 = c; if (c < best.c) best = { c, q }; }
}
const { q } = best;
console.log(JSON.stringify({ seed: SEED, rest: +broken(q).toFixed(1), cost: +best.c.toFixed(0), s: +q.s.toFixed(1), ox: +q.ox.toFixed(0), oy: +q.oy.toFixed(0), a: q.a.map((v) => +v.toFixed(3)), side: bigs.filter((i) => q.side[i]) }));
if (process.argv.includes('--table')) IDS.forEach((id, i) => console.log(`  ${id}: ${BIG[i] ? `big ${q.a[i].toFixed(3)}, ${BIG[i]}${q.side[i] ? ', side' : ''}` : `small(${q.a[i].toFixed(3)})`}`));
