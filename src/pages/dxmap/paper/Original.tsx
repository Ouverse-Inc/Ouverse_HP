/* いまの紙。中身は compose.ts が画面から読んだ場所に書き、ここでは紙・筆記具・金具を重ねる */
import './paper.css';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import type { ScreenInfo } from '../content';
import { phrasesOf } from '../result/text';
import type { Trace, Word } from './art';
import type { Page } from './compose';
import { Hand, Ring, Rule, Seal } from './hand';
import { isBoard, isDesk, isPrinted, markOf, noteOf, type Stock } from './stock';

export const PAPER_FICTION = '架空のデータによる紙の例';
/** 紙の陰影: 十字の折り目 / ノド / ゆるい波。白板には重ねない */
const lightOf = (stock: Stock) => (isBoard(stock) ? null : stock === 'form' || stock === 'map' ? 'fold' : stock === 'note' ? 'page' : 'flat');
/** 下に見える物と、上に載る物 */
const UNDER: Partial<Record<Stock, readonly string[]>> = { note: ['spine'], carbon: ['ply a', 'ply b'], clip: ['plank'] }, OVER: Partial<Record<Stock, string>> = { wb: 'pens', magnet: 'pens', clip: 'clasp', cal: 'rings', file: 'cord' };

/** 同じペン先の線を 1 つにまとめる。かすれは、まとまりごとに 1 回だけ掛ける */
const Lines = ({ list }: { list: readonly Trace[] }) => <>{list.map(({ d, pen }, i) => d && <path key={i} className={pen} d={d} />)}</>;
const isInk = ({ pen }: Trace) => pen !== 'print';

function Text({ word: x, i, w, u }: { word: Word; i: number; w: number; u: number }) {
  const place: CSSProperties = x.side === 'r' ? { right: `${(w - x.r).toFixed(1)}px` } : { left: `${(x.side === 'c' ? (x.l + x.r) / 2 : x.l).toFixed(1)}px` };
  return (
    <span className="ci" data-big={x.size > 20 * u || undefined} data-side={x.side} data-w={(x.r - x.l).toFixed(1)} data-max={x.max?.toFixed(1)} style={{ ...place, top: `${x.y.toFixed(1)}px`, fontSize: `${(x.size * (x.scale ?? 1)).toFixed(2)}px` }}>
      {x.print ? <span className={`pr ${x.print === true ? '' : x.print} ${x.pen ?? ''}`}>{x.s}</span> : <Hand pen={x.pen} id={i}>{x.s}</Hand>}
      {x.ring && <Ring of={x.s} id={i} pen={x.pen === 'blue' ? 'blue' : 'red'} />}
      {x.under && <Rule id={x.s} lines={x.under} pen={x.pen === 'blue' ? 'blue' : 'red'} />}
    </span>
  );
}

/** 手で書いた字は画面の字より広い。画面の幅に字送りを寄せ、それでも隣にかかる字だけ縮める */
function fit(root: HTMLElement) {
  const least = Math.max(12, parseFloat(getComputedStyle(root).getPropertyValue('--least')) || 12), box = root.getBoundingClientRect();
  const measure = () => [...root.querySelectorAll<HTMLElement>('.ci')].map((e) => { const text = e.firstElementChild as HTMLElement, q = e.getBoundingClientRect(); return { e, text, side: e.dataset.side, want: +e.dataset.w!, max: +(e.dataset.max ?? Infinity), n: text.childElementCount, l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width, size: parseFloat(getComputedStyle(text).fontSize) }; });
  const list = measure();
  for (const x of list) if (x.side === 'l' && x.n > 1 && x.text.matches('.hw')) x.text.style.letterSpacing = `${Math.max(-0.075 * x.size, Math.min(x.n > 5 ? 0.12 * x.size : 0, (x.want - x.w) / x.n)).toFixed(2)}px`;
  const now = measure();
  for (const a of now) {
    if (!a.w) continue;
    let from = box.left + 4, to = box.right - 4;
    const mid = (a.l + a.r) / 2;
    for (const b of now) {
      if (a === b || !b.w || Math.min(a.b, b.b) - Math.max(a.t, b.t) < 5) continue;
      if ((b.l + b.r) / 2 > mid) to = Math.min(to, b.side === 'l' ? b.l : Math.max(b.l, mid)); else from = Math.max(from, b.side === 'r' ? b.r : Math.min(b.r, mid));
    }
    // 長い文は、画面と同じ幅で終わらせる
    const room = Math.min(a.max, a.n > 14 && a.side === 'l' ? a.want * 1.02 : Infinity, a.side === 'l' ? to - a.l - 5 : a.side === 'r' ? a.r - from - 5 : Infinity);
    if (a.w > room && room > 8) a.e.style.fontSize = `${parseFloat(a.e.style.fontSize) * Math.max(0.84, room / a.w, Math.min(1, least / a.size))}px`;
  }
}

export function Original({ info, page }: { info: ScreenInfo; page: Page }) {
  const { stock, id, act } = info, { w, h, u, m, head, strip, words, art } = page, mark = markOf(id) >>> 3, note = noteOf(id, stock), light = lightOf(stock), kind = 'mock' in info.body ? info.body.mock.kind : info.body.built;
  const text = useRef<HTMLDivElement>(null), lines = art.lines ?? [], pad = m ? 14 : 20 * u;
  useLayoutEffect(() => fit(text.current!), [page]);
  const stamped = !isBoard(stock) && !isDesk(stock) && !['map', 'cal', 'note'].includes(stock) && kind !== 'sheet';
  /** スマホでは題の下に断りを置く。用箋ばさみは金具の下から、机の上は紙テープの下に */
  const lift = stock === 'clip' ? 4 : isDesk(stock) ? -16 : -11, bare = !note || ['wb', 'magnet', 'note', 'cal', 'map'].includes(stock), layers = ['', 'pencil'] as const;
  return (
    <div className="obj" role="img" aria-label={`いまの紙の例。${info.paper}。${info.title}。${act.idle}`} data-stock={isBoard(stock) ? 'wb' : isDesk(stock) ? 'desk' : stock} data-kind={kind} data-mag={stock === 'magnet' || undefined}>
      <div aria-hidden="true">
        {UNDER[stock]?.map((c) => <i key={c} className={c} />)}
        <div className="leaf">
          {art.base && <svg className="cl" viewBox={`0 0 ${w} ${h}`}><Lines list={art.base} /></svg>}
          <div className="lay">{art.under}</div>
          <svg className="cl" viewBox={`0 0 ${w} ${h}`}><Lines list={lines.filter((x) => !isInk(x))} /></svg>
          <svg className="cl ink" viewBox={`0 0 ${w} ${h}`}><Lines list={lines.filter(isInk)} /></svg>
          <div className="lay" ref={text}>
            {layers.map((pen) => <div key={pen} className={`ink ${pen}`}>{words.map((x, i) => !x.print && (x.pen === 'pencil') === (pen === 'pencil') && <Text key={i} word={x} i={i} w={w} u={u} />)}</div>)}
            {words.map((x, i) => x.print && <Text key={i} word={x} i={i} w={w} u={u} />)}
          </div>
          <div className="lay ink">{art.over}</div>
          <p className="ttl" style={{ left: pad, top: head.y + (m ? lift : 0) }}>{isPrinted(stock) && !isDesk(stock) ? <span className="pr">{info.title}</span> : <Hand>{info.title}</Hand>}</p>
          {stamped && <span className="kaku" style={{ top: head.y }}><i><Seal id={id}>確認</Seal></i><i /></span>}
          <p className={bare ? 'say' : 'say slip-n'} style={{ left: pad, top: strip.y, maxWidth: w - pad * 2, ...(!bare && { '--st': note }) } as CSSProperties}>{phrasesOf(act.idle).map((s, i) => <Hand key={i} pen="red" id={i}>{s}</Hand>)}</p>
          <p className="fic" style={m ? { left: pad, top: head.y + lift + (isDesk(stock) ? 31 : 25) } : { right: pad + (stamped ? 104 * u : 0), top: head.y }}>{PAPER_FICTION}</p>
        </div>
        {light && <i className="lt" data-l={light} style={{ transform: `scale(${stock !== 'note' && mark & 1 ? -1 : 1}, ${mark & 2 ? -1 : 1})` }} />}
        {OVER[stock] && <i className={OVER[stock]} />}
      </div>
    </div>
  );
}
