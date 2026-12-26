/* 画面を読んで、紙に書く中身を 1 枚分そろえる。描くのは Original.tsx */
import type { ScreenInfo } from '../content';
import type { MockData, MockKind } from '../result/types';
import type { Art, Draw, Script, Word } from './art';
import { sideOf } from './art';
import { BUILT_DRAWS } from './built';
import { DRAWS } from './kinds';
import { read, type Line, type Rect } from './read';
import { isPrinted } from './stock';

export interface Page { w: number; h: number; u: number; m: boolean; head: Rect; strip: Rect; words: readonly Word[]; art: Art }

/** 1 つの文の入れ物 */
const holder = (e: Element | null) => { while (e && getComputedStyle(e).display.startsWith('inline')) e = e.parentElement; return e; };

/** 画面では数だけ太い、単位だけ小さい、などで細切れになった字を、紙ではひと続きに書く */
function join(list: readonly (Line & { script: Script })[]): Word[] {
  const out: (Word & { box: Element | null })[] = [];
  for (const { script, ...x } of list) {
    const side = script.side ?? sideOf(x), word = { s: x.s, l: x.l, r: x.r, y: x.y, size: x.size, ...script, side, box: holder(x.el) }, last = out[out.length - 1];
    const gap = last ? word.l - last.r : 0, near = last && Math.abs(last.y - word.y) < last.size * 0.35 && gap > -3 && gap < last.size * (last.box === word.box ? 0.6 : 0.3);
    if (near && last.side === side && last.pen === word.pen && !!last.print === !!word.print && (last.box === word.box || (side === 'r' && word.s.length < 3))) {
      last.s += (gap > last.size * 0.2 && !/^[ぁ-ん件枚円社行日%、。）]/.test(word.s) ? ' ' : '') + word.s;
      last.r = word.r;
      last.ring ||= word.ring;
      last.size = Math.max(last.size, word.size);
    } else out.push(word);
  }
  return out;
}

/** root: 押す前の画面の例（.res） */
export function compose(root: HTMLElement, { body, stock }: ScreenInfo, u: number, m: boolean): Page {
  const r = read(root), desk = { u, m, stock, printed: isPrinted(stock) };
  // 種類と中身の組は Mock 型が守っている
  const art = 'built' in body ? BUILT_DRAWS[body.built](r, desk, undefined) : (DRAWS[body.mock.kind] as Draw<MockData[MockKind]>)(r, desk, body.mock.mock);
  const words = join(r.lines().flatMap((x) => { const script = art.pick(x); return script ? [{ ...x, script }] : []; }));
  const own = (q: string) => r.rect(root.querySelector(q)!);
  return { w: r.w, h: r.h, u, m, head: own('.head'), strip: own('.strip'), words: [...words, ...(art.words ?? [])], art };
}
