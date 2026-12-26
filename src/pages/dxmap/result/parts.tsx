/* ひな形と作り込みの画面で使う小さな部品。動く所には名前を付けておき、動きは motion.ts がまとめて付ける。
   data-f 平行に動く所の名前 / data-fs 伸び縮みする面の名前 / data-r 行（変わった行は hit） */
import { createContext, useContext, type ReactNode } from 'react';
import { flow, show } from './text';
import type { SignKind } from './types';

export const cls = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ');
export const pc = (v: number) => `${+v.toFixed(3)}%`;
export const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

const LINE = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const SHAPES: Record<SignKind, ReactNode> = {
  ok: <path d="M2.5 7.4 5.7 10.5 11.5 3.7" {...LINE} strokeWidth="1.8" />,
  ng: <><path d="M7 1.2 13.4 12.6H.6z" fill="currentColor" /><path d="M7 5v3.7M7 10v1.1" stroke="#fff" strokeWidth="1.5" /></>,
  wait: <><circle cx="7" cy="7" r="5.4" {...LINE} strokeWidth="1.6" /><path d="M7 4v3.2l2.2 1.4" {...LINE} strokeWidth="1.5" /></>,
  bad: <><circle cx="7" cy="7" r="6.4" fill="currentColor" /><path d="m4.8 4.8 4.4 4.4m0-4.4-4.4 4.4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" /></>,
  now: <><circle cx="7" cy="7" r="5.4" {...LINE} strokeWidth="1.6" /><path d="M7 3.6a3.4 3.4 0 0 1 0 6.8z" fill="currentColor" /></>,
  plan: <circle cx="7" cy="7" r="5.4" {...LINE} strokeWidth="1.6" />,
};
/** 状態の印。色が無くても形で分かる。必ず言葉を添えて使う */
export const Sign = ({ is }: { is: SignKind }) => <svg className="sg" data-is={is} viewBox="0 0 14 14" aria-hidden="true">{SHAPES[is]}</svg>;

/** 狭い画面では、値も文節で折り返す */
export const Narrow = createContext(false);

interface ValProps { /** 動きの名前 */ k: string; was?: string | number; now?: string | number; /** 押した後か */ d: boolean; className?: string; /** 長い文。いつも文節で折り返す */ free?: boolean }
/** 変わりうる値。替わった後は、前の値（s）を重ねておき、短い間だけ見せる。
    前の値に言葉が足されただけ（15,120円 → 15,120円（確認中））なら、前の値は消さず、足した所だけを青くする。前の値がマイナスなら、線を引かず「前は –8」と書く */
export function Val({ k, was, now, d, className, free }: ValProps) {
  const narrow = useContext(Narrow), put = (v: string | number) => (free || narrow ? flow(show(v)) : show(v)), base = cls('v', free && 'free', className);
  const changed = d && was !== undefined && now !== undefined && was !== now, v = (d ? now ?? was : was ?? now) ?? '';
  const added = changed && typeof was === 'string' && was && String(now).startsWith(was) ? String(now).slice(was.length) : '';
  if (added && !/^[\d.,]/.test(added)) return <span className={cls(base, 'add')} data-f={k}>{put(was!)}<b className="nw">{put(added)}</b></span>;
  if (!changed) return <span className={base} data-f={k}>{put(v)}</span>;
  const minus = /^–\d/.test(show(was));
  return (
    <span className={cls(base, 'chg')} data-f={k}>
      <s aria-hidden="true" className={minus ? 'neg' : undefined}><span>{minus && '前は '}{put(was)}</span></s>
      <b className="nw">{put(v)}</b>
      <span className="sr">（前は{show(was)}）</span>
    </span>
  );
}

/** 名前で突き合わせた行 */
export interface Pair<T> { k: string; b?: T; a?: T; /** いま出す方 */ it: T; /** 並びの何番目か */ at: number; hit: boolean; fresh: boolean }
/** 同じ名前が続いたら「名前#2」にする */
export const uniq = <T,>(list: readonly T[], name: (x: T) => string) => { const n = new Map<string, number>(); return list.map((x) => { const k = name(x), c = (n.get(k) ?? 0) + 1; n.set(k, c); return c > 1 ? `${k}#${c}` : k; }); };
/** 押す前と後の行を、名前で組にする。並びは、いま出す方の順 */
export function pair<T>(before: readonly T[], after: readonly T[], name: (x: T) => string, d: boolean): Pair<T>[] {
  const kb = uniq(before, name), ka = uniq(after, name), find = (list: readonly T[], keys: string[], k: string): T | undefined => list[keys.indexOf(k)];
  return (d ? ka : kb).map((k, at) => { const b = find(before, kb, k), a = find(after, ka, k); return { k, b, a, at, it: (d ? a : b)!, hit: d && !same(b, a), fresh: d && b === undefined }; });
}

/** 1 行。変わった行には hit、増えた行には fresh が付く */
export const Row = ({ r, className, children }: { r: { k: string; hit: boolean; fresh?: boolean }; className?: string; children: ReactNode }) => (
  <div className={cls('row', className, r.hit && 'hit', r.fresh && 'fresh')} data-r data-row={r.k}>{children}</div>
);
/** 折れ線や道の path を、点の並びから作る */
export const line = (points: readonly (readonly [number, number])[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('');

export const FICTION = '架空のデータによる画面の例';
/** 右上の × */
export const Shut = ({ label, onClick }: { label: string; onClick(): void }) => <button type="button" className="px" aria-label={label} onClick={onClick}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button>;
