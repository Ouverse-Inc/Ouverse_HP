/* 画面の例の中身を、A4 の紙に載せる 1 つの表か図にする。押す前の中身と同じ数から作る。
   紺の線だけで描き、白黒の印刷でも読める。塗りは SVG なので、印刷の設定で「背景」を切っても出る。大きさは em（置く所の font-size で伸び縮みする） */
import { Fragment, type ReactNode } from 'react';
import { em, flow, num } from '../result/text';
import type { Mark, MockData, MockKind } from '../result/types';
import './figure.css';

/** 13 種のひな形のほかに、専用の画面（crafted.ts）だけが使う欄: numbers = 右にそろえる列 / unit = 単位 / sales = 「売上」の代わりの言葉 */
export type Drawn = { [K in MockKind]: { kind: K; mock: MockData[K] } }[MockKind] & { numbers?: readonly number[]; unit?: string; sales?: string };
interface Size { /** 割り当て表と予測の図の、横の単位。小さく置くときは減らして、字を大きく保つ */ w?: number; /** 表に出す行の上限。越えた分は「ほか n 行」と書く */ rows?: number }

const NAVY = '#133455', BLUE = '#2453d6', PALE = '#c3cfe0', RED = '#b42e17';
type Cell = ReactNode | [content: ReactNode, name: string];
interface Line { cells: Cell[]; warn?: boolean; sum?: boolean }
/** 折り返しで分けた文も配列なので、2 つ目が文字列の組だけを、中身とクラス名に分ける */
const split = (c: Cell): [ReactNode, string | undefined] => (Array.isArray(c) && c.length === 2 && typeof c[1] === 'string' ? [c[0], c[1]] : [c as ReactNode, undefined]);

function Table({ head, lines, most = Infinity }: { head?: Cell[]; lines: Line[]; most?: number }) {
  // 行を減らすときも、注意の行と合計は残す
  const body = lines.filter((l) => !l.sum), over = body.length > most + 1, keep = new Set(over ? [...body.filter((l) => l.warn), ...body.filter((l) => !l.warn)].slice(0, most) : body);
  return (
    <>
      <table>
        {head && <thead><tr>{head.map((c, i) => { const [v, name] = split(c); return <th key={i} className={name}>{v}</th>; })}</tr></thead>}
        <tbody>{lines.filter((l) => l.sum || keep.has(l)).map((l, i) => <tr key={i} data-warn={l.warn || undefined} data-sum={l.sum || undefined}>{l.cells.map((c, j) => { const [v, name] = split(c); return <td key={j} className={name}>{v}</td>; })}</tr>)}</tbody>
      </table>
      {over && <p className="dxfig__rest">ほか{body.length - keep.size}行</p>}
    </>
  );
}
const Warn = () => <svg className="dxfig__warn" viewBox="0 0 14 14" aria-label="注意"><path d="M7 1.2 13.4 12.6H.6z" fill={RED} /><path d="M7 5v3.7M7 10v1.1" stroke="#fff" strokeWidth="1.5" fill="none" /></svg>;
const Box = ({ x, y, w, h, fill, ...line }: { x: number; y: number; w: number; h: number; fill: string; stroke?: string; strokeWidth?: number; strokeDasharray?: string }) => <rect x={x} y={y} width={Math.max(0, w)} height={h} fill={fill} {...line} />;
/** 表の中の小さな棒。横は 0〜100 */
const Bar = ({ children }: { children: ReactNode }) => <svg className="dxfig__bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">{children}</svg>;
const Legend = ({ items, unit }: { items: [string, ReactNode][]; unit?: string }) => <h4><span>{unit && `単位 ${unit}`}</span><span className="dxfig__legend">{items.map(([name, mark]) => <Fragment key={name}><svg viewBox="0 0 10 10" aria-hidden="true">{mark}</svg>{name}</Fragment>)}</span></h4>;

const segmenter = 'Segmenter' in Intl ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
/** 棒に収まらない名前を 2 行に割る。語の途中では割らない */
function halve(text: string) {
  const words = segmenter ? [...segmenter.segment(text)].map((w) => w.segment) : [text];
  let best: { a: string; b: string; w: number } | null = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join('').trim(), b = words.slice(i).join('').trim();
    if (!a || !b || /^[ぁ-んー、。）」]/.test(b) || /^[おご]$/.test(words[i - 1])) continue;
    const w = Math.max(em(a), em(b));
    if (!best || w < best.w) best = { a, b, w };
  }
  return best;
}
/** 幅 room に入りきらない字だけを縮める */
const squeeze = (width: number, room: number) => (width > room ? { textLength: room.toFixed(1), lengthAdjust: 'spacingAndGlyphs' as const } : {});

type Draw<K extends MockKind> = (m: MockData[K], o: Size & Pick<Drawn, 'numbers' | 'unit' | 'sales'>) => ReactNode;
const DRAW: { [K in MockKind]: Draw<K> } = {
  match: (m, { rows }) => <Table most={rows} head={['', m.left, m.right, '']} lines={m.rows.map((r) => { const off = String(r.left) !== String(r.right); return { warn: off, cells: [flow(r.item), flow(String(r.left)), flow(String(r.right)), [off ? <><Warn />違う</> : '同じ', 'st']] }; })} />,
  capture: (m, { rows }) => (
    <>
      {m.sourceText && <p className="dxfig__source"><b>{m.source}</b>{flow(m.sourceText)}</p>}
      <Table most={rows} lines={m.fields.map((f) => ({ warn: f.label === m.review, cells: [[f.label, 'l'], flow(f.value), ...(m.review ? [[f.label === m.review ? <><Warn />人が確かめる</> : '', 'st'] as Cell] : [])] }))} />
    </>
  ),
  stock: (m, { rows }) => {
    const top = Math.max(...m.rows.map((r) => r.now / r.min), 2);
    return <Table most={rows} head={['品名', ['今', 'n'], ['下限', 'n'], '残りの目安', 'いつ']} lines={m.rows.map((r) => {
      const low = r.now < r.min;
      return { warn: low, cells: [flow(r.name), [`${num(r.now)}${r.unit}`, 'n'], [`${num(r.min)}${r.unit}`, 'n'], [<Bar key="b"><Box x={0} y={2} w={100} h={6} fill="#e3e9f1" /><Box x={0} y={2} w={(r.now / r.min / top) * 100} h={6} fill={low ? RED : NAVY} /><Box x={100 / top - 0.6} y={0} w={1.2} h={10} fill="#000" /></Bar>, 'g'], flow(r.out)] };
    })} />;
  },
  inspect: (m, { rows }) => <><h4>{flow(m.target)}</h4><Table most={rows} head={['確かめる所', '値', '結果']} lines={m.items.map((r) => ({ warn: r.result !== '良', cells: [flow(r.name), flow(r.value), [<>{r.result !== '良' && <Warn />}{r.result}</>, 'st']] }))} /></>,
  ledger: (m, { rows, numbers, unit }) => (
    <>
      {unit && <h4><span>単位 {unit}</span></h4>}
      <Table most={rows} head={m.cols.map((c, i): Cell => (numbers?.includes(i) ? [c, 'n'] : c))} lines={m.rows.map((r, k) => {
        const warn = m.marks[k] === 'ng' || m.marks[k] === 'bad';
        return { warn, cells: r.map((v, i): Cell => (numbers?.includes(i) ? [v, 'n'] : i === m.stateCol ? [<>{warn && <Warn />}{flow(v)}</>, 'st2'] : flow(v))) };
      })} />
    </>
  ),
  sheet: (m, { rows }) => {
    const pairs = (list: typeof m.fields) => <Table lines={list.map((f) => ({ cells: [[f.label, 'l'], flow(f.value)] }))} />, half = Math.ceil(m.fields.length / 2);
    return (
      <>
        <h4>{m.doc}</h4>
        {m.lines ? <div className="dxfig__pair">{pairs(m.fields.slice(0, half))}{pairs(m.fields.slice(half))}</div> : <Table most={rows} lines={m.fields.map((f) => ({ cells: [[f.label, 'l'], flow(f.value)] }))} />}
        {m.lines && <Table most={rows} head={['品名', ['数', 'n'], ['単価', 'n'], ['金額', 'n']]} lines={[...m.lines.map((l) => ({ cells: [flow(l.name), [num(l.qty), 'n'], [num(l.price), 'n'], [num(l.amount), 'n']] as Cell[] })), ...(m.total === undefined ? [] : [{ sum: true, cells: ['合計', '', '', [`${num(m.total)}円`, 'n']] as Cell[] }])]} />}
      </>
    );
  },
  timeline: (m, { rows }) => <><h4>{flow(m.subject)}</h4><Table most={rows} lines={m.events.map((e) => ({ cells: [[e.date, 'd'], <b key="t">{flow(e.title)}</b>, flow(e.detail)] }))} /></>,
  talk: (m) => <><p className="dxfig__source"><b>{m.from}から</b>{flow(m.message)}</p><p className="dxfig__reply"><b>返事の下書き</b>{flow(m.draft)}</p><p className="dxfig__refs">下書きのもと: {m.refs.map((r, i) => <Fragment key={r}>{i > 0 && <>・<wbr /></>}{r}</Fragment>)}</p></>,
  margin: (m, { rows, sales = '売上' }) => {
    const costOf = (r: (typeof m.rows)[number]) => r.costs.reduce((a, b) => a + b, 0), top = Math.max(...m.rows.map((r) => Math.max(r.sales, costOf(r)))), tones = [NAVY, '#6f86a6', PALE];
    return (
      <>
        <Legend unit={m.unit} items={m.parts.map((p, i) => [p, <Box key={p} x={0} y={0} w={10} h={10} fill={tones[i]} />])} />
        <Table most={rows} head={['', [sales, 'n'], '費用の内訳', ['残り', 'n']]} lines={m.rows.map((r) => {
          const left = r.sales - costOf(r), at = (i: number) => (r.costs.slice(0, i).reduce((a, b) => a + b, 0) / top) * 100;
          return { warn: left < 0, cells: [flow(r.name), [num(r.sales), 'n'], [<Bar key="b">{r.costs.map((c, i) => <Box key={i} x={at(i)} y={1} w={(c / top) * 100} h={8} fill={tones[i]} />)}<Box x={(r.sales / top) * 100 - 0.4} y={-1} w={0.9} h={12} fill="#000" /></Bar>, 'g'], [<>{left < 0 && <Warn />}{num(left)}</>, 'n']] };
        })} />
      </>
    );
  },
  sensor: (m, { rows }) => {
    const low = Math.min(...m.trend), high = Math.max(...m.trend), y = (v: number) => 48 - ((v - low) / (high - low || 1)) * 42;
    return (
      <>
        <Table most={rows} head={['場所', ['今', 'n'], ['決めた幅', 'n'], '']} lines={m.gauges.map((g) => {
          const off = g.value < g.low || g.value > g.high, a = Math.min(g.low, g.value), b = Math.max(g.high, g.value), pad = (b - a) * 0.08, x = (v: number) => ((v - a + pad) / (b - a + pad * 2)) * 100;
          return { warn: off, cells: [flow(g.name), [`${num(g.value)}${g.unit}`, 'n'], [`${num(g.low)}〜${num(g.high)}`, 'n'], [<Bar key="b"><Box x={0} y={4} w={100} h={2} fill={PALE} /><Box x={x(g.low)} y={2.5} w={x(g.high) - x(g.low)} h={5} fill="#8ea3c2" /><Box x={x(g.value) - 1} y={0} w={2} h={10} fill={off ? RED : '#000'} /></Bar>, 'g']] };
        })} />
        {rows === undefined && <svg className="dxfig__line" viewBox="0 0 300 54" aria-hidden="true"><path d="M0 53.5H300" stroke={PALE} /><polyline points={m.trend.map((v, i) => `${((i / (m.trend.length - 1)) * 292 + 4).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} fill="none" stroke={NAVY} strokeWidth="1.6" /><circle cx="296" cy={y(m.trend.at(-1)!).toFixed(1)} r="3" fill={RED} /></svg>}
        <p className="dxfig__say"><Warn />{flow(m.alert)}</p>
      </>
    );
  },
  forecast: (m, { w }) => {
    const tall = w ? 74 : 120, top = Math.max(...[...m.actual, ...m.forecast].filter((v) => v !== null)) * 1.12, step = 340 / m.labels.length, h = (v: number) => (v / top) * tall;
    return (
      <>
        <Legend unit={m.unit} items={[['実績', <Box key="a" x={0} y={0} w={10} h={10} fill={NAVY} />], ['予測', <Box key="f" x={0.5} y={0.5} w={9} h={9} fill="#fff" stroke={BLUE} strokeDasharray="2 1.4" />]]} />
        <svg className="dxfig__plot" viewBox={`0 0 340 ${tall + 27}`} aria-hidden="true">
          <path d={`M0 ${tall + 10.5}H340`} stroke={NAVY} />
          {m.labels.map((label, i) => {
            const real = m.actual[i], v = real ?? m.forecast[i] ?? 0, x = i * step + step * 0.16, wide = step * 0.68;
            return <g key={i}>{real !== null ? <Box x={x} y={tall + 10 - h(v)} w={wide} h={h(v)} fill={NAVY} /> : <Box x={x + 0.5} y={tall + 10 - h(v)} w={wide - 1} h={h(v)} fill="#fff" stroke={BLUE} strokeWidth={1.2} strokeDasharray="3 2" />}<text x={x + wide / 2} y={tall + 6 - h(v)}>{num(v)}</text><text x={x + wide / 2} y={tall + 23}>{label}</text></g>;
          })}
        </svg>
        <p className="dxfig__say">{flow(m.note)}</p>
      </>
    );
  },
  map: (m, { rows }) => {
    const x = (p: { x: number }) => 12 + p.x * 1.36, y = (p: { y: number }) => 12 + p.y * 0.88;
    return (
      <div className="dxfig__map">
        <svg viewBox="0 0 160 112" aria-hidden="true">
          <Box x={0.5} y={0.5} w={159} h={111} fill="none" stroke={PALE} />
          {m.route && <polyline points={m.points.map((p) => `${x(p)},${y(p)}`).join(' ')} fill="none" stroke={BLUE} strokeWidth="2" />}
          {m.points.map((p, i) => <g key={i}><circle cx={x(p)} cy={y(p)} r="8.5" fill={p.state === 'done' ? NAVY : '#fff'} stroke={p.state === 'warn' ? RED : NAVY} strokeWidth="1.5" /><text x={x(p)} y={y(p) + 3.7} fill={p.state === 'done' ? '#fff' : NAVY}>{i + 1}</text></g>)}
        </svg>
        <div><Table most={rows} lines={m.points.map((p, i) => ({ warn: p.state === 'warn', cells: [[i + 1, 'l'], <b key="n">{flow(p.name)}</b>, <Fragment key="t">{p.state === 'warn' && <Warn />}{flow(p.note)}</Fragment>] }))} /></div>
      </div>
    );
  },
  board: (m, { w }) => <Board {...m} w={w} />,
};

const STATES: Record<Mark, { word: string; fill: string; ink: string }> = { done: { word: '済み', fill: NAVY, ink: '#fff' }, now: { word: '進行中', fill: '#a9bcea', ink: NAVY }, plan: { word: '予定', fill: '#fff', ink: NAVY }, warn: { word: '注意', fill: '#fff', ink: RED } };
/** 棒の字と、行の名前の大きさ（図の単位） */
const LABEL = 8.6, NAME = 9;
/** 割り当て表。棒より長い名前は 2 行にする */
function Board({ cols, rows, w }: MockData['board'] & { w?: number }) {
  const n = cols.length, many = n > 12, S = w ?? 420, left = Math.min(96, Math.max(...rows.map((r) => em(r.name))) * NAME + 8), W = (S - left) / n, long = (t: string, room: number) => em(t) * LABEL * 0.82 > room;
  const two = !many && rows.some((r) => r.bars.some((b) => b.label && long(b.label, b.span * W - 5.4) && halve(b.label))), h = many ? 13 : w && !two ? 19 : 24, top = 15, foot = top + rows.length * h;
  const used = (Object.keys(STATES) as Mark[]).filter((k) => rows.some((r) => r.bars.some((b) => b.state === k))), edge = (k: Mark) => (k === 'warn' ? RED : NAVY);
  return (
    <>
      <h4><span /><span className="dxfig__legend">{used.map((k) => <Fragment key={k}><svg viewBox="0 0 16 10" data-wide="" aria-hidden="true"><Box x={0.6} y={0.6} w={14.8} h={8.8} fill={STATES[k].fill} stroke={edge(k)} strokeWidth={1.2} /></svg>{STATES[k].word}</Fragment>)}</span></h4>
      <svg className="dxfig__board" viewBox={`0 0 ${S} ${foot + 1}`} aria-hidden="true">
        {cols.map((c, i) => <g key={i}>{(!many || i % 5 === 4 || !i) && <text x={left + (i + 0.5) * W} y={10}>{c}</text>}<Box x={left + i * W} y={top} w={0.6} h={rows.length * h} fill={PALE} /></g>)}
        <Box x={left + n * W - 0.6} y={top} w={0.6} h={rows.length * h} fill={PALE} />
        {rows.map((r, k) => {
          const y = top + k * h, mid = y + h / 2;
          return (
            <g key={k}>
              <Box x={0} y={y - 0.3} w={S} h={0.6} fill={k ? PALE : NAVY} />
              <text x={0} y={mid + 3.4} data-name="" {...squeeze(em(r.name) * NAME, left - 4)}>{r.name}</text>
              {r.bars.map((b, i) => {
                const x = left + b.from * W + 1.2, wide = b.span * W - 2.4, pair = b.label && !many && long(b.label, wide - 3) ? halve(b.label) : null;
                const put = (t: string, dy: number) => <text key={dy} x={(x + wide / 2).toFixed(1)} y={(mid + dy).toFixed(1)} fill={STATES[b.state].ink} {...squeeze(em(t) * LABEL, wide - 3)}>{t}</text>;
                return <g key={i}><Box x={x} y={y + 1.8} w={wide} h={h - 3.6} fill={STATES[b.state].fill} {...(b.state === 'done' ? {} : { stroke: edge(b.state), strokeWidth: 0.9 })} />{pair ? [put(pair.a, -1.3), put(pair.b, 7.6)] : b.label && put(b.label, 3)}</g>;
              })}
            </g>
          );
        })}
        <Box x={0} y={foot} w={S} h={0.6} fill={NAVY} />
      </svg>
    </>
  );
}

export function Figure({ of, ...size }: { of: Drawn } & Size) {
  // of.kind と of.mock は、いつも同じ種類の組
  const draw = DRAW[of.kind] as Draw<MockKind>;
  return <div className="dxfig" data-kind={of.kind}>{draw(of.mock, { ...size, numbers: of.numbers, unit: of.unit, sales: of.sales })}</div>;
}
