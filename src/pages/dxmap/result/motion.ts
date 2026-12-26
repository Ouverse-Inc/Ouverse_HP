/* 押した後の動き。最後の姿はいつも DOM と CSS にあり、ここは「前の姿 → 最後の姿」を transform と opacity で足すだけ。
   だから途中で止めても、2 回続けて押しても、画面は必ず正しい形で残る。
   使い方: snap(root) で前の姿を写す → stop() → React で描き直す → play(root, 前の姿) */

export const EASE = 'cubic-bezier(.32,0,.1,1)', OUT = 'cubic-bezier(.16,.8,.24,1)';
/** 時間（ms）。shrink: 白い面が縮む / msg: 知らせの札が下りる / item: 1 つの所が変わる / step: 行ごとの遅れ / read: 全部が読めるまで / was: 前の値を見せておく / spot: ほかの行を沈めておく / back: 元に戻す / paper: 書類が出る */
export const T = { shrink: 350, msg: 200, item: 460, step: 70, read: 700, was: 2600, spot: 1100, back: 240, paper: 420 };

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => still.matches;

const live = new Set<Animation>(), timers = new Set<number>(), tidy = new Set<() => void>();
type Options = KeyframeAnimationOptions;
/** 1 つの部品を動かす。終わりの姿は書かず、いまの CSS の姿に着く */
export function run(el: Element | null | undefined, from: Keyframe[], o: Options = {}): Animation | null {
  if (!el || calm()) return null;
  // 1 つだけだと「終わりの姿」と読まれるので、始まりだと書く
  const a = el.animate(from.length === 1 ? [{ offset: 0, ...from[0] }] : from, { duration: T.item, easing: EASE, fill: 'backwards', ...o });
  live.add(a);
  const end = () => { live.delete(a); };
  a.finished.then(end, end);
  return a;
}
export function later(ms: number, f: () => void) { const t = window.setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); }
/** 走っている動きと待ちを全部やめ、足した物を片付ける */
export function stop() {
  for (const a of live) a.cancel();
  live.clear();
  timers.forEach(clearTimeout);
  timers.clear();
  for (const f of tidy) f();
  tidy.clear();
}
/** 動きの間だけ足す物。戻り値を呼ぶか stop() で消える */
export function extra(el: Element) { const f = () => { el.remove(); tidy.delete(f); }; tidy.add(f); return f; }
const finish = (a: Animation | null, f: () => void) => { if (a) a.finished.then(f, () => { /* 途中でやめたときは stop() が片付ける */ }); else f(); };

interface Box { x: number; y: number; w: number; h: number }
const box = (e: Element): Box => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
const all = <E extends Element = HTMLElement>(root: ParentNode, q: string) => [...root.querySelectorAll<E>(q)];
/** 白い面と一緒に縮む、行と見出しの地 */
const BANDS = ':is(.row, .hd, .cap, .ccap)';
/** 狭い画面で縦に積む部分 */
const STACK = '.ground, .head, .bt, .body, .strip';

/** 押す前の姿 */
export interface Snap { move: Map<string, Box>; stretch: Map<string, Box>; bands: Box[]; turn: Map<string, number>; bars: Map<string, HTMLElement>; stack: Map<Element, Box> }
/** 押す前の姿を写しておく（動いている途中なら、その途中の姿） */
export function snap(root: HTMLElement): Snap {
  const below = root.parentElement?.querySelector('.dxm-facts');
  return {
    move: new Map(all(root, '[data-f]').map((e) => [e.dataset.f!, box(e)])),
    stretch: new Map(all(root, '[data-fs]').map((e) => [e.dataset.fs!, box(e)])),
    bands: all(root, `.body ${BANDS}`).map(box),
    turn: new Map(all(root, '[data-turn]').map((e) => [e.dataset.turn!, Number(e.dataset.deg)])),
    // React は同じ要素を使い回すので、描き直す前の棒は写しを取っておく
    bars: new Map(all(root, '.k-board .b[data-row]').map((e) => [e.dataset.row!, e.cloneNode(true) as HTMLElement])),
    stack: new Map([...all(root, STACK), ...(below ? [below] : [])].map((e) => [e, box(e)])),
  };
}

type Job = [el: Element, from: Keyframe[], o: Options];
/** 狭い画面: 縦に積んだ部分（地・帯・中身・下の帯・その下の説明）が、ひとまとまりで新しい場所へ動く */
export function shift(was: Snap) {
  const jobs: Job[] = [];
  let head = 0;
  for (const [e, p] of was.stack) {
    const r = box(e);
    if (!r.h || !p.h) continue;
    let y = p.y - r.y;
    if (e.matches('.head')) head = y;
    if (e.matches('.bt')) y -= head; // ボタンは帯の中なので、帯が動いた分を引く
    if (e.matches('.ground')) { if (Math.abs(y) + Math.abs(p.h - r.h) > 0.6) jobs.push([e, [{ transformOrigin: '0 0', transform: `translateY(${y}px) scaleY(${p.h / r.h})` }], {}]); } else if (Math.abs(y) > 0.6) jobs.push([e, [{ transform: `translateY(${y}px)` }], {}]);
  }
  for (const [e, from] of jobs) run(e, from, { duration: 320, easing: OUT });
}

/** 動かすときの、箱の中の基準（0: 左 / .5: 真ん中 / 1: 右） */
const anchor = (e: Element) => (e.matches('.bt') || e.closest('.num') ? 1 : e.matches('.lb, .pin, .dt, .k-sen .q > .v') ? 0.5 : 0);

interface PlayOptions {
  /** 白い面ごと縮む・戻るとき（全部がそろって動く） */
  wide?: boolean;
  /** 変わる所を動かし始めるまでの待ち */
  lead?: number;
  dur?: number;
  /** 変わった所を見せる（元に戻すときは見せない） */
  mark?: boolean;
  /** 狭い画面 */
  small?: boolean;
}
/** 前の姿から、いまの姿へ。戻り値は、変わった所が全部動き終わる時刻（ms） */
export function play(root: HTMLElement, was: Snap, { wide = false, lead = 0, dur = T.item, mark = true, small = false }: PlayOptions = {}): number {
  if (calm()) return 0;
  const at = wide ? 160 : lead, hits = all(root, '.body [data-r].hit');
  // 何行変わっても、押してから T.read までに読める
  const step = Math.min(T.step, Math.max(0, T.read - at - 470) / Math.max(1, hits.length - 1));
  const when = (e: Element) => { const i = hits.findIndex((h) => h.contains(e)); return i < 0 ? 0 : i * step; };
  const slow = wide ? T.shrink : dur, wait = (e: Element) => (wide ? 0 : lead + when(e)), moved = new Map<Element, [number, number]>();
  // 1. 位置を先に全部測ってから動かす（測ると書くを混ぜない）。中身ごと動いた分は差し引く
  const jobs: Job[] = [], home = root.querySelector('.body')!, before = was.stack.get(home) ?? box(home), now = box(home), ox = now.x - before.x, oy = now.y - before.y;
  const from = (map: Map<string, Box>, key: string, e: Element) => { const p = map.get(key); return p && home.contains(e) ? { ...p, x: p.x + ox, y: p.y + oy } : p; };
  for (const e of all(root, '[data-f]')) {
    if (!mark && e.matches('.end')) continue; // 元に戻す時は線が一度に戻るので、線の先の点も一緒に戻す
    const p = from(was.move, e.dataset.f!, e), r = box(e), up = e.parentElement!.closest('[data-f]'), d0 = up ? moved.get(up) : undefined;
    if ((!r.w && !r.h && !e.matches('.dt')) || (small && !home.contains(e))) continue;
    if (!p) { if (!e.closest('.fresh')) jobs.push([e, [{ opacity: 0 }], { duration: 200, delay: wide ? T.shrink - 60 : wait(e) + 120 }]); continue; }
    const k = anchor(e), dx = p.x + p.w * k - r.x - r.w * k, dy = p.y + (p.h - r.h) * 0.5 - r.y;
    moved.set(e, [dx, dy]);
    const x = dx - (d0?.[0] ?? 0), y = dy - (d0?.[1] ?? 0);
    if (Math.abs(x) + Math.abs(y) > 0.6) jobs.push([e, [{ transform: `translate(${x}px,${y}px)` }], { duration: slow, delay: wait(e) }]);
  }
  for (const e of all(root, '[data-fs]')) {
    const p = from(was.stretch, e.dataset.fs!, e), r = box(e);
    if (!p || (small && e.matches('.ground')) || r.w < 0.5 || r.h < 0.5) continue;
    const x = p.x - r.x, y = p.y - r.y;
    if (Math.abs(x) + Math.abs(y) + Math.abs(p.w - r.w) + Math.abs(p.h - r.h) > 0.8) jobs.push([e, [{ transformOrigin: '0 0', transform: `translate(${x}px,${y}px) scale(${Math.max(p.w / r.w, 0.001)},${p.h / r.h})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: slow, delay: wait(e) }]);
  }
  // 行と見出しの地は、白い面と一緒に縮む
  if (wide) all(root, `.body ${BANDS}`).forEach((e, i) => {
    const p = was.bands[i], r = box(e);
    if (p && r.w && Math.abs(p.w - r.w) + Math.abs(p.x - r.x) > 1) jobs.push([e, [{ transformOrigin: '0 0', transform: `translateX(${p.x - r.x}px) scaleX(${p.w / r.w})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: slow, pseudoElement: '::before' }]);
  });
  for (const [e, k, o] of jobs) run(e, k, o);
  if (!mark) return 0;
  // 2. 変わった所
  const show = (q: string, wait: number | ((e: Element, i: number) => number), duration = 240) => all<Element>(root, q).forEach((e, i) => run(e, [{ opacity: 0 }], { duration, delay: at + (typeof wait === 'number' ? wait : wait(e, i)) }));
  for (const e of all(root, '.body .fresh')) run(e, [{ opacity: 0, transform: 'translateY(-10px)' }], { duration: 320, delay: at + when(e) + 120 });
  for (const e of all(root, '.body .chg')) swap(e, at + when(e));
  show('.body .dt.hit b s', (e) => when(e) + 200, 200);
  show('.gh, .gn, .k-mg .bx em, .was-line', 160);
  show('.new-line', (_, i) => 140 + Math.min(i, 4) * 30, 260);
  for (const e of all(root, '.b.swap')) hold(e, was.bars.get(e.dataset.row!), at + when(e));
  for (const e of all(root, '[data-turn]')) { const deg = was.turn.get(e.dataset.turn!); if (deg !== undefined && deg !== Number(e.dataset.deg)) run(e, [{ transform: `rotate(${deg}deg)` }], { delay: at + when(e) }); }
  for (const e of all<SVGPathElement>(root, 'path.mv')) morph(e, at);
  // 見守りの線: 前の線が左へ進み、空いた所を新しい線が埋める。新しい線は、いまの点（右端）から同じ割合で伸びるので、線と点はずっとつながっている
  for (const e of all<SVGPathElement>(root, 'path.slide')) run(e, [{ transform: `translateX(${e.dataset.x}px) scaleX(${e.dataset.sx})` }], { duration: slow, delay: wait(e) });
  for (const e of all<SVGPathElement>(root, 'path.tail')) { const o = `100px ${e.dataset.y}px`; run(e, [{ transformOrigin: o, transform: 'scale(.001)' }, { transformOrigin: o, transform: 'none' }], { duration: slow, delay: wait(e) }); }
  for (const e of all(root, '.body .add .nw')) run(e, [{ opacity: 0, transform: 'translateX(-6px)' }], { duration: 280, delay: at + when(e) + 120, easing: OUT });
  return at + step * Math.max(0, hits.length - 1) + slow;
}

/** 値の入れ替え: 前の値が線で消されて上へ退き、後の値が下から入る */
function swap(e: HTMLElement, at: number) {
  const s = e.querySelector(':scope > s'), n = e.querySelector(':scope > .nw');
  if (!s || !n) return;
  const a = box(s), b = box(n), x = e.closest('.num') ? b.x + b.w - a.x - a.w : b.x - a.x, y = b.y + b.h / 2 - a.y - a.h / 2, start = { opacity: 1, transform: `translate(${x}px,${y}px)` };
  run(s, [start, { ...start, offset: 0.3 }, { opacity: 1, transform: 'none' }], { delay: at });
  run(s.firstElementChild, [{ transform: 'scaleX(0)' }], { duration: 160, delay: at, pseudoElement: '::after' });
  const rest = getComputedStyle(n).transform;
  run(n, [{ opacity: 0, transform: `${rest === 'none' ? '' : rest} translateY(8px)` }], { duration: 280, delay: at + 190, easing: OUT });
}
/** 名前だけが替わった棒: 前の棒を上に重ねて少し見せ、消す */
function hold(e: HTMLElement, old: HTMLElement | undefined, at: number) {
  if (!old) return;
  const g = old.cloneNode(true) as HTMLElement;
  g.removeAttribute('data-r');
  g.classList.remove('hit', 'swap');
  g.setAttribute('aria-hidden', 'true');
  g.style.cssText = `${e.style.cssText};z-index:3`;
  for (const x of all(g, '[data-f], [data-fs]')) { x.removeAttribute('data-f'); x.removeAttribute('data-fs'); }
  g.querySelector('.sr')?.remove();
  e.after(g);
  finish(run(g, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 470, delay: at }), extra(g));
}
/** 折れ線の形を変える。区切りごとに translate と scale だけで動かし、着いたら本物の線に替える */
function morph(now: SVGPathElement, at: number) {
  const svg = now.ownerSVGElement!, was = svg.querySelector('.was-line');
  if (!was) return;
  const points = (p: Element) => [...p.getAttribute('d')!.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])]), A = points(was), B = points(now);
  if (A.length !== B.length) return;
  const place = (P: number[][], i: number) => { const [x, y] = P[i], [u, v] = P[i + 1], n = (k: number) => (Math.abs(k) < 0.02 ? 0.02 : k); return `translate(${x}px,${y}px) scale(${n(u - x)},${n(v - y)})`; };
  const make = (name: string) => document.createElementNS('http://www.w3.org/2000/svg', name), g = make('g'), off = extra(g), back = () => { now.style.opacity = ''; };
  svg.append(g);
  now.style.opacity = '0';
  tidy.add(back);
  let last: Animation | null = null;
  for (let i = 0; i < A.length - 1; i++) {
    const p = make('path') as SVGPathElement;
    p.setAttribute('class', now.getAttribute('class')!.replace('mv', ''));
    p.setAttribute('d', 'M0 0L1 1');
    p.style.transform = place(B, i);
    g.append(p);
    last = run(p, [{ transform: place(A, i) }, { transform: place(B, i) }], { delay: at });
  }
  finish(last, () => { back(); off(); });
}
