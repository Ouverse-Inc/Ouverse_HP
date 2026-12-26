import { num } from '../screens/ScreenFrame';
import { compare, equal } from './change';
import { useGlide } from './motion';
import { MockFrame, Roll, Sign, Was, flow, line, rowMarks, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Gauge = MockData['sensor']['gauges'][number];

/** 範囲の外か、端に近い（幅の 12% 以内）ときの言葉。落ち着いているときは null */
function edge({ value, low, high }: Gauge) {
  const near = (high - low) * 0.12;
  return value > high ? '上限を超えた' : value < low ? '下限を割った' : value >= high - near ? '上限に近い' : value <= low + near ? '下限に近い' : null;
}
/** 目盛りの上の針の向き。範囲の外も、幅の 3 割ずつ見せる */
const turn = ({ value, low, high }: Gauge) => `rotate(${Math.min(0.97, Math.max(0.03, ((value - low) / (high - low) + 0.3) / 1.6)) * 180 - 90}deg)`;
const arc = (a: number, b: number) => { const p = (t: number) => `${60 - 50 * Math.cos(Math.PI * t)} ${58 - 50 * Math.sin(Math.PI * t)}`; return `M${p(a)}A50 50 0 0 1 ${p(b)}`; };

/** 機械・温度・水位の見守り。開くと、これまでの動きがたどられ、範囲の端に近いものに知らせが出る。押すと、針と折れ線が新しい値へ動く */
export function SensorMock(props: MockProps<'sensor'>) {
  const { mock } = props, next = props.after?.mock ?? mock, { trend: past } = mock;
  const gauges = compare(mock.gauges, next.gauges, (g) => g.name);
  const run = useRun(props, { show: 3, turns: [...gauges.turns, ...(equal(past, next.trend) ? [] : ['動き']), ...(mock.alert === next.alert ? [] : ['知らせ'])] });
  const list = gauges.list(run), near = mock.gauges.filter(edge), told = run.hit('知らせ'), calm = told && !list.some((g) => edge(g.it));
  const care = list.filter((g) => edge(g.it)).length;
  // 動きの最後の数が目盛りの今の値と同じなら、その目盛りの動きとして、近い側の限りの線も引く
  const owner = near.find((g) => g.value === past.at(-1)) ?? mock.gauges.find((g) => g.value === past.at(-1));
  const limit = owner && (owner.high - owner.value < owner.value - owner.low ? owner.high : owner.low);
  // 縦の幅は、押す前と後の両方が入るようにして、押しても動かさない
  const span = [...past, ...next.trend, ...(limit === undefined ? [] : [limit])], lo = Math.min(...span), hi = Math.max(...span), y = (v: number) => 88 - ((v - lo) / (hi - lo || 1)) * 76;
  // 後の動きが、前の動きに続きを足したものなら（古い点が落ちていてもよい）、前の線を左へ送り、続きを右の端から伸ばす。続きでなければ、点ごとに動かす
  const moved = run.hit('動き'), trend = moved ? next.trend : past, gone = past.findIndex((_, k) => k < past.length - 1 && equal(past.slice(k), next.trend.slice(0, past.length - k)));
  const whole = gone < 0 ? trend : [...past, ...next.trend.slice(past.length - gone)], size = gone < 0 ? Math.max(past.length, next.trend.length) : whole.length;
  const ats = Array.from({ length: size }, (_, i) => Math.min(i, (moved ? size : past.length) - 1, whole.length - 1)), from = moved ? Math.max(gone, 0) : 0;
  const spots = useGlide([...ats.map((i) => ((i - from) / (trend.length - 1)) * 100), ...ats.map((i) => y(whole[i]))]);
  const path = line(ats.map((_, i) => ({ x: spots[i], y: spots[size + i] })));
  return (
    <MockFrame kind="sensor" screen={props} run={run} head={care ? `${list.length} か所・注意 ${care} か所` : `${list.length} か所とも範囲の中`} warn={near.length > 0}
      before={`${mock.gauges.length} か所を見守っています`}
      result={near.length ? `${mock.gauges.length} か所のうち、注意の ${near.length} か所の知らせを出しました` : `${mock.gauges.length} か所とも、範囲の中です`}>
      <ul style={vars({ '--n': list.length })}>
        {list.map((row) => {
          const { key, was, it: g, hit } = row, word = run.full || run.shown > 1 ? edge(g) : null, eased = hit && was && edge(was) && !word;
          return (
            <li key={key} {...rowMarks(row)} data-warn={word ? '' : undefined} data-hit={hit || undefined}>
              <b>{g.name}</b>
              <svg viewBox="0 0 120 64" aria-hidden="true">
                <path d={arc(0, 1)} /><path className="mk-sensor__band" d={arc(0.1875, 0.8125)} />
                {hit && was && <path className="mk-sensor__was" d="M60 58V16" style={{ transform: turn(was) }} />}
                <path className="mk-sensor__needle" d="M58 58 60 16l2 42z" style={{ transform: turn(g) }} /><circle cx="60" cy="58" r="4.5" />
              </svg>
              <p>{hit && was && was.value !== g.value && <Was>{was.value}</Was>}<strong><Roll>{g.value}</Roll></strong> {g.unit}</p>
              <small>{word ? <><Sign is="warn" />{word}</> : <>{eased && <Sign is="ok" />}範囲 {num(g.low)}〜{num(g.high)}</>}</small>
            </li>
          );
        })}
      </ul>
      <div className="mk-sensor__trend">
        <p>{run.full ? <b className="mk-sensor__alert" data-calm={calm || undefined} data-hit={told || undefined}><Sign is={calm ? 'ok' : 'warn'} /><span>{flow(told ? next.alert : mock.alert)}</span></b> : <small>{owner ? `${owner.name}の動き` : 'これまでの動き'}</small>}</p>
        <div aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">{limit !== undefined && <path className="mk-sensor__limit" d={`M0 ${y(limit)}H100`} />}{!(moved && gone >= 0) && <path d={line(past.map((v, i) => ({ x: (i / (past.length - 1)) * 100, y: y(v) })))} />}</svg>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mk-sensor__walk"><path d={path} /></svg>
          <i data-hit={run.hit('動き') || undefined} style={{ top: `${spots.at(-1)!}%` }} />
        </div>
      </div>
      <p className="sr-only">これまでの動きは、{trend.map(num).join('、')}です。</p>
    </MockFrame>
  );
}
