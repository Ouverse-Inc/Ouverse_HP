/* 描き上がった画面の、字と線の位置を読む。紙は、ここで読んだ場所にそのまま手で書くので、画面を直しても紙が付いてくる */
import type { Area } from './hand';

export interface Rect extends Area { r: number; b: number; x: number; y: number }
/** 画面の 1 行分の字。l・r は左右の端、y は上下の中央、size は字の大きさ */
export interface Line { s: string; el: Element; l: number; r: number; y: number; size: number; center: boolean }

export const area = (l: number, t: number, w: number, h: number): Rect => ({ l, t, w, h, r: l + w, b: t + h, x: l + w / 2, y: t + h / 2 });
export const span = (list: readonly Rect[]) => { const l = Math.min(...list.map((q) => q.l)), t = Math.min(...list.map((q) => q.t)); return area(l, t, Math.max(...list.map((q) => q.r)) - l, Math.max(...list.map((q) => q.b)) - t); };

export type Reader = ReturnType<typeof read>;
/** root: 画面の例（.res） */
export function read(root: HTMLElement) {
  const o = root.getBoundingClientRect(), body = root.querySelector('.body')!, range = document.createRange();
  const place = (r: DOMRect) => area(r.left - o.left, r.top - o.top, r.width, r.height);
  const all = (q: string, from: Element = body) => [...from.querySelectorAll(q)].filter((e) => e.getClientRects().length > 0);
  const rect = (e: Element) => place(e.getBoundingClientRect());
  /** 見えている字を、1 行ずつ。1 つの入れ物の中で細切れになった字（文節・単位）は、同じ行ならつなぐ */
  const lines = (): Line[] => {
    const out: Line[] = [], walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode as Text, el = node.parentElement!;
      if (!node.data.trim() || el.closest('svg, .sr, button, s')) continue;
      range.selectNodeContents(node);
      const boxes = [...range.getClientRects()].filter((r) => r.width > 0.5);
      if (!boxes.length) continue;
      const css = getComputedStyle(el), size = parseFloat(css.fontSize), center = css.textAlign === 'center';
      const put = (s: string, box: DOMRect) => {
        const q = place(box), last = out[out.length - 1];
        if (last && last.el === el && Math.abs(last.y - q.y) < 3 && q.l - last.r < size * 0.5) { last.s += s; last.r = q.r; } else out.push({ s, el, l: q.l, r: q.r, y: q.y, size, center });
      };
      if (boxes.length === 1) { put(node.data, boxes[0]); continue; }
      // 折り返した字は、1 字ずつ見て行に分ける
      let from = 0, box: DOMRect | null = null, right = 0;
      const flush = (to: number) => { if (box) put(node.data.slice(from, to), new DOMRect(box.left, box.top, right - box.left, box.height)); from = to; };
      for (let i = 0; i < node.length; i++) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        if (!r.width) continue;
        if (!box || r.top > box.top + r.height * 0.6) { flush(i); box = r; }
        right = r.right;
      }
      flush(node.length);
    }
    return out.map((x) => ({ ...x, s: x.s.replace(/[\u2060\s]+/g, (c) => (c.includes('\u2060') && !/\s/.test(c) ? '' : ' ')).trim() })).filter((x) => x.s);
  };
  return { w: o.width, h: o.height, body: rect(body), all, rects: (q: string, from?: Element) => all(q, from).map(rect), one: (q: string): Rect | undefined => { const e = all(q)[0]; return e && rect(e); }, rect, lines };
}
