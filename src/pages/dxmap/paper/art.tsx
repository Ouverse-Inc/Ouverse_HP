/* 紙に書くものの型と、どの画面でも使う小さな道具 */
import type { CSSProperties, ReactNode } from 'react';
import type { Stock } from './stock';
import { Box, Hand, Ring, Seal, Tick, wobble, type Area, type Dot } from './hand';
import type { Line, Reader, Rect } from './read';

export type Pen = 'blue' | 'pencil' | 'red';
/** 画面の 1 行を、紙にどう書くか。null なら書かない */
export interface Script {
  pen?: Pen;
  /** 用紙に刷ってある字。type は、点で打った活字 */
  print?: boolean | 'type';
  /** そろえる側。書かなければ、数は右・中央寄せは中央・ほかは左 */
  side?: 'l' | 'c' | 'r';
  ring?: boolean;
  under?: 1 | 2;
  /** 画面と違う字・端・大きさにするとき */
  s?: string; l?: number; r?: number; y?: number; scale?: number; /** 収める幅。無ければ、隣の字まで */ max?: number;
}
export interface Word extends Script { s: string; l: number; r: number; y: number; size: number }
/** 線の種類。print: 刷った罫 / ink・blue・red・pencil: ペン / thin〜: 細い線 */
export interface Trace { d: string; pen: 'print' | 'ink' | 'red' | 'blue' | 'pencil' | 'hatch' | 'redhatch' | 'dash' | 'limit' | 'route' | 'ground' | 'block' | 'road' | 'lane' | 'river'; }
export interface Art {
  pick(line: Line): Script | null;
  /** 下地に引いた罫。敷く物の下に隠れる */
  base?: Trace[];
  /** 字の下に敷く物（紙・付せん・枠） */
  under?: ReactNode[];
  lines?: Trace[];
  /** 画面に無い所へ書く字 */
  words?: Word[];
  /** 字の上に置く物（印・判子） */
  over?: ReactNode[];
}
export interface Desk { u: number; m: boolean; stock: Stock; /** 見出しを刷った紙か。白板とノートは手で書く */ printed: boolean }
export type Draw<D = undefined> = (r: Reader, c: Desk, data: D) => Art;

export const at = ({ l, t, w, h }: Area): CSSProperties => ({ left: `${l.toFixed(1)}px`, top: `${t.toFixed(1)}px`, width: `${w.toFixed(1)}px`, height: `${h.toFixed(1)}px` });
export const grow = (q: Area, x: number, y = x): Area => ({ l: q.l - x, t: q.t - y, w: q.w + x * 2, h: q.h + y * 2 });
export const around = (q: Rect, size: number): Area => ({ l: q.x - size / 2, t: q.y - size / 2, w: size, h: size });
export const put = (key: string, q: Area, className: string, children?: ReactNode, style?: CSSProperties) => <span key={key} className={className} style={{ ...at(q), ...style }}>{children}</span>;

export const tickAt = (key: string, q: Rect, size: number, pen: Pen = 'red') => put(key, around(q, size), 'pt', <Tick id={key} pen={pen} />);
/** 「？」の付せん */
export const askAt = (key: string, q: Rect, u: number) => put(key, { l: q.x - 17 * u, t: q.y - 18 * u, w: 34 * u, h: 36 * u }, 'ask', <Hand pen="red" id={key}>？</Hand>);
export const sealAt = (key: string, q: Rect, size: number, text: string) => put(key, around(q, size), 'pt', <Seal id={key}>{text}</Seal>);
export const boxAt = (key: string, q: Area, className: string, pen = '', twice = false) => put(key, q, className, <Box id={key} pen={pen} twice={twice} />);
export { Hand, Ring };

const n = (v: number) => v.toFixed(1);
export const across = (y: number, l: number, r: number) => `M${n(l)} ${n(y)}H${n(r)}`;
export const down = (x: number, t: number, b: number) => `M${n(x)} ${n(t)}V${n(b)}`;
/** 各行の上の罫 */
export const rules = (rows: readonly Rect[], l?: number, r?: number) => rows.map((q) => across(q.t, l ?? q.l, r ?? q.r)).join('');

/** 画面の折れ線（0〜100 の座標の path）を、紙の px の点に直す */
export function dots(path: Element | null | undefined, box: Rect): Dot[] {
  const list: Dot[] = [];
  let x = 0, y = 0;
  for (const [, op, args] of (path?.getAttribute('d') ?? '').matchAll(/([MLHV])([^A-Za-z]*)/g)) {
    const v = args.trim().split(/[\s,]+/).map(Number);
    if (op === 'H') x = v[0]; else if (op === 'V') y = v[0]; else [x, y] = v;
    list.push([box.l + (x / 100) * box.w, box.t + (y / 100) * box.h]);
  }
  return list;
}
export const pencil = (key: string, points: readonly Dot[], amp = 0.8) => (points.length > 1 ? wobble(key, points, amp) : '');
/** 数や状態のように、右か中央にそろえる字か */
export const sideOf = (x: Line) => (x.el.closest('.num') ? 'r' : x.center ? 'c' : 'l');
export const within = (x: Line, q: string) => x.el.closest(q) !== null;
