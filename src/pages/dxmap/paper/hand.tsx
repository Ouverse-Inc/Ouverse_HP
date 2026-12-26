/* 手で書いた字と線。乱れは文字の中身から決めるので、何度描いても同じ形になる */
import type { CSSProperties } from 'react';
import { em } from '../result/text';

/** 文字の中身を種にした乱数（FNV-1a → mulberry32） */
export function seeded(key: string) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Random = () => number;
const f = (n: number) => +n.toFixed(2);

const TAIL = /[、。，．）」』！？・:：%％]/;
interface Glyph { c: string; style: CSSProperties }
/** 1 字ずつ、傾き・上下・幅を少しずつ変える。数字は傾きを大きめに。句読点は前の字と一緒に動かす */
function scrawl(text: string, r: Random): Glyph[] {
  const cs = [...text], out: Glyph[] = [];
  let drift = 0;
  for (let i = 0; i < cs.length; i++) {
    let c = cs[i];
    if (/\s/.test(c)) { out.push({ c: '\u00a0', style: { width: '.32em' } }); continue; }
    while (i + 1 < cs.length && TAIL.test(cs[i + 1])) c += cs[++i];
    const digit = /[0-9]/.test(c);
    drift = Math.max(-0.05, Math.min(0.05, drift + (r() - 0.5) * 0.035));
    const rot = (r() - 0.5) * (digit ? 7 : 4.6) - 0.6, y = drift + (r() - 0.5) * 0.045, sx = 1 + (r() - 0.5) * (digit ? 0.16 : 0.07), sk = digit ? -4 + (r() - 0.5) * 8 : (r() - 0.5) * 4;
    out.push({ c, style: { transform: `translateY(${y.toFixed(3)}em) rotate(${rot.toFixed(1)}deg) skewX(${sk.toFixed(1)}deg) scaleX(${sx.toFixed(3)})` } });
  }
  return out;
}
/** 手書きの 1 行。pen は blue / pencil / red。何も無ければ黒のボールペン */
export function Hand({ children: text, pen = '', id = '' }: { children: string; pen?: string; id?: string | number }) {
  const r = seeded(text + pen + id), tilt = (r() - 0.55) * 0.9;
  return <span className={`hw ${pen}`} style={{ '--tilt': `${tilt.toFixed(2)}deg` } as CSSProperties}>{scrawl(text, r).map((g, i) => <i key={i} style={g.style}>{g.c}</i>)}</span>;
}

/* ---- 線。箱の大きさに合わせて伸びる（太さは変わらない） ---- */
const Stroke = ({ d, className, box = '0 0 100 100' }: { d: string; className: string; box?: string }) => <svg className={`st ${className}`} viewBox={box} preserveAspectRatio={box === '0 0 100 100' ? 'none' : undefined}><path d={d} /></svg>;

export type Dot = readonly [x: number, y: number];
/** 点をなめらかに結ぶ */
export function smooth(p: readonly Dot[]) {
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], e = p[Math.min(p.length - 1, i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}
/** 1 周と少し回った丸。始まる所・回る向き・傾き・行きすぎの長さを、囲む字ごとに変える。長い字は、角の丸い四角に近い形で囲む */
export function Ring({ of: text, pen = 'red', id = '' }: { of: string; pen?: string; id?: string | number }) {
  const r = seeded(`o${id}${text}`), wide = em(text), n = wide > 3.2 ? 3.6 : wide > 2.4 ? 2.6 : 2, dir = r() < 0.72 ? 1 : -1, from = -1.6 + (r() - 0.5) * 2.4, over = 0.22 + r() * 0.62, drift = (r() < 0.5 ? -1 : 1) * (0.03 + r() * 0.06);
  const tilt = (r() - 0.5) * 0.1, ox = (r() - 0.5) * 3, oy = (r() - 0.5) * 5, sx = 48.5 + r() * 2.5, sy = 46 + r() * 5, bend = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / n), dots: Dot[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, a = from + dir * t * (Math.PI * 2 + over), k = 1 + Math.abs(drift) * (drift > 0 ? t : 1 - t) * 1.7 + (r() - 0.5) * 0.018, x = bend(Math.cos(a)) * sx * k, y = bend(Math.sin(a)) * sy * k;
    dots.push([50 + ox + x, 50 + oy + y + x * tilt]);
  }
  return <Stroke d={smooth(dots)} className={`ring ${pen}`} />;
}
/** 四角。角で少しはみ出す 4 本の線。twice は、上の辺を 2 本にする */
export function Box({ id, pen = '', twice }: { id: string; pen?: string; twice?: boolean }) {
  const r = seeded(`b${id}`), j = (n: number) => (r() - 0.5) * n, side = (x1: number, y1: number, x2: number, y2: number) => `M${f(x1 + j(1.5))} ${f(y1 + j(5))}Q${f((x1 + x2) / 2 + j(2))} ${f((y1 + y2) / 2 + j(4))} ${f(x2 + j(1.5))} ${f(y2 + j(5))}`;
  return <Stroke d={side(-1, 2, 101, 1) + side(99.4, -2, 99.8, 102) + side(101, 98, -1, 99) + side(0.4, 102, 0.4, -2) + (twice ? side(0, 5, 100, 4) : '')} className={`box ${pen}`} />;
}
/** 横の線。lines=2 で二重線 */
export function Rule({ id, pen = 'red', lines = 1 }: { id: string; pen?: string; lines?: number }) {
  const r = seeded(`l${id}`), d = Array.from({ length: lines }, (_, i) => {
    const y = lines === 1 ? 50 : 30 + i * 36, a = (r() - 0.5) * 16, b = (r() - 0.5) * 16;
    return `M${f(-1 - r() * 2)} ${f(y + a)}C30 ${f(y + b)} 66 ${f(y - a)} ${f(100 + r() * 2.5)} ${f(y + b * 0.6)}`;
  });
  return <Stroke d={d.join('')} className={`rule ${pen}`} />;
}
export function Tick({ id, pen = 'red' }: { id: string; pen?: string }) {
  const r = seeded(`v${id}`);
  return <Stroke d={`M${f(3 + r() * 2)} ${f(12 + r() * 2)}Q7 ${f(15 + r() * 2)} ${f(8.6 + r())} ${f(19 + r() * 2)}Q${f(12 + r() * 2)} 9 ${f(21 + r() * 2)} ${f(2 + r() * 2)}`} className={`tick ${pen}`} box="0 0 24 24" />;
}
/** 判子。傾き・濃さ・位置・かすれ方を、押す所ごとに変える */
export function Seal({ children: text, id, big }: { children: string; id: string; big?: boolean }) {
  const r = seeded(`s${text}${id}`);
  return (
    <span className={big ? 'seal big' : 'seal'} style={{ transform: `translate(${((r() - 0.5) * 8).toFixed(1)}%, ${((r() - 0.5) * 8).toFixed(1)}%) rotate(${(-13 + r() * 22).toFixed(1)}deg)`, opacity: f(0.9 + r() * 0.1), filter: `url(#dxm-stamp${1 + Math.floor(r() * 3)})` }}>
      <b>{[...text].map((c, i) => <i key={i}>{c}</i>)}</b>
    </span>
  );
}
/** 点を結ぶ、手で引いた線。点は動かさず、途中だけ amp（px）までたわむ */
export function wobble(id: string, p: readonly Dot[], amp = 0.8) {
  const r = seeded(`w${id}`);
  return p.map((q, i) => {
    if (!i) return `M${f(q[0])} ${f(q[1])}`;
    const a = p[i - 1], dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, o = (r() - 0.5) * amp * 2;
    return `Q${f((a[0] + q[0]) / 2 - (dy / l) * o)} ${f((a[1] + q[1]) / 2 + (dx / l) * o)} ${f(q[0])} ${f(q[1])}`;
  }).join('');
}
export interface Area { l: number; t: number; w: number; h: number }
/** 塗りの代わりの、斜めの線 */
export function hatch(id: string, { l, t, w, h }: Area, gap: number, amp = 1) {
  const r = seeded(`h${id}`), b = t + h, j = () => (r() - 0.5) * amp;
  let d = '';
  for (let x = l - h / 2; x < l + w; x += gap) {
    const from = Math.max(l, x), to = Math.min(l + w, x + h / 2);
    if (to - from >= 1) d += `M${f(from + j())} ${f(b - (from - x) * 2 + j())}L${f(to + j())} ${f(b - (to - x) * 2 + j())}`;
  }
  return d;
}

/** ペン先のかすれ。紙を出すときに 1 回だけ置く */
const stain = (alpha: string) => `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${alpha}`;
const Noise = ({ f, seed, n = 2, out }: { f: string; seed: number; n?: number; out: string }) => <feTurbulence type="fractalNoise" baseFrequency={f} numOctaves={n} seed={seed} result={out} />;
const Shift = ({ by, out }: { by: number; out?: string }) => <feDisplacementMap in="SourceGraphic" in2="n" scale={by} xChannelSelector="R" yChannelSelector="G" result={out} />;
const STAMPS = [[3, 11], [17, 29], [41, 5]];
export const Pens = () => (
  <svg width="0" height="0" className="dxm-pens" aria-hidden="true">
    <defs>
      <filter id="dxm-pen" x="-4%" y="-12%" width="108%" height="124%"><Noise f=".09" seed={4} out="n" /><Shift by={1.1} /></filter>
      <filter id="dxm-pencil" x="-4%" y="-12%" width="108%" height="124%"><Noise f=".9" seed={9} out="g" /><feColorMatrix in="g" values={stain('-2.6 2.35')} result="m" /><feComposite in="SourceGraphic" in2="m" operator="in" /></filter>
      <filter id="dxm-marker" x="-4%" y="-16%" width="108%" height="132%"><Noise f=".05" seed={7} out="n" /><Shift by={1.6} out="d" /><Noise f=".035 .75" seed={21} out="s" /><feColorMatrix in="s" values={stain('-3.2 2.75')} result="m" /><feComposite in="d" in2="m" operator="in" /></filter>
      <filter id="dxm-marker-s" x="-4%" y="-14%" width="108%" height="128%"><Noise f=".07" seed={7} out="n" /><Shift by={0.9} out="d" /><Noise f=".03 .5" seed={21} out="s" /><feColorMatrix in="s" values={stain('-1.7 1.78')} result="m" /><feComposite in="d" in2="m" operator="in" /></filter>
      <filter id="dxm-marker-b" x="-6%" y="-12%" width="112%" height="124%"><Noise f=".05" seed={7} out="n" /><Shift by={1.5} out="d" /><Noise f=".11" seed={33} n={3} out="s" /><feColorMatrix in="s" values={stain('-2.4 2.15')} result="m" /><feComposite in="d" in2="m" operator="in" /></filter>
      {STAMPS.map(([a, b], i) => <filter key={a} id={`dxm-stamp${i + 1}`} x="-10%" y="-10%" width="120%" height="120%"><Noise f=".045" seed={a} out="n" /><Shift by={1.2} out="d" /><feColorMatrix in="n" values={stain('-2.6 2.15')} result="m" /><Noise f=".62" seed={b} out="g" /><feColorMatrix in="g" values={stain('-2.2 2.1')} result="h" /><feComposite in="d" in2="m" operator="in" result="e" /><feComposite in="e" in2="h" operator="in" /></filter>)}
    </defs>
  </svg>
);
