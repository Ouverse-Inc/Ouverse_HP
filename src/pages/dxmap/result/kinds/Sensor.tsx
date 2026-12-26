import type { CSSProperties } from 'react';
import { Sign, Val, cls, line, pair, pc, same } from '../parts';
import { num } from '../text';
import type { KindProps, MockData } from '../types';

type Gauge = MockData['sensor']['gauges'][number];
/** 範囲から外れた・外れそうなときの言葉 */
function edge(g: Gauge) {
  const k = (g.high - g.low) * 0.12;
  return g.value > g.high ? '上限を超えた' : g.value < g.low ? '下限を割った' : g.value >= g.high - k ? '上限に近い' : g.value <= g.low + k ? '下限に近い' : '';
}
/** 針の向き（度）。良い範囲は半円の真ん中 5/8 */
const angle = (g: Gauge) => Math.min(0.97, Math.max(0.03, ((g.value - g.low) / (g.high - g.low) + 0.3) / 1.6)) * 180 - 90;
const on = (t: number, r: number) => `${(60 - r * Math.cos(Math.PI * t)).toFixed(2)} ${(60 - r * Math.sin(Math.PI * t)).toFixed(2)}`, arc = (from: number, to: number) => `M${on(from, 50)}A50 50 0 0 1 ${on(to, 50)}`;
const DIAL = arc(0, 1), GOOD = arc(0.1875, 0.8125), TICKS = Array.from({ length: 33 }, (_, i) => `M${on(i / 32, i % 4 ? 41 : 37)}L${on(i / 32, 44)}`).join('');
/** 後の線が「前の線の続き」なら、左へ何区切り進んだか。続きでなければ null（形ごと変わった） */
function flowed(before: number[], after: number[]) {
  for (let k = 0; k < before.length - 2; k++) if (before.slice(k).every((v, i) => v === after[i]) && after.length > before.length - k) return k;
  return null;
}

/** 機械・温度・水位の見守り */
export function Sensor({ b, a, d }: KindProps<'sensor'>) {
  const cur = d ? a : b, end = b.trend[b.trend.length - 1], own = b.gauges.find((g) => edge(g) && g.value === end) ?? b.gauges.find((g) => g.value === end), limit = own && (own.high - own.value < own.value - own.low ? own.high : own.low);
  const values = [...b.trend, ...a.trend, ...(limit === undefined ? [] : [limit])], low = Math.min(...values), high = Math.max(...values), Y = (v: number) => 90 - ((v - low) / (high - low || 1)) * 78;
  const points = (list: number[]) => list.map((v, i) => [(i / (list.length - 1)) * 100, Y(v)] as const);
  const changed = d && !same(b.trend, a.trend), gone = changed ? flowed(b.trend, a.trend) : null, moved = changed && gone === null, last = cur.trend.length - 1, before = b.trend.length - 1, bad = cur.gauges.some(edge), list = pair(b.gauges, a.gauges, (g) => g.name, d);
  return (
    <div className="k-sen">
      <div className="gs" style={{ '--n': list.length } as CSSProperties}>
        {list.map((r) => {
          const g = r.it, warn = edge(g), needle = (q: Gauge) => ({ transform: `rotate(${angle(q)}deg)` });
          return (
            <div key={r.k} className={cls('g', warn && 'x', r.hit && 'hit')} data-r>
              <b className="nm" data-f={`名${r.k}`}>{g.name}</b>
              <svg data-f={`盤${r.k}`} viewBox="0 0 120 68" aria-hidden="true">
                <path className="ot" d={DIAL} /><path className="bd" d={GOOD} /><path className="tk" d={TICKS} />
                {r.hit && r.b && <path className="gn" d="M60 60V20" style={needle(r.b)} />}
                <path className="nd" data-turn={r.k} data-deg={angle(g)} d="M58.3 60 60 17l1.7 43z" style={needle(g)} /><circle cx="60" cy="60" r="4" />
              </svg>
              <p className="q"><Val k={`値${r.k}`} was={r.b?.value} now={r.a?.value} d={d} /><small data-f={`単${r.k}`}>{g.unit}</small></p>
              <small className="rg" data-f={`幅${r.k}`}>{warn ? <><Sign is="ng" />{warn}</> : `範囲 ${num(g.low)}〜${num(g.high)}`}</small>
            </div>
          );
        })}
      </div>
      <div className={cls('tr', d && !same([b.trend, b.alert], [a.trend, a.alert]) && 'hit')} data-r>
        <p className={cls('al', !bad && 'calm')} data-f="知"><Sign is={bad ? 'ng' : 'ok'} /><Val k="知文" was={b.alert} now={a.alert} d={d} free /></p>
        <div className="gr">
          <svg data-fs="動" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {limit !== undefined && <path className="lm" d={`M0 ${Y(limit)}H100`} />}
            {moved && <path className="was-line" d={line(points(b.trend))} />}
            {gone === null ? <path className={cls('wk', moved && 'mv')} d={line(points(cur.trend))} /> : <>
              <path className="wk slide" data-x={(gone / before) * 100} data-sx={last / before} d={line(b.trend.map((v, i) => [((i - gone) / last) * 100, Y(v)] as const))} />
              <path className="wk tail" data-y={Y(cur.trend[before - gone])} d={line(points(cur.trend).slice(before - gone))} />
            </>}
          </svg>
          <i className={cls('end', bad && 'x')} data-f="端" style={{ top: pc(Y(cur.trend[last])) }} />
          {limit !== undefined && <em className={Y(limit) > 50 ? 'up' : undefined} style={{ top: pc(Y(limit)) }}>{limit === own!.high ? '上限' : '下限'} {num(limit)}</em>}
        </div>
      </div>
    </div>
  );
}
