import { jp } from '../screens/ScreenFrame';
import { MockFrame, em, line, num, useRun, vars } from './parts';
import type { MockProps } from './types';

/** きりのよい目盛り。小さい値が大きい値の半分より下なら 0 から始める */
function scale(values: number[]) {
  const max = Math.max(...values), min = Math.min(...values), base = min >= 0 && min < max * 0.5 ? 0 : min;
  const raw = (max - base || Math.abs(max) || 1) / 3, unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((k) => k * unit >= raw)! * unit, lo = Math.floor(base / step) * step, ticks = [lo];
  while (ticks.at(-1)! < max) ticks.push(Number((ticks.at(-1)! + step).toPrecision(12)));
  return ticks;
}

/** 予測と実績のグラフ。押すと、実績の先に予測の線が伸びる */
export function ForecastMock({ title, touch, mock: { unit, labels, actual, forecast, note } }: MockProps<'forecast'>) {
  const n = labels.length, ticks = scale([...actual, ...forecast].filter((v) => v !== null)), lo = ticks[0], hi = ticks.at(-1)!;
  const plot = (list: (number | null)[]) => list.flatMap((v, i) => (v === null ? [] : [{ i, v, x: ((i + 0.5) / n) * 100, y: 100 - ((v - lo) / (hi - lo)) * 100 }]));
  const past = plot(actual), last = past.at(-1)!, ahead = plot(forecast), next = ahead.filter((p) => p.i > last.i);
  const run = useRun(Math.max(1, next.length));
  const top = next.reduce((a, b) => (b.v > a.v ? b : a), next[0] ?? last);
  // 予測が実績の次から始まるときは、最後の実績から線をつなぐ
  const path = ahead[0] && ahead[0].i > last.i ? [last, ...ahead] : ahead;
  /** 数を、線の通らない側に置く。山は上、谷は下、上り坂は左、下り坂は右 */
  const side = (v: number, before?: number, after?: number) => {
    const falls = before !== undefined && before > v, climbs = after !== undefined && after > v;
    return falls ? (climbs || after === undefined ? 'down' : 'right') : climbs ? 'left' : 'up';
  };
  const wide = Math.max(...labels.map(em)), roomy = Math.max(...next.map((p) => em(num(p.v))), 0) < 54 / n;
  const skip = Math.ceil((wide * n) / 56), skipSmall = Math.ceil(((wide + 0.5) * n) / 18);
  return (
    <MockFrame kind="forecast" title={title} touch={touch} run={run}
      before={"ここまでの実績です。ボタンを押すと、この先の予測を描きます"}
      after={next.length ? `この先 ${next.length} つ分の予測が出ました。一番多いのは${labels[top.i]}の ${num(top.v)} ${unit}です` : '予測の線を重ねました'}>
      <div className="mk-forecast__key"><span>実績</span><span>予測</span><small>単位: {unit}</small><b>{run.end && jp(note)}</b></div>
      <div className="mk-forecast__plot" style={vars({ '--axis': `${Math.max(...ticks.map((t) => em(num(t)))) + 0.9}em`, '--start': `${path[0]?.x ?? 0}%`, '--next': `${((last.i + 1) / n) * 100}%` })} aria-hidden="true">
        {ticks.map((t) => <i key={t} style={{ top: `${100 - ((t - lo) / (hi - lo)) * 100}%` }}><span>{num(t)}</span></i>)}
        <div className="mk-forecast__next"><span>これから</span></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="mk-forecast__area" d={`${line(past)}V100H${past[0].x}z`} /><path d={line(past)} /></svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mk-forecast__line"><path className="mk-forecast__area" d={`${line(path)}V100H${path[0]?.x ?? 0}z`} /><path d={line(path)} /></svg>
        <span className="mk-forecast__dot" data-kind="last" data-side={side(last.v, past.at(-2)?.v, next[0]?.v)} style={{ left: `${last.x}%`, top: `${last.y}%` }}><b>{num(last.v)}</b></span>
        {next.map((p, k) => (
          <span key={p.i} className="mk-forecast__dot" data-on={k < run.done || undefined} data-top={p === top || undefined} data-side={side(p.v, (next[k - 1] ?? last).v, next[k + 1]?.v)} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{(roomy || p === top) && <b>{num(p.v)}</b>}</span>
        ))}
        {labels.map((l, i) => <small key={i} data-skip={i % skip ? 'all' : i % skipSmall ? 'small' : undefined} style={{ left: `${((i + 0.5) / n) * 100}%` }}>{l}</small>)}
      </div>
      <p className="sr-only">実績は{past.map((p) => `${labels[p.i]} ${num(p.v)}`).join('、')}（{unit}）。{run.end && `予測は${ahead.map((p) => `${labels[p.i]} ${num(p.v)}`).join('、')}（${unit}）。`}</p>
    </MockFrame>
  );
}
