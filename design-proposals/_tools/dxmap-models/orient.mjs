// 見る人から裏が見える三角形を直す。bake.mjs が、材質をまとめた後・圧縮の前に使う。
//   サイトの材質は表の面しか描かない。Blender の面の向きの計算（kit.py の finish）は、閉じた形なら正しいが、
//   1 枚の布・切り離した三角形・重なった回転体では、向きが裏返ることがある。軽い版は、間引きで面が抜けて内側が見えることもある。
//   そこで、模型を見る向きから光線を当て、裏だけが見える三角形は裏返し、両側が見える三角形は裏にも 1 枚足す。
//   閉じた形の、もとから正しい面には触らない。結果は faces.mjs で確かめる。
import { caster } from './rays.mjs';

/** 見る向き（ラジアン）と、見下ろす角度（度）。placement.ts の向き（-0.45〜0.65）に、揺れ（±0.21）と、画面の端の球を斜めに見る分を足した範囲 */
export const TURNS = [-1, -0.66, -0.33, 0, 0.33, 0.66, 1], TILTS = [16, 28, 40];
const EYES = TILTS.flatMap((tilt) => TURNS.map((turn) => {
  const t = (tilt * Math.PI) / 180;
  return [-Math.sin(turn) * Math.cos(t), Math.sin(t), Math.cos(turn) * Math.cos(t)];
}));
/** これより狭くしか見えない所は、見えないとみなす（模型の単位の 2 乗。球を半径 350px に写したときの 2px ほど） */
const SMALL = 2e-5;
/** 両側から見える面とみなす、狭い方の側の広さ（向きの数だけ足した広さ）と、広い方に対する割合。継ぎ目や端の隙間から少し見えるだけなら、片側の面とする */
const BOTH = { wide: 1e-3, share: 0.1 };
/** 両側から見える面に持たせる厚み。表と裏が同じ所に重なると、影が縞になる */
const THICK = 0.002;
/** 直す所を減らすときの、裏の見える広さの下限。小さい順に試す */
export const LEAST = [0, 2e-4, 4e-4, 7e-4, 1e-3, 1.5e-3, 2e-3, 3e-3, 4.5e-3, 7e-3, 1e-2, 2e-2];

/** 三角形の中の点を、広さに合わせた数だけ、まんべんなく取る */
function spots(a, b, c, area) {
  const n = Math.min(40, 4 + Math.ceil(area / 4e-4)), out = [];
  for (let i = 0; i < n; i++) {
    let u = (0.5 + i * 0.7548776662) % 1, v = (0.5 + i * 0.5698402910) % 1;
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    // 縁の継ぎ目から光線が抜けないように、少し内側へ寄せる
    u = 0.03 + u * 0.91; v = 0.03 + v * 0.91;
    out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v));
  }
  return out;
}

/** 裏が見える三角形を探す。t: 添字の並びでの位置 / near: 表の向き / back・front: 裏・表が、見る向きを通して見える広さ */
function find(part, shift, hit) {
  const at = (i) => [0, 1, 2].map((k) => part.pos[i * 3 + k] + shift[k]), found = [];
  for (let t = 0; t < part.idx.length; t += 3) {
    const [a, b, c] = part.idx.slice(t, t + 3).map(at), u = b.map((x, k) => x - a[k]), v = c.map((x, k) => x - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], twice = Math.hypot(...n), area = twice / 2;
    if (area < SMALL) continue;
    const near = n.map((x) => x / twice), from = spots(a, b, c, area);
    /** quick: 見えると分かった所で止める */
    const seen = (side, quick) => {
      let sum = 0;
      for (const d of EYES) {
        const wide = area * side * (near[0] * d[0] + near[1] * d[1] + near[2] * d[2]);
        if (wide < SMALL) continue;
        const open = (wide * from.filter((p) => !hit(p, d, 9)).length) / from.length;
        if (open < SMALL) continue;
        sum += open;
        if (quick) break;
      }
      return sum;
    };
    if (seen(-1, true)) found.push({ t, near, back: seen(-1), front: seen(1) });
  }
  return found.flatMap((f) => {
    const both = Math.min(f.front, f.back) > Math.max(BOTH.wide, Math.max(f.front, f.back) * BOTH.share);
    return both || f.back > f.front ? [{ ...f, both }] : [];
  });
}

/** 見つけた三角形を直した頂点と添字を返す（part は書き換えない）。least: 裏の見える広さがこれより狭ければ直さない */
function mend(part, found, least) {
  const pos = [...part.pos], nrm = [...part.nrm], col = [...part.col], idx = [], made = new Map(), todo = new Map(), uses = new Map(), turns = new Map(), done = { turned: 0, doubled: 0 };
  const count = (map, t) => { for (const i of part.idx.slice(t, t + 3)) map.set(i, (map.get(i) ?? 0) + 1); };
  for (let t = 0; t < part.idx.length; t += 3) count(uses, t);
  for (const f of found) if (!f.both) count(turns, f.t);
  // 花びらのように離れた 1 枚は、まるごと裏返しても頂点が増えない
  for (const f of found) if (f.back >= least || (!f.both && part.idx.slice(f.t, f.t + 3).every((i) => turns.get(i) === uses.get(i)))) todo.set(f.t, f);
  /** 頂点 i を、向き face の面で使う。間引いた後は、頂点の法線が面と逆を向いていることがあるので、面に合う方へそろえる。thick: 面の外へずらす量 */
  const corner = (i, face, thick, name) => {
    const n = part.nrm.slice(i * 3, i * 3 + 3), side = n[0] * face[0] + n[1] * face[1] + n[2] * face[2], flat = Math.abs(side) < 0.1;
    if (side >= 0.1 && !thick) return i;
    const key = `${i} ${flat ? name : side > 0} ${thick}`;
    if (!made.has(key)) {
      const to = flat ? face : n.map((x) => x * Math.sign(side));
      made.set(key, pos.length / 3);
      for (let k = 0; k < 3; k++) { pos.push(part.pos[i * 3 + k] + to[k] * thick); nrm.push(to[k]); }
      col.push(...part.col.slice(i * 4, i * 4 + 4));
    }
    return made.get(key);
  };
  for (let t = 0; t < part.idx.length; t += 3) {
    const tri = part.idx.slice(t, t + 3), f = todo.get(t);
    if (!f) { idx.push(...tri); continue; }
    const [i, j, k] = tri, far = f.near.map((x) => -x), flip = (thick) => [i, k, j].map((p) => corner(p, far, thick, `${t}b`));
    if (!f.both) { done.turned++; idx.push(...flip(0)); continue; }
    // 広く見える側を元の位置に残し、狭い側をずらす。逆にすると、隣との継ぎ目に隙間が見える
    done.doubled++;
    idx.push(...tri.map((p) => corner(p, f.near, f.back > f.front ? THICK : 0, `${t}a`)), ...flip(f.back > f.front ? 0 : THICK));
  }
  return { pos, nrm, col, idx, done };
}

/** parts: bake.mjs の collect が集めた頂点。shift(key): その部品の頂点に足すと模型の座標になる量。
    返すのは、下限 least を渡すと、直した頂点と数を返す関数（parts は書き換えない）。光線を当てるのは、最初の 1 回だけ */
export function orient(parts, shift) {
  const solid = [], all = [], found = new Map();
  for (const [key, part] of parts) {
    const o = shift(key);
    for (const i of part.idx) for (let k = 0; k < 3; k++) { const x = part.pos[i * 3 + k] + o[k]; all.push(x); if (key.endsWith('/solid')) solid.push(x); }
  }
  // 透けない物は、ガラスの奥にあっても見える
  const hits = { solid: caster(new Float32Array(solid)), all: caster(new Float32Array(all)) };
  for (const [key, part] of parts) found.set(key, find(part, shift(key), hits[key.endsWith('/solid') ? 'solid' : 'all']));
  return (least) => {
    const mended = new Map(), faces = { turned: 0, doubled: 0, least };
    for (const [key, part] of parts) { const { done, ...now } = mend(part, found.get(key), least); mended.set(key, now); faces.turned += done.turned; faces.doubled += done.doubled; }
    return { parts: mended, faces };
  };
}
