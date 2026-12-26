/* 建設・工事業の専用の 6 画面を、紙に書くとどうなるか */
import type { BuiltId } from '../built';
import { across, askAt, boxAt, dots, down, grow, put, rules, sideOf, tickAt, within, type Draw, type Script, type Trace } from './art';
import { Box, Ring, Tick, hatch, seeded, smooth, wobble, type Area, type Dot } from './hand';
import { area, span, type Line, type Rect } from './read';

const cap = (x: Line): Script | null => (within(x, '.ccap') ? (within(x, 'h3') ? { scale: 1.05 } : {}) : null);
const edge = ({ l, t, w, h }: Area) => `M${l} ${t}H${l + w}V${t + h}H${l}z`;

/** 入札: 1 件ずつ丸で打った点と、この額の赤い線 */
const bids: Draw = (r, { u, m }) => {
  const plot = r.one('.bids__plot')!, band = r.one('.bids__band')!, floor = r.one('.bids__floor')!, line = r.one('.bids__line')!, limit = r.one('.bids__limit')!, flag = r.one('.bids__flag')!, axis = r.one('.bids__axis')!, scale = r.all('.bids__axis > svg')[0], box = r.rect(scale), trs = r.all('tbody tr'), rows = trs.map(r.rect), head = r.one('thead tr')!;
  const loop = (e: Element, i: number): Trace => { const q = r.rect(e), n = seeded(`点${i}`), k = q.w * 0.42, from = n() * 6, p: Dot[] = Array.from({ length: 8 }, (_, j) => { const a = from + (j / 7) * 6.6, w = k * (1 + (n() - 0.5) * 0.14); return [q.x + Math.cos(a) * w, q.y + Math.sin(a) * w]; }); return { d: smooth(p), pen: e.hasAttribute('data-on') ? 'blue' : 'pencil' }; };
  const loops = r.all('.bids__dot').map(loop), join = (pen: Trace['pen']): Trace => ({ d: loops.filter((x) => x.pen === pen).map((x) => x.d).join(''), pen }), ticks = [...scale.querySelectorAll('path')].flatMap((p) => { const list = dots(p, area(0, 0, 100, 100)); return list.filter((_, i) => i % 2 === 0).map(([x], i) => { const [, to] = list[i * 2 + 1]; return down(box.l + (x / (scale as SVGSVGElement).viewBox.baseVal.width) * box.w, box.t, box.t + Math.min(box.h, to)); }); });
  const side = r.rects('.bids__side')[0], items = r.rects('.bids__side li');
  return {
    pick: (x) => cap(x) ?? (within(x, '.bids__key') ? {} : within(x, '.bids__flag') ? { pen: 'red', side: 'c' } : within(x, '.bids__limit') ? { pen: 'red' } : within(x, '.bids__axis') ? { side: 'c' } : within(x, '.bids__amount') ? (x.el.tagName === 'SMALL' ? {} : { pen: 'red', scale: 0.86 }) : within(x, '.bids__verdict') ? { pen: 'red' } : within(x, 'li b') ? { side: 'r', pen: within(x, '.warn') ? 'red' : undefined } : within(x, 'th') ? { side: sideOf(x) } : within(x, 'td:last-child') ? { pen: x.s === '一番安い' ? 'red' : 'pencil', ring: x.s === '一番安い' } : { side: sideOf(x) }),
    under: [put('幅', { ...band, t: band.t + 2 * u, h: band.h - 2 * u }, 'glow'), boxAt('旗', grow(flag, 0, 1 * u), 'frame', 'red')],
    lines: [
      { d: hatch('下限', { ...floor, t: limit.b + 4 * u, h: floor.b - limit.b - 4 * u }, 9 * u), pen: 'redhatch' }, { d: wobble('下限', [[floor.r, floor.t], [floor.r, floor.b]], 1.2) + wobble('額', [[line.x, flag.b + 2 * u], [line.x, line.b]], 1), pen: 'red' }, join('pencil'), join('blue'),
      { d: wobble('軸', [[axis.l - 10 * u, axis.t], [axis.r + 10 * u, axis.t]], 1) + ticks.join(''), pen: 'ink' },
      { d: rules([head, ...rows], 0, head.r) + across(rows[rows.length - 1].b, 0, head.r) + rules(items) + across(items[items.length - 1].b, items[0].l, items[0].r) + (m ? '' : down(side.l, plot.t, r.body.b)), pen: 'print' },
    ],
  };
};

/** 工程表: 白板に、箱と斜線で書く */
const schedule: Draw = (r, { u, m }) => {
  const list = r.all('.gantt__bar').map((e) => ({ e, q: r.rect(e), f: r.rect(e.querySelector('i')!) }));
  if (m) {
    const days = r.rects('.gantt2__days > p'), rows = r.rects('.gantt2 > ul > li'), today = days[r.all('.gantt2__days > p').findIndex((e) => e.matches('[data-kind="today"]'))];
    return {
      pick: (x) => cap(x) ?? (within(x, '.gantt2__days') ? { side: 'c', scale: 0.9 } : { side: 'l' }),
      under: bars(list),
      lines: [{ d: rules(rows, r.body.l, r.body.r) + r.rects('.gantt2__track').flatMap((q) => days.slice(1).map((k) => down(k.l, q.t - 3, q.b + 3))).join(''), pen: 'print' }, ...fills(list.map((x) => x.f), 1)],
      over: [...(today ? [put('今日', grow(today, 1, 0), 'pt', <Ring of="今日" />)] : []), ...dones(list, 1)],
    };
  }
  const chart = r.one('.gantt__chart')!, body = r.one('.gantt__body')!, rows = r.rects('.gantt__lane'), days = r.rects('.gantt__day'), today = r.one('.gantt__day[data-kind="today"] p')!;
  return {
    pick: (x) => cap(x) ?? (within(x, '.gantt__bar') ? { max: r.rect(x.el.closest('.gantt__bar')!).w - 8 * u, y: x.y + 2 * u } : within(x, '.gantt__day') ? { side: 'c', scale: 0.92, pen: x.s === '日' ? 'red' : x.s === '土' ? 'blue' : undefined } : { side: within(x, 'li > :nth-child(3)') ? 'r' : 'l' }),
    under: bars(list),
    base: [{ d: rules(rows, r.body.l, r.body.r) + across(r.body.t + 0.5, r.body.l, r.body.r) + days.map((q) => down(q.l, chart.t, chart.b)).join(''), pen: 'print' }],
    lines: [...fills(list.filter((x) => !x.e.hasAttribute('data-done')).map((x) => x.f), u), { d: wobble('今日', [[today.x, body.t], [today.x, body.b - 4 * u]], 1.6), pen: 'red' }],
    over: [put('今日', grow(today, 2 * u, 1 * u), 'pt', <Ring of="今日" />), ...dones(list, u)],
  };
};
const bars = (list: { e: Element; q: Rect; f: Rect }[]) => list.map(({ e, q, f }, i) => { const done = e.hasAttribute('data-done'), on = !done && f.w > 2; return put(`棒${i}`, q, 'bar', <Box id={`工${i}`} pen={on ? 'blue' : 'thin'} twice={on} />); });
const dones = (list: { e: Element; q: Rect }[], u: number) => list.filter((x) => x.e.hasAttribute('data-done')).map(({ q }, i) => put(`完${i}`, { l: q.r - 5 * u, t: q.b - 10 * u, w: 15 * u, h: 15 * u }, 'pt', <Tick id={`完${i}`} />));
const fills = (list: Rect[], u: number): Trace[] => [{ d: list.filter((f) => f.w > 2).map((f, i) => hatch(`進${i}`, { l: f.l, t: f.t + 3 * u, w: f.w, h: f.h - 6 * u }, 7 * u, 1.4)).join(''), pen: 'hatch' }];

/** 日報: 写真を紙テープで貼る */
const daily: Draw = (r, { u }) => {
  const report = r.one('.daily__report')!, rows = [r.one('.daily__report h4')!, ...r.rects('.daily__report dl > div'), ...r.rects('.daily__report li')];
  return {
    pick: (x) => cap(x) ?? (within(x, 'dt') || (within(x, 'h4') && x.el.tagName === 'H4') ? { print: true } : within(x, 'h4 span') ? { pen: 'blue', side: 'r' } : within(x, '.daily__report') ? { pen: 'blue' } : {}),
    under: r.all('.daily__frame').map((e, i) => { const n = seeded(`写${i}`), img = e.querySelector('img')!; return put(`写${i}`, r.rect(e), 'photo', <><img src={img.currentSrc || img.src} alt="" data-board={img.hasAttribute('data-board') || undefined} /><i style={{ left: `${(38 + n() * 20).toFixed(0)}%` }} /></>, { transform: `rotate(${((n() - 0.5) * 2.2).toFixed(2)}deg)` }); }),
    lines: [{ d: rows.map((q) => across(q.b, report.l + 20 * u, report.r - 20 * u)).join('') + (report.l > r.body.l + 20 ? down(report.l, r.body.t, r.body.b) : across(report.t, report.l, report.r)), pen: 'print' }],
    over: r.rects('.daily__thumb').map((q, i) => tickAt(`選${i}`, q, 18 * u)),
  };
};

/** 工事原価: 使った分を斜線の棒で */
const cost: Draw = (r, { u, m }) => {
  const trs = r.rects('.cost__table tr'), items = r.rects('.cost__detail li'), invoice = r.one('.cost__invoice')!, inner = r.one('.cost__invoice > div')!, one = r.one('.cost__invoice h4')!, slip = grow(span([one, inner]), 12 * u, 6 * u);
  const lines = r.all('.cost__bar').flatMap((e, i): Trace[] => { const q = r.rect(e), [used, rest, over, budget] = [...e.children].map(r.rect), end = Math.max(used.r, rest.r, over.w > 0.5 ? over.r : 0), of = (x: Rect) => ({ l: x.l, t: q.t, w: x.w, h: q.h }); return [{ d: hatch(`使${i}`, of(used), 5 * u) + edge({ l: q.l, t: q.t, w: end - q.l, h: q.h }) + (rest.w > 1 ? down(used.r, q.t, q.b) : ''), pen: 'pencil' }, { d: over.w > 0.5 ? hatch(`超${i}`, of(over), 3 * u, 0.6) : '', pen: 'redhatch' }, { d: wobble(`予${i}`, [[budget.x, budget.t], [budget.x, budget.b]], 0.8), pen: 'red' }]; });
  return {
    pick: (x) => cap(x) ?? (within(x, '.cost__key') ? null : within(x, '.cost__invoice') ? { print: true, side: sideOf(x), pen: within(x, '.warn') ? 'red' : undefined } : { side: sideOf(x), pen: within(x, '.warn') ? 'red' : undefined, ring: x.el.closest('.big.warn') !== null && !x.s.includes('%') }),
    under: [put('請求', slip, 'clipped', <i />)],
    lines: [...lines, { d: trs.map((q) => across(q.b, 0, q.r)).join('') + items.slice(1).map((q) => across(q.t, q.l, q.r)).join('') + (m ? across(invoice.b, 0, invoice.r) : down(invoice.r, invoice.t, r.body.b)), pen: 'print' }],
  };
};

/** 支払: 発注書と請求書を机に並べて見比べる */
const payables: Draw = (r, { u, m }) => {
  const list = r.one('.pay__list')!, pages = r.rects('.pay__page'), rows = r.rects('.pay__list :is(li, button, h4)'), spine = r.all('.pay__spine li'), head = r.one('.ccap')!, all = r.rects('table tr'), top = Math.min(list.t + 6 * u, rows[0].t - 5 * u);
  return {
    pick: (x) => { const page = x.el.closest('.pay__page'), second = page?.previousElementSibling != null; return cap(x) ?? (within(x, 'th, h4, tfoot td:first-child') || (second && within(x, 'td:first-child')) ? { print: true, side: sideOf(x) } : within(x, '.off') ? (x.el.tagName === 'SMALL' ? { side: 'r', pen: second || m ? 'red' : 'blue' } : { side: 'r', pen: second || m ? 'red' : 'blue', ring: second || m }) : page ? { pen: 'blue', side: sideOf(x) } : { side: sideOf(x), pen: within(x, '.warn') ? 'red' : undefined }); },
    under: m ? [put('机', { l: 5, t: head.b + 4, w: r.w - 10, h: r.body.b - head.b - 10 }, 'sheet')] : [put('並', { l: 12 * u, t: top, w: list.w - 18 * u, h: Math.max(rows[rows.length - 1].b, list.b - 8 * u) - top }, 'sheet'), ...pages.map((q, i) => put(`紙${i}`, q, i ? 'sheet second' : 'sheet'))],
    lines: [{ d: rows.slice(1).map((q) => across(q.t, q.l + 14 * u, q.r - 14 * u)).join('') + all.map((q) => across(q.b, q.l, q.r)).join(''), pen: 'print' }],
    over: [...spine.map((e, i) => { const q = r.rect(e); return e.hasAttribute('data-off') ? askAt(`違${i}`, q, u) : tickAt(`同${i}`, q, 17 * u); }), ...r.rects('.pay__list li svg[data-is="ok"]').map((q, i) => tickAt(`済${i}`, q, 17 * u))],
  };
};

/** 請求・入金: 通帳と控えを、鉛筆の線でつなぐ */
const billing: Draw = (r, { u, m }) => {
  const out = r.one('.bill__out')!, trs = r.rects('.bill__out tr'), head = r.one('.ccap')!;
  if (m) return { pick: (x) => cap(x) ?? (within(x, 'th') ? { print: true, side: sideOf(x) } : { side: sideOf(x), pen: within(x, '.warn') ? 'red' : undefined, ring: within(x, '.mk.warn') }), under: [put('机', { l: 5, t: head.b + 4, w: r.w - 10, h: r.body.b - head.b - 10 }, 'sheet')], lines: [{ d: trs.map((q) => across(q.b, q.l, q.r)).join(''), pen: 'print' }] };
  const book = r.rects('.bill__in tr'), title = r.one('.bill__in h4')!, slot = r.one('.bill__slot')!, links = r.one('.bill__links')!, svg = r.all('.bill__links svg')[0], box = r.rect(svg), last = book[book.length - 1], count = (svg as SVGSVGElement).viewBox.baseVal.height;
  const pass = { l: 12 * u, t: title.t - 2 * u, w: last.r - 12 * u, h: last.b - title.t + 10 * u }, ends = [...svg.querySelectorAll('g path:first-child')].map((p) => { const v = (p.getAttribute('d')!.match(/-?[\d.]+/g) ?? []).map(Number); return [box.t + (v[1] / count) * box.h, box.t + (v[v.length - 1] / count) * box.h]; });
  const strip = area(links.l - 30 * u, Math.min(...ends.flat()) - 26 * u, links.w + 60 * u, Math.max(...ends.flat()) - Math.min(...ends.flat()) + 52 * u);
  return {
    pick: (x) => cap(x) ?? (within(x, '.bill__in table') ? { print: 'type', side: sideOf(x) } : within(x, 'th, h4') ? { print: true, side: x.el.tagName === 'SPAN' ? 'r' : sideOf(x) } : within(x, '.bill__in') ? {} : { side: sideOf(x), pen: within(x, '.warn') ? 'red' : undefined, ring: within(x, '.mk.warn') }),
    under: [put('届', { l: slot.x - 134 * u, t: slot.y - 30 * u, w: 268 * u, h: 60 * u }, 'sheet yellow'), put('敷', strip, 'sheet', undefined, { transform: 'rotate(-.5deg)' }), put('通帳', pass, 'passbook'), put('控', { l: out.l + 2 * u, t: out.t + 4 * u, w: out.w - 14 * u, h: r.body.b - out.t - 12 * u }, 'sheet')],
    lines: [{ d: rules(book.slice(1)) + trs.slice(0, -1).map((q) => across(q.b, q.l + 2 * u, q.r - 14 * u)).join(''), pen: 'print' }, { d: ends.map(([a, b], i) => wobble(`結${i}`, [[links.l - 6 * u, a], [links.l + links.w * 0.3, a * 0.8 + b * 0.2], [links.l + links.w * 0.7, a * 0.2 + b * 0.8], [links.r + 6 * u, b]], 3)).join(''), pen: 'pencil' }],
    over: r.rects('.bill__out .mk svg[data-is="ok"]').map((q, i) => tickAt(`済${i}`, q, 16 * u)),
  };
};

export const BUILT_DRAWS: Record<BuiltId, Draw> = { bids, schedule, daily, cost, payables, billing };
