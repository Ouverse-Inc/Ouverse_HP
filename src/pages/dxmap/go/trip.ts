/* 「うちもこれ」で選んだ画面の並び。この端末の中（localStorage）だけに番地を持ち、外へは送らない。
   人にもらったリンク（?go=…）の並びは借りているだけで、触るまで自分の並びを上書きしない */
import { useSyncExternalStore } from 'react';
import { INDUSTRIES } from '../data';
import { ANY } from '../find/keys';

export const MAX = 8;
const KEY = 'dxm.go';

export interface Trip {
  /** 画面の番地（<業種 id>.<鍵>）。見せる順 */
  list: readonly string[];
  /** もらったリンクの並び */
  borrowed: boolean;
}
const EMPTY: Trip = { list: [], borrowed: false };

const owners = new Set([ANY, ...INDUSTRIES.map((d) => d.id)]);
/** 番地の形をしたものだけを、重なりを除いて MAX まで。画面が本当にあるかは、索引を読んでから prune で確かめる */
const clean = (text: string | null) => [...new Set((text ?? '').split(',').map((s) => s.trim()))].filter((id) => /^[a-z]+\.[a-z]+$/.test(id) && owners.has(id.split('.')[0])).slice(0, MAX);
const read = () => { try { return clean(localStorage.getItem(KEY)); } catch { return []; } };
const write = (list: readonly string[]) => { try { if (list.length) localStorage.setItem(KEY, list.join(',')); else localStorage.removeItem(KEY); } catch { /* 残せない端末では、開いている間だけ持つ */ } };

let now = EMPTY, begun = false;
const past: Trip[] = [], ears = new Set<() => void>();
const tell = (next: Trip) => { now = next; for (const f of ears) f(); };
/** 初めて使うときに、この端末の並びを読む */
const begin = () => { if (begun) return; begun = true; now = { list: read(), borrowed: false }; };
/** 住所の go に入っている並び */
export const listInUrl = (search: string) => clean(new URLSearchParams(search).get('go'));
/** 触った並びは自分のものになる。住所に残った go は、もう今の並びではないので外す */
function own(list: readonly string[], keep = true) {
  if (keep) past.push(now);
  write(list);
  const url = new URL(location.href);
  if (url.searchParams.has('go')) { url.searchParams.delete('go'); history.replaceState(history.state, '', url); }
  tell({ list, borrowed: false });
}

export const trip = {
  now() { begin(); return now; },
  /** もらったリンクの並びを借りる */
  borrow(list: readonly string[]) {
    if (!list.length || list.join() === trip.now().list.join()) return;
    past.push(now);
    tell({ list, borrowed: true });
  },
  /** 入れる・外す。MAX を越えるときは入れない */
  toggle(id: string): 'on' | 'off' | 'full' {
    const { list } = trip.now();
    if (list.includes(id)) { own(list.filter((x) => x !== id)); return 'off'; }
    if (list.length >= MAX) return 'full';
    own([...list, id]);
    return 'on';
  },
  move(id: string, by: 1 | -1) {
    const list = [...trip.now().list], i = list.indexOf(id), j = i + by;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    own(list);
  },
  clear() { own([]); },
  /** 1 つ前の並びに戻す。戻せなければ false */
  undo() {
    const was = past.pop();
    if (!was) return false;
    if (!was.borrowed) write(was.list);
    tell(was);
    return true;
  },
  canUndo: () => past.length > 0,
  /** 索引に無い画面を外す（データを直して番地が消えたとき） */
  prune(known: (id: string) => boolean) { const { list } = trip.now(), left = list.filter(known); if (left.length < list.length) { if (now.borrowed) tell({ list: left, borrowed: true }); else own(left, false); } },
};
const listen = (f: () => void) => {
  ears.add(f);
  // ほかのタブで変わったら合わせる
  const sync = (e: StorageEvent) => { if (e.key === KEY && !now.borrowed) tell({ list: read(), borrowed: false }); };
  addEventListener('storage', sync);
  return () => { ears.delete(f); removeEventListener('storage', sync); };
};
export const useTrip = () => useSyncExternalStore(listen, trip.now, () => EMPTY);

const query = (list: readonly string[]) => (list.length ? `?go=${list.join(',')}` : '');
/** 人に送るリンク・A4 の 1 枚・相談のページ。どれも番地だけを付け、打った言葉は付けない */
export const linkOf = (list: readonly string[]) => `${location.origin}/dx-map${query(list)}`;
export const sheetPath = (list: readonly string[]) => `/dx-map?sheet&go=${list.join(',')}`;
export const contactPath = (contact: string, list: readonly string[]) => contact + query(list);
