import { num } from '../screens/ScreenFrame';
import { equal } from './change';
import { useGlide } from './motion';
import { MockFrame, em, flow, line, then, useRun, vars } from './parts';
import type { MockProps } from './types';

type Value = number | null;

/** きりのよい目盛り。小さい値が大きい値の半分より下なら 0 から始める */
function scale(values: number[]) {
  const max = Math.max(...values), min = Math.min(...values), base = min >= 0 && min < max * 0.5 ? 0 : min;
  const raw = (max - base || Math.abs(max) || 1) / 3, unit = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((k) => k * unit >= raw)! * unit, lo = Math.floor(base / step) * step, ticks = [lo];
  while (ticks.at(-1)! < max) ticks.push(Number((ticks.at(-1)! + step).toPrecision(12)));
  return ticks;
}

/** 予測と実績のグラフ。開くと、実績の先に予測の線が伸びる。押すと、線が新しい予測へ動き、前の線は細い点線で残る */
export function ForecastMock(props: MockProps<'forecast'>) {
  const { mock } = props, next = props.after?.mock ?? mock, steady = equal(mock.labels, next.labels) && mock.unit === next.unit;
  const redrawn = !steady || !equal([mock.actual, mock.forecast], [next.actual, next.forecast]);
  const future = (m: typeof mock) => { const last = m.actual.reduce<number>((at, v, i) => (v === null ? at : i), -1); return m.forecast.filter((v, i) => v !== null && i > last).length; };
  const run = useRun(props, { show: Math.max(1, future(mock)), turns: [...(redrawn ? ['線'] : []), ...(mock.note === next.note ? [] : ['ひとこと'])] });
  const drawn = run.hit('線'), { unit, labels, actual, forecast } = drawn ? next : mock, note = run.hit('ひとこと') ? next.note : mock.note;
  // 目盛りは押す前と後の両方が入る幅にして、押しても動かさない
  const n = labels.length, ticks = scale([...actual, ...forecast, ...(steady ? [...mock.actual, ...mock.forecast, ...next.actual, ...next.forecast] : [])].filter((v) => v !== null)), lo = ticks[0], hi = ticks.at(-1)!;
  const put = (i: number, v: number) => ({ i, v, x: ((i + 0.5) / n) * 100, y: 100 - ((v - lo) / (hi - lo)) * 100 });
  const plot = (list: Value[]) => list.flatMap((v, i) => (v === null ? [] : [put(i, v)]));
  const heights = useGlide([...plot(actual), ...plot(forecast)].map((p) => p.y)), done = plot(actual).length;
  const settle = (list: ReturnType<typeof plot>, from: number) => list.map((p, i) => ({ ...p, y: heights[from + i] ?? p.y }));
  const past = settle(plot(actual), 0), last = past.at(-1)!, ahead = settle(plot(forecast), done), coming = ahead.filter((p) => p.i > last.i);
  const top = coming.reduce((a, b) => (b.v > a.v ? b : a), coming[0] ?? last);
  // 予測が実績の次から始まるときは、最後の実績から線をつなぐ
  const join = (list: ReturnType<typeof plot>, end: typeof last) => (list[0] && list[0].i > end.i ? [end, ...list] : list);
  const path = join(ahead, last), ghost = drawn && steady && !equal(mock.forecast, next.forecast) ? join(plot(mock.forecast), plot(mock.actual).at(-1)!) : [];
  const changed = (p: typeof last, list: Value[]) => (drawn && steady && list[p.i] !== p.v) || undefined;
  /** 数を、線の通らない側に置く。山は上、谷と、下ってほぼ平らになる所は下、上り坂は左、下り坂は右 */
  const side = (v: number, before?: number, after?: number) => {
    const falls = before !== undefined && before > v, climbs = after !== undefined && after > v;
    return falls ? (climbs || after === undefined || v - after < (hi - lo) * 0.12 ? 'down' : 'right') : climbs ? 'left' : 'up';
  };
  const wide = Math.max(...labels.map(em)), roomy = Math.max(...coming.map((p) => em(num(p.v))), 0) < 54 / n;
  const skip = Math.ceil((wide * n) / 56), skipSmall = Math.ceil(((wide + 0.5) * n) / 18);
  return (
    <MockFrame kind="forecast" screen={props} run={run} head={coming.length ? `${then(labels[last.i], 'までの実績')}と、${then(labels[coming.at(-1)!.i], 'までの予測')}` : `実績と予測・単位は${unit}`}
      before="ここまでの実績です。ボタンを押すと、この先の予測を描きます"
      result={coming.length ? `この先 ${coming.length} つ分の予測が出ました。最も多いのは${labels[top.i]}の ${num(top.v)} ${unit}です` : '予測の線を重ねました'}>
      <div className="mk-forecast__key"><span>実績</span><span data-is="ahead">予測</span>{ghost.length > 0 && <span data-is="was">前の予測</span>}<small>単位: {unit}</small><b data-hit={run.hit('ひとこと') || undefined}>{run.full && flow(note)}</b></div>
      <div className="mk-forecast__plot" style={vars({ '--axis': `${Math.max(...ticks.map((t) => em(num(t)))) + 0.9}em`, '--start': `${path[0]?.x ?? 0}%`, '--next': `${((last.i + 1) / n) * 100}%` })} aria-hidden="true">
        {ticks.map((t) => <i key={t} style={{ top: `${100 - ((t - lo) / (hi - lo)) * 100}%` }}><span>{num(t)}</span></i>)}
        <div className="mk-forecast__next"><span>これから</span></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="mk-forecast__area" d={`${line(past)}V100H${past[0].x}z`} /><path d={line(past)} /></svg>
        {ghost.length > 0 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mk-forecast__was"><path d={line(ghost)} /></svg>}
        <svg key={steady ? '' : `${drawn}`} viewBox="0 0 100 100" preserveAspectRatio="none" className="mk-forecast__line" data-new={(drawn && !steady) || undefined}><path className="mk-forecast__area" d={`${line(path)}V100H${path[0]?.x ?? 0}z`} /><path d={line(path)} /></svg>
        <span className="mk-forecast__dot" data-kind="last" data-hit={changed(last, mock.actual)} data-side={side(last.v, past.at(-2)?.v, coming[0]?.v)} style={{ left: `${last.x}%`, top: `${last.y}%` }}><b>{num(last.v)}</b></span>
        {coming.map((p, k) => (
          <span key={p.i} className="mk-forecast__dot" data-on={run.full || k < run.shown || undefined} data-top={p === top || undefined} data-hit={changed(p, mock.forecast)} data-side={side(p.v, (coming[k - 1] ?? last).v, coming[k + 1]?.v)} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{(roomy || p === top) && <b>{num(p.v)}</b>}</span>
        ))}
        {labels.map((l, i) => <small key={i} data-skip={i % skip ? 'all' : i % skipSmall ? 'small' : undefined} style={{ left: `${((i + 0.5) / n) * 100}%` }}>{l}</small>)}
      </div>
      <p className="sr-only">実績は{past.map((p) => `${labels[p.i]} ${num(p.v)}`).join('、')}（{unit}）。{run.full && `予測は${ahead.map((p) => `${labels[p.i]} ${num(p.v)}`).join('、')}（${unit}）。`}</p>
    </MockFrame>
  );
}
