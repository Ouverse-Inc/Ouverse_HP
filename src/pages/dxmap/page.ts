import { createContext } from 'react';

/** 3D の惑星儀（SkyMap）を出す窓。これより狭いか低い窓と、WebGL の無い端末では、手のひらの版（pocket/）を出す */
export const ORRERY = '(min-width: 1240px) and (min-height: 700px)';
/** HTML に書き込んだ最初の絵（shell.tsx）。ページが描けたら消す */
export const SHELL_ID = 'dxm-shell';
/** 手のひらの版の中で、画面の例に使える幅の見当（px）。0 は惑星儀の版 */
export const Well = createContext(0);
/** 業種・画面の例・一覧へ直に着く人の行き先。index: 業種の番号（無ければ -1）
    key: 最初の見出しの種類。industry 業種 / screen 画面の例 / listed 一覧から開いた画面の例 / mine・find・same 一覧 */
export interface Bound { at: 'sky' | 'industry' | 'screen'; list?: 'find' | 'mine' | 'same'; index: number; key: 'industry' | 'screen' | 'listed' | 'mine' | 'find' | 'same' }
/** 手のひらの版の、見出しと段。横の形では、画面の例は業種か一覧の右に開く */
export function seatOf({ key, at, list }: Bound, wide: boolean) { const head = wide && at === 'screen' ? list ?? 'industry' : key; return { head, at: head === 'industry' ? 'industry' : head === 'screen' || head === 'listed' ? 'screen' : 'list' } as const; }
/** 履歴の場所・住所の #業種・もらったリンク（?go=…）の順に見る。入口から始まるなら null。shell.tsx は、この関数を文字にして HTML に書き込む（外の値を使わない） */
export function boundOf(ids: readonly string[], any: string): Bound | null {
  const was = (history.state as { dxm?: { depth?: number; at: Bound['at']; list?: Bound['list']; industry?: number } } | null)?.dxm, index = ids.indexOf(location.hash.match(/^#([a-z]+)(?:\/\d)?$/)?.[1] ?? '');
  if (was?.depth) return { at: was.at, list: was.list, index: was.industry ?? -1, key: was.at === 'screen' ? (was.list ? 'listed' : 'screen') : was.list ?? 'industry' };
  if (index >= 0) return { at: 'industry', index, key: 'industry' };
  const given = (new URLSearchParams(location.search).get('go') ?? '').split(',').some((s) => { const [, id] = s.trim().match(/^([a-z]+)\.[a-z]+$/) ?? []; return !!id && (id === any || ids.includes(id)); });
  return given ? { at: 'sky', list: 'mine', index: -1, key: 'mine' } : null;
}
/** 画面の例を送っている枠。横の形の手のひらの版では、右の面の中だけが送られる */
export const scrollerOf = (el: Element): Element => { const box = el.closest('.pk-scroll'); return box && getComputedStyle(box).overflowY !== 'visible' ? box : document.scrollingElement!; };
