import { jp } from '../screens/ScreenFrame';
import { MockFrame, Sign, line, num, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Gauge = MockData['sensor']['gauges'][number];

/** 範囲の外か、端に近い（幅の 12% 以内）ときの言葉。落ち着いているときは null */
function edge({ value, low, high }: Gauge) {
  const near = (high - low) * 0.12;
  return value > high ? '上限を超えた' : value < low ? '下限を割った' : value >= high - near ? '上限に近い' : value <= low + near ? '下限に近い' : null;
}
/** 目盛りの上の位置（0〜1）。範囲の外も、幅の 3 割ずつ見せる */
const spot = ({ value, low, high }: Gauge) => Math.min(0.97, Math.max(0.03, ((value - low) / (high - low) + 0.3) / 1.6));
const arc = (a: number, b: number) => { const p = (t: number) => `${60 - 50 * Math.cos(Math.PI * t)} ${58 - 50 * Math.sin(Math.PI * t)}`; return `M${p(a)}A50 50 0 0 1 ${p(b)}`; };

/** 機械・温度・水位の見守り。押すと、これまでの動きがたどられ、範囲の端に近いものだけに知らせが出る */
export function SensorMock({ title, touch, mock: { gauges, trend, alert } }: MockProps<'sensor'>) {
  const run = useRun(3);
  const near = gauges.filter(edge);
  // 動きの最後の数が目盛りの今の値と同じなら、その目盛りの動きとして、近い側の限りの線も引く
  const owner = near.find((g) => g.value === trend.at(-1)) ?? gauges.find((g) => g.value === trend.at(-1));
  const limit = owner && (owner.high - owner.value < owner.value - owner.low ? owner.high : owner.low);
  const span = limit === undefined ? trend : [...trend, limit], lo = Math.min(...span), hi = Math.max(...span), y = (v: number) => 88 - ((v - lo) / (hi - lo || 1)) * 76;
  const path = line(trend.map((v, i) => ({ x: (i / (trend.length - 1)) * 100, y: y(v) })));
  return (
    <MockFrame kind="sensor" title={title} touch={touch} run={run} warn={near.length > 0}
      before={`${gauges.length} か所を見守っています`}
      after={near.length ? `${gauges.length} か所のうち、気を付ける ${near.length} か所の知らせを出しました` : `${gauges.length} か所とも、範囲の中です`}>
      <ul style={vars({ '--n': gauges.length })}>
        {gauges.map((g, i) => {
          const word = run.done > 1 ? edge(g) : null;
          return (
            <li key={i} data-warn={word ? '' : undefined}>
              <b>{g.name}</b>
              <svg viewBox="0 0 120 64" aria-hidden="true">
                <path d={arc(0, 1)} /><path className="mk-sensor__band" d={arc(0.1875, 0.8125)} />
                <path className="mk-sensor__needle" d="M58 58 60 16l2 42z" style={{ transform: `rotate(${spot(g) * 180 - 90}deg)` }} /><circle cx="60" cy="58" r="4.5" />
              </svg>
              <p><strong>{num(g.value)}</strong> {g.unit}</p>
              <small>{word ? <><Sign is="warn" />{word}</> : `範囲 ${num(g.low)}〜${num(g.high)}`}</small>
            </li>
          );
        })}
      </ul>
      <div className="mk-sensor__trend">
        <p>{run.end ? <b className="mk-sensor__alert"><Sign is="warn" /><span>{jp(alert)}</span></b> : <small>{owner ? `${owner.name}の動き` : 'これまでの動き'}</small>}</p>
        <div aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">{limit !== undefined && <path className="mk-sensor__limit" d={`M0 ${y(limit)}H100`} />}<path d={path} /></svg>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mk-sensor__walk"><path d={path} /></svg>
          <i style={{ top: `${y(trend.at(-1)!)}%` }} />
        </div>
      </div>
      <p className="sr-only">これまでの動きは、{trend.map(num).join('、')}です。</p>
    </MockFrame>
  );
}
