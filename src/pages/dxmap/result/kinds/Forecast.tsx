import { Val, cls, line, pc, same } from '../parts';
import { em, num } from '../text';
import type { KindProps } from '../types';

/** 目盛り。3 区切りくらいの、きりのよい数 */
function ticks(values: number[]) {
  const max = Math.max(...values), min = Math.min(...values), base = min >= 0 && min < max * 0.55 ? 0 : min, raw = (max - base || 1) / 3, unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((k) => k * unit >= raw)! * unit, list = [Math.floor(base / step) * step];
  while (list[list.length - 1] < max) list.push(+(list[list.length - 1] + step).toPrecision(12));
  return list;
}
interface Point { i: number; v: number; x: number; y: number }

/** 予測と実績 */
export function Forecast({ b, a, d, m, w, u }: KindProps<'forecast'>) {
  const cur = d ? a : b, n = cur.labels.length, marks = ticks([b, a].flatMap((x) => [...x.actual, ...x.forecast]).filter((v) => v !== null)), low = marks[0], high = marks[marks.length - 1];
  const X = (i: number) => ((i + 0.5) / n) * 100, Y = (v: number) => 100 - ((v - low) / (high - low)) * 100;
  const points = (list: (number | null)[]): Point[] => list.flatMap((v, i) => (v === null ? [] : [{ i, v, x: X(i), y: Y(v) }])), path = (list: Point[]) => line(list.map((p) => [p.x, p.y] as const));
  const past = points(cur.actual), last = past[past.length - 1], join = (list: Point[]) => (list[0] && list[0].i > last.i ? [last, ...list] : list);
  const next = points(cur.forecast).filter((p) => p.i > last.i), moved = d && !same(b.forecast, a.forecast), column = (w - 100 * u) / n;
  const top = next.reduce((x, p) => (p.v > x.v ? p : x), next[0] ?? last), wide = Math.max(...next.map((p) => em(num(p.v)))) * 14 * u < column * 0.92;
  const skip = Math.max(1, Math.ceil((Math.max(...cur.labels.map(em)) * 13.5 * u) / (column * 0.94))), differs = (i: number) => b.forecast[i] !== a.forecast[i];
  /** 数の札は、線の通らない側に置く（谷は下、山は上、急な坂は上か下の斜め横。前の予測の線がある側も避ける） */
  const side = (p: Point, before?: Point, after?: Point, was?: number | null, near?: boolean) => {
    const slope = (z?: Point) => (z ? (((p.y - z.y) / 100) * (m ? 250 : 235 * u)) / column : 0), l = slope(before), r = slope(after);
    const up = Math.max(0, l, r) + (was != null && was > p.v ? 1.5 : 0), down = Math.max(0, -l, -r) + (was != null && was < p.v ? 1.5 : 0) + (p.y > 88 ? 9 : 0), below = down < up, [x, y] = below ? [-l, -r] : [l, r];
    const beside = near && column < 30 * u ? 'll' : Math.max(x, y) * em(num(p.v)) < 0.6 ? '' : x > y ? (near && column < 70 * u ? '' : 'rr') : 'll';
    return cls(below && 'dn', beside) || undefined;
  };
  return (
    <div className="k-fc">
      <div className="cap"><span className="kf a">実績</span><span className="kf f">予測</span>{moved && <span className="kf w">前の予測</span>}<small>単位 {cur.unit}</small><span className="nt"><Val k="文" was={b.note} now={a.note} d={d} free /></span></div>
      <div className="pl">
        <div className="fu" style={{ left: pc(((last.i + 1) / n) * 100) }} />
        {marks.map((t) => <i key={t} className="gl" style={{ top: pc(Y(t)) }}><em>{num(t)}</em></i>)}
        <svg data-fs="線" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className="ar" d={`${path(past)}V100H${past[0].x}z`} />
          {moved && <path className="was-line" d={path(join(points(b.forecast)))} />}
          <path className="ac" d={path(past)} />
          <path className={cls('fo', moved && 'mv')} d={path(join(points(cur.forecast)))} />
        </svg>
        <span className="dt a" data-f="実" style={{ left: pc(last.x), top: pc(last.y) }}>{!(m && next[0] && differs(next[0].i)) && <b className={side(last, past[past.length - 2], next[0])}>{num(last.v)}</b>}</span>
        {next.map((p, k) => {
          const was = b.forecast[p.i], hit = moved && was !== p.v, change = was !== a.forecast[p.i], crowded = m && next.some((z) => z !== p && Math.abs(z.i - p.i) < 2 && differs(z.i));
          const named = m ? change || (p === top && !crowded && p.i > last.i + 1) : wide || p === top || change, after = next[k + 1];
          return (
            <span key={p.i} className={cls('dt f', hit && 'hit')} data-r data-f={`点${p.i}`} style={{ left: pc(p.x), top: pc(p.y) }}>
              {named && <b className={side(p, next[k - 1] ?? last, after, hit ? was : undefined, hit && !!after && b.forecast[after.i] !== after.v)}>{hit && <s aria-hidden="true"><span>{num(was!)}</span></s>}<span className="nw">{num(p.v)}</span></b>}
            </span>
          );
        })}
        {cur.labels.map((l, i) => <small key={i} data-f={`目${i}`} className={(i - last.i) % skip ? 'sk' : undefined} style={{ left: pc(X(i)) }}>{l}</small>)}
      </div>
    </div>
  );
}
