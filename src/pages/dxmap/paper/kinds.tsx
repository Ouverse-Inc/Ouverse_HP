/* 13 のひな形を、紙に書くとどうなるか。場所はすべて画面から読む（read.ts） */
import { em, num } from '../result/text';
import type { MockData, MockKind } from '../result/types';
import { across, askAt, boxAt, dots, down, grow, pencil, put, rules, sealAt, sideOf, tickAt, within, type Draw, type Script, type Trace, type Word } from './art';
import { Ring, Tick, hatch, wobble, type Dot } from './hand';
import { area, span, type Line, type Rect } from './read';
import { isBoard } from './stock';

const PENS = { done: undefined, now: 'blue', plan: undefined, warn: 'red' } as const;
const stateOf = (e: Element) => (['done', 'now', 'plan', 'warn'] as const).find((s) => e.classList.contains(s)) ?? 'plan';

/** 割り当て表 */
const board: Draw = (r, c) => {
  const { u, m, stock } = c, wb = isBoard(stock), body = r.body, rows = r.all(m ? 'section' : '.row').map((e) => ({ e, q: r.rect(e) }));
  const label = (x: Line): Script => (within(x, '.hd') ? { print: c.printed, side: 'c' } : within(x, '.nm, h4') ? { max: wb && !m ? 86 * u : undefined } : within(x, '.none') ? { pen: 'pencil' } : { pen: PENS[stateOf(x.el.closest('.b, .bl')!)], ...(within(x, '.b') ? { side: 'c' as const, max: r.rect(x.el.closest('.b')!).w - 12 * u } : { side: sideOf(x), y: x.y - 2 }) });
  const names = wb ? r.all('.nm, h4').map((e, i) => { const q = r.rect(e), h = m ? 24 : 34 * u; return put(`名${i}`, { l: m ? 8 : 9 * u, t: q.y - h / 2, w: m ? em(e.textContent!) * 16 + 24 : 102 * u, h }, 'plate'); }) : [];
  if (m) return { pick: label, under: names, lines: [{ d: rules(rows.slice(1).map((x) => x.q)), pen: 'print' }, ...r.all('.bl').map((e): Trace => { const q = r.rect(e.querySelector('i')!), s = stateOf(e); return { d: hatch(`棒${e.textContent}`, q, 5, 0.8) + wobble(`棒${e.textContent}`, [[q.l, q.t], [q.r, q.t], [q.r, q.b], [q.l, q.b], [q.l, q.t]], 0.5), pen: s === 'warn' ? 'red' : s === 'now' ? 'blue' : 'ink' }; })] };
  const cols = r.rects('.cols > span'), track = r.one('.tr')!, bars = r.all('.b').map((e, i) => ({ i, s: stateOf(e), q: r.rect(e.querySelector('i')!), sign: e.querySelector('.sg') }));
  return {
    pick: label,
    under: [...names, ...bars.map(({ i, s, q }) => boxAt(`棒${i}`, grow(q, -1 * u, -2 * u), `bar ${s}`, s === 'now' ? 'blue' : s === 'warn' ? 'red' : 'thin', s === 'warn'))],
    base: [{ d: rules(rows.map((x) => x.q), body.l, body.r) + cols.map((q) => down(q.l, body.t + (c.printed ? 0 : 6 * u), body.b)).join('') + down(track.r, body.t, body.b), pen: 'print' }],
    words: bars.flatMap(({ sign }): Word[] => { if (!sign) return []; const q = r.rect(sign); return [{ s: '！', l: q.l - 7 * u, r: q.r - 7 * u, y: q.y, size: 15 * u, pen: 'red', side: 'c' }]; }),
    over: bars.filter((x) => x.s === 'done').map(({ i, q }) => put(`済${i}`, { l: q.r - 15 * u, t: q.b - 16 * u, w: 17 * u, h: 17 * u }, 'pt', <Tick id={`済${i}`} />)),
  };
};

/** 机の上の 2 枚。左の紙には項目も書いてある */
const match: Draw = (r, c) => {
  const { u, m } = c, heads = r.rects('.hd b'), rows = r.all('.row'), pages = rows.map((e) => r.all('.p', e).map(r.rect)), names = rows.map((e) => r.rect(e.querySelector('.nm')!)), end = pages[pages.length - 1][0].b;
  const left = area(m ? heads[0].l : r.body.l + 12 * u, heads[0].t, heads[0].r - (m ? heads[0].l : r.body.l + 12 * u), end - heads[0].t), right = area(heads[1].l, heads[1].t, heads[1].w, end - heads[1].t);
  const line = (q: Rect, k: 0 | 1) => (m ? pages : pages.slice(1)).map((p) => across(p[k].t, q.l, q.r)).join('');
  return {
    pick: (x) => (within(x, '.hd') ? { print: true } : within(x, '.nm') ? (m ? { l: x.l + 10 } : {}) : { pen: x.el.closest('.p')!.previousElementSibling!.matches('.mid') ? 'blue' : undefined, ...(within(x, '.row.x') && x.el.closest('.p')!.nextElementSibling === null ? { pen: 'red', ring: true } : {}) }),
    under: [...(m ? [put('机', grow(r.body, -5, -5), 'sheet')] : []), put('左', left, 'sheet'), put('右', right, 'sheet second')],
    lines: [{ d: line(left, 0) + (m ? '' : down(heads[0].l, pages[0][0].t, end)), pen: 'print' }, { d: line(right, 1), pen: 'print' }],
    over: rows.map((e, i) => { const q = r.rect(e.querySelector('.mid')!), at = area(q.l, q.t, q.w, q.h); return e.matches('.x') ? askAt(`違${i}`, at, m ? 0.8 : u) : tickAt(`同${names[i].t}`, at, 17 * u); }),
  };
};

/** 左に元の紙、右に書き写した欄 */
const capture: Draw<MockData['capture']> = (r, { u, m, printed }, b) => {
  const q = r.one('blockquote')!, src = r.one('.src')!, voice = b.source === '音声', type = b.source === '写真' && /領収書|¥/.test(b.sourceText), rows = r.rects('.row'), doubt = r.lines().filter((x) => within(x, '.row.x') && !within(x, '.nm, .mk')).map((x) => area(x.l, x.y - x.size * 0.7, (x.r - x.l) * 1.06, x.size * 1.4)), h = voice && !m ? src.b - 22 * u - q.t : q.h;
  return {
    pick: (x) => (within(x, '.h, .mk') ? null : within(x, 'blockquote') ? (type ? { print: 'type', max: q.r - x.l - 12 * u } : { pen: b.source === '手書き' ? 'pencil' : undefined }) : within(x, '.nm') ? { print: printed } : { pen: within(x, '.row.x') ? 'pencil' : 'blue' }),
    under: [put('元', { ...q, h: m && voice ? src.b - 12 - q.t : h }, b.source === 'FAX' ? 'slip fax' : 'slip', <i style={{ left: '50%' }} />)],
    lines: [{ d: rows.map((x) => across(x.b - x.h * (m ? 0.12 : 0.18), x.l + (m ? 104 : 118 * u), x.r - (m ? 14 : 20 * u))).join('') + (m ? '' : down(src.r, r.body.t, r.body.b)), pen: 'print' }],
    over: doubt.length ? [put('疑', grow(span(doubt), m ? 13 : 15 * u, m ? 4 : 5 * u), 'pt', <Ring of="疑わしい所" id={Math.round(q.t)} />)] : [],
  };
};

/** 在庫と期限 */
const stock: Draw<MockData['stock']> = (r, { u, m, printed }, b) => {
  const rows = r.all('.row'), days = b.rows.every((x) => x.unit === '日'), of = (x: Line) => { const e = x.el.closest('.row'); return e ? rows.indexOf(e) : -1; }, cells = r.rects('.hd > *');
  return {
    pick: (x) => {
      if (within(x, '.hd')) return within(x, '.ln') ? null : { print: printed, side: sideOf(x) };
      const i = of(x), row = b.rows[i], low = row.now < row.min;
      if (within(x, '.q')) return x.el.tagName === 'SMALL' ? { s: num(row.now) + row.unit, side: 'r', pen: low ? 'red' : 'blue', ring: low } : null;
      return within(x, '.out') ? { pen: low ? 'red' : undefined, under: low ? 1 : undefined } : { side: sideOf(x) };
    },
    lines: [{ d: rules(rows.map(r.rect), r.body.l, r.body.r) + (m ? '' : cells.slice(1).map((q) => down(q.l - 8 * u, r.body.t, r.body.b)).join('')), pen: 'print' }],
    words: rows.flatMap((e, i): Word[] => { const row = b.rows[i], q = r.rect(e.querySelector('.bx')!); return row.now < row.min ? [{ s: `${num(+(row.min - row.now).toFixed(2))}${row.unit} ${days ? '過ぎている' : '足りない'}`, l: q.l + (m ? 0 : 6 * u), r: q.r, y: q.y, size: m ? 14 : 14 * u, pen: 'red' }] : []; }),
  };
};

const RESULTS = ['良', '注意', '不良'] as const;
/** 点検表。結果は刷ってある「良・注意・不良」の、当てはまる所を丸で囲む */
const inspect: Draw<MockData['inspect']> = (r, { u, m, printed }, b) => {
  const rows = r.all('.row'), size = m ? 13 : Math.max(12, 13 * u);
  return {
    pick: (x) => (within(x, '.ct, .rs') ? null : within(x, '.cap') ? { print: printed } : within(x, '.nm') ? { print: true } : { pen: within(x, '.row.x') ? 'red' : 'blue' }),
    lines: [{ d: rules(rows.map(r.rect), r.body.l, r.body.r), pen: 'print' }],
    words: rows.flatMap((e, i) => { const q = r.rect(e.querySelector('.rs')!), y = q.y, from = m ? q.r - size * 6.9 : q.l - size * 0.4; let x = from; return RESULTS.flatMap((s, k): Word[] => { const w = s.length * size, l = x; x += w + size * 0.95; const word: Word = { s, l, r: l + w, y, size, print: true, ring: b.items[i].result === s, pen: s === '良' ? 'blue' : 'red', side: 'c' }; return k ? [{ s: '・', l: l - size * 0.98, r: l + size * 0.02, y, size, print: true, side: 'c' }, word] : [word]; }); }),
  };
};

/** 予測と実績 */
const forecast: Draw = (r, { u, m, stock, printed }) => {
  const plot = r.one('.pl')!, svg = r.all('.pl svg')[0], box = r.rect(svg), past = dots(svg.querySelector('.ac'), box), next = dots(svg.querySelector('.fo'), box), names = r.rects('.pl > small'), top = r.all('.dt.f b').map((e) => ({ e, v: +e.textContent!.replace(/[^\d.–-]/g, '').replace('–', '-') })).sort((x, y) => y.v - x.v)[0]?.e, step = past.length > 1 ? past[1][0] - past[0][0] : box.w / 4;
  const count = Math.round(box.w / step), all = [...past, ...next.slice(1)], y1 = names[0]?.b ?? plot.b;
  return {
    pick: (x) => (within(x, '.kf, .gl') ? null : within(x, '.cap small') ? { print: printed } : within(x, '.nt') ? { pen: 'red', under: 1, side: m ? 'l' : 'r' } : within(x, '.dt') ? { pen: within(x, '.dt.f') ? 'pencil' : undefined, side: 'c', ring: x.el.closest('b') === top } : { print: printed, side: 'c' }),
    lines: [
      { d: across(plot.t - 14 * u, plot.l, plot.r) + across(plot.b, plot.l, plot.r) + across(y1 + 5 * u, plot.l, plot.r) + Array.from({ length: count + 1 }, (_, i) => down(box.l + i * step, plot.t - 14 * u, y1 + 5 * u)).join(''), pen: 'print' },
      { d: pencil(`実${stock}`, past, 1), pen: 'pencil' }, { d: pencil(`予${stock}`, next, 1), pen: 'dash' },
    ],
    under: all.map(([x, y], i) => put(`点${i}`, { l: x - 3 * u, t: y - 3 * u, w: 6 * u, h: 6 * u }, 'spot')),
  };
};

/** 道のりの端を by だけ縮める。線が丸の中の番号に掛からないように */
const trim = (p: readonly Dot[], by: number): Dot[] => {
  if (p.length < 2) return [...p];
  const [a, b] = p, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return l <= by ? trim(p.slice(1), by - l) : [[a[0] + ((b[0] - a[0]) * by) / l, a[1] + ((b[1] - a[1]) * by) / l], ...p.slice(1)];
};
const short = (p: readonly Dot[], by: number) => trim(trim(p, by).reverse(), by).reverse();
/** 地図に赤ペンの道順 */
const map: Draw = (r, { u, m }) => {
  const view = r.one('.vw')!, svg = r.all('.vw svg')[0], own = (q: string) => svg.querySelector(q)?.getAttribute('d') ?? '', legs = [...svg.querySelectorAll('.lg')], rows = r.all('.row'), pins = r.all('.pin');
  // 地の絵は画面と同じ座標（0〜100）。縦横に伸ばして置く
  const ground: [string, Trace['pen']][] = [[own('.ct'), 'block'], [own('.rv'), 'river'], [own('.rd'), 'road'], [own('.rd'), 'lane'], [own('.rm') + own('.wa'), 'ground'], [own('.st') + own('.pd'), 'ground']];
  return {
    pick: (x) => (within(x, '.mk') ? null : within(x, '.pin') ? { side: 'c', pen: within(x, '.pin.done') ? undefined : 'red' } : within(x, '.no') ? { side: 'c' } : within(x, '.nt') ? { pen: within(x, '.row.x') ? 'red' : undefined } : {}),
    under: [<svg key="地" className="ground" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ left: view.l, top: view.t, width: view.w, height: view.h }}>{ground.map(([d, pen], i) => d && <path key={i} className={pen} d={d} />)}</svg>, ...pins.map((e, i) => put(`場${i}`, r.rect(e), 'pin'))],
    lines: [{ d: (m ? across(view.b, view.l, view.r) : down(view.r, view.t, view.b)) + rules(rows.slice(1).map(r.rect)), pen: 'print' }, ...legs.map((p, i): Trace => ({ d: pencil(`道${i}`, short(dots(p, view), r.rect(pins[0]).w * 0.56), 1.4), pen: 'route' }))],
    over: [...pins.map((e, i) => put(`丸${i}`, r.rect(e), 'pt', <Ring of={String(i + 1)} id={`場${i}`} pen={e.matches('.done') ? '' : 'red'} />)), ...rows.filter((e) => e.querySelector('[data-is="ok"]')).map((e, i) => tickAt(`済${i}`, r.rect(e.querySelector('.mk svg')!), 18 * u))],
  };
};
/** 一覧と状態。赤くする行は、画面の印（marks）と同じ */
const ledger: Draw = (r, { u, m, printed }) => {
  const rows = r.rects('.row'), heads = r.rects('.hd > *');
  return {
    pick: (x) => (within(x, '.hd, small') ? { print: printed, side: sideOf(x) } : within(x, '.mk') ? { pen: within(x, '.warn') ? 'red' : within(x, '.mk:has([data-is="ok"])') ? 'blue' : undefined, ring: within(x, '.warn'), side: m ? 'r' : 'l' } : { side: sideOf(x) }),
    lines: [{ d: rules(m ? rows.slice(1) : rows, r.body.l, r.body.r) + (m ? '' : heads.slice(1).map((q) => down(q.l - 1 * u, r.body.t, r.body.b)).join('')), pen: 'print' }],
  };
};

/** 伝言と、返事の下書き */
const talk: Draw = (r, { u, m, stock }) => {
  const q = r.one('.q')!, title = r.one('h4')!, list = r.rects('li'), out = r.one('.out')!, text = r.lines().filter((x) => within(x, '.tx')), step = text.length > 1 ? text[1].y - text[0].y : 30 * u, last = text[text.length - 1], paper = span([title, ...list]);
  const count = text.length + Math.max(0, Math.floor((out.b - 10 * u - last.y) / step));
  return {
    pick: (x) => (within(x, 'li i') ? null : within(x, 'h4, .out .h') ? { print: true } : within(x, '.tx') ? { pen: 'pencil' } : /^[\x20-\x7e’]+$/.test(x.s) ? { print: 'type', max: q.r - x.l - 6 } : {}),
    under: [put('伝', grow(q, m ? 0 : 4 * u), stock === 'memo' ? 'memo' : 'sheet'), put('記', grow(paper, m ? 8 : 10 * u, m ? 2 : 6 * u), 'sheet'), put('返', out, 'sheet')],
    lines: [{ d: rules(list) + Array.from({ length: count }, (_, i) => across(text[0].y + step * (i + 0.42), out.l + 18 * u, out.r - 18 * u)).join(''), pen: 'print' }],
    over: list.map((x, i) => tickAt(`記${i}`, area(x.l, x.t, 18 * u, x.h), 17 * u)),
  };
};

/** 書類 */
const sheet: Draw = (r, { u, m }) => {
  const title = r.one('h4')!, rows = r.all('.fs .row').map((e) => ({ q: r.rect(e), v: r.rect(e.querySelector('.v')!) })), items = r.all('.tb .row:not(.sum)').map(r.rect), head = r.one('.tb .hd'), sum = r.one('.tb .sum'), page = r.one('.pg')!, seal = m ? 38 : 40 * u, side = m ? 5 : 9 * u;
  const cells = r.rects('.tb .hd > *');
  return {
    pick: (x) => (within(x, 'h4') ? { print: true, side: 'c' } : within(x, '.hd, .fs .nm, .sum .nm') ? { print: true, side: sideOf(x) } : within(x, '.sum .num') ? (x.el.tagName === 'SMALL' ? null : { s: `${x.s}円`, r: r.one('.sum small')?.r, side: 'r', pen: 'blue', under: 2, scale: 0.9 }) : { pen: 'blue', side: sideOf(x) }),
    lines: [{ d: across(title.b, title.l, title.r) + rows.map(({ q, v }) => across(q.b - Math.max(2, q.h * 0.14), v.l - 8 * u, q.r)).join('') + (head && sum ? rules([head, ...items, sum, area(sum.l, sum.b, sum.w, 0)], head.l - side, head.r + side) + [head.l - side, ...cells.slice(1).map((q) => q.l - 6 * u), head.r + side].map((x, i, a) => down(x, head.t, i % (a.length - 1) ? sum.t : sum.b)).join('') : ''), pen: 'print' }],
    over: [sealAt('印', area(page.r - seal - 14 * u, page.t + 4 * u, seal, seal), seal, '確認')],
  };
};

/** 見回りの記録。刷った目盛りに針を書き、方眼に線を引く */
const sensor: Draw<MockData['sensor']> = (r, { u, m }, b) => {
  const gauges = r.all('.g'), chart = r.one('.gr')!, area2 = r.one('.tr')!, svg = r.all('.gr svg')[0], box = r.rect(svg), trend = dots(svg.querySelector('.wk'), box), limit = dots(svg.querySelector('.lm'), box);
  const grid = area(area2.l, chart.t - 8 * u, area2.w, area2.b - chart.t + 8 * u);
  return {
    pick: (x) => {
      const g = x.el.closest('.g'), i = g ? gauges.indexOf(g) : -1, bad = g?.matches('.x');
      if (!g) return within(x, '.al') ? { pen: within(x, '.calm') ? 'blue' : 'red' } : { pen: 'red' };
      if (within(x, '.nm, .q small')) return { print: true, side: within(x, '.nm') ? 'c' : 'l' };
      return within(x, '.rg') ? { s: `範囲 ${num(b.gauges[i].low)}〜${num(b.gauges[i].high)}`, print: true, side: 'c', l: r.rect(g).l, r: r.rect(g).r } : { pen: bad ? 'red' : 'blue', ring: bad, scale: 0.86, side: 'r', y: x.y - 4 * u, r: x.r - (bad ? 12 : 3) * u };
    },
    under: [put('方', grid, 'grid'), ...gauges.map((e, i) => <svg key={`盤${i}`} className={e.matches('.x') ? 'dial x' : 'dial'} viewBox="0 0 120 68" style={{ ...dialBox(r.rect(e.querySelector('svg:not(.sg)')!)) }}><path className="band" d={e.querySelector('.bd')!.getAttribute('d')!} /><path className="face" d={`${e.querySelector('.ot')!.getAttribute('d')!}M10 60H110${e.querySelector('.tk')!.getAttribute('d')!}`} /><path className="hand" d={`M60 60Q${60 + ((i * 7) % 3) - 1} 40 60 18`} style={{ transform: (e.querySelector('.nd') as SVGElement).style.transform }} /><circle cx="60" cy="60" r="2.4" /></svg>), ...trend.map(([x, y], i) => put(`点${i}`, { l: x - 3 * u, t: y - 3 * u, w: 6 * u, h: 6 * u }, i === trend.length - 1 && r.all('.end.x').length ? 'spot red' : 'spot'))],
    lines: [{ d: across(grid.t, r.body.l, r.body.r) + (m ? gauges.map(r.rect).map((q) => across(q.b, q.l, q.r)).join('') : gauges.slice(1).map((e) => { const q = r.rect(e); return down(q.l, q.t, q.b); }).join('')), pen: 'print' }, { d: pencil('線', trend, 1), pen: 'pencil' }, { d: pencil('限', limit, 1.2), pen: 'limit' }],
  };
};
const dialBox = (q: Rect) => ({ left: q.l, top: q.t, width: q.w, height: q.h });

/** 記録の積み重ね */
const timeline: Draw = (r) => ({
  pick: (x) => (within(x, '.i2') ? null : { side: 'l' }),
  lines: [{ d: rules(r.rects('.row'), r.body.l, r.body.r), pen: 'print' }],
});

/** 1 件ごとのもうけ。費用は数で書き、残りは電卓の紙テープを貼る */
const margin: Draw<MockData['margin']> = (r, { u, m, printed }, b) => {
  const rows = r.all('.row'), bars = rows.map((e) => r.rect(e.querySelector('.bx')!)), k = b.parts.length, col = (q: Rect, i: number) => q.l + (q.w / k) * (i + 1) - 14 * u, head = r.one('.hd')!, tape = r.rects('.lf'), tl = r.body.r - 128 * u, size = m ? 14 : 14 * u;
  const costs = rows.flatMap((_, i) => b.rows[i].costs.map((v, j): Word => ({ s: num(v), l: col(bars[i], j) - 60 * u, r: col(bars[i], j), y: bars[i].y, size, side: 'r' })));
  return {
    pick: (x) => (within(x, '.hd') ? (within(x, '.lg') || (m && within(x, '.num')) ? null : { print: printed, side: sideOf(x) }) : within(x, '.lf') ? (x.el.tagName === 'SMALL' ? null : { print: 'type', pen: within(x, '.row.x') ? 'red' : undefined, side: 'r', scale: 0.86 }) : within(x, '.mo') ? { print: printed } : { side: sideOf(x) }),
    under: m ? [] : [put('帯', { l: tl, t: r.body.t + 1 * u, w: 118 * u, h: tape[tape.length - 1].b - r.body.t + 10 * u }, 'tape')],
    lines: [{ d: rules(rows.map(r.rect), r.body.l, m ? r.body.r : tl), pen: 'print' }],
    words: [...costs, ...(m ? [] : b.parts.map((s, j): Word => ({ s, l: col(bars[0], j) - 90 * u, r: col(bars[0], j), y: head.y, size: Math.max(12, 13 * u), side: 'r', print: printed })))],
  };
};

export const DRAWS: { [K in MockKind]: Draw<MockData[K]> } = { board, match, capture, stock, inspect, forecast, map, ledger, talk, sheet, sensor, timeline, margin } as unknown as { [K in MockKind]: Draw<MockData[K]> };
