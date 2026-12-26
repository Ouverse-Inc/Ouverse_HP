import { num, pct } from '../screens/ScreenFrame';
import { compare } from './change';
import { Edit, MockFrame, Roll, Sign, Was, rowMarks, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Row = MockData['margin']['rows'][number];
const spent = (r: Row) => r.costs.reduce((a, b) => a + b, 0), left = (r: Row) => r.sales - spent(r);
/** 小数 1 けたの率（%） */
const rate = (r: Row) => (r.sales ? Math.round((left(r) / r.sales) * 1000) / 10 : 0);

/** 1 件ごとのもうけ。棒の長さが売上で、中を費用が埋め、残りが金になる。費用が売上の線を越えた分は朱。押すと、変わった行だけが動く */
export function MarginMock(props: MockProps<'margin'>) {
  const { mock } = props, next = props.after?.mock ?? mock;
  const rows = compare(mock.rows, next.rows, (r) => r.name);
  const run = useRun(props, props.after ? { turns: rows.turns } : { show: mock.rows.length });
  const list = rows.list(run), { unit, parts } = run.changed ? next : mock, red = list.filter((r) => left(r.it) < 0).length;
  // 目盛りは、押す前と後の全部の行が入る幅にして、押しても動かさない
  const most = Math.max(1, ...[...mock.rows, ...next.rows].map((r) => Math.max(r.sales, spent(r)))), w = (v: number) => `${(v / most) * 100}%`;
  return (
    <MockFrame kind="margin" screen={props} run={run} warn={red > 0}
      head={red ? `${list.length} 件・赤字 ${red} 件` : `${list.length} 件とも黒字`}
      before="売上から費用を引いて、いくら残るかを出します"
      result={red ? `${list.length} 件のうち、赤字は ${red} 件です` : `${list.length} 件とも、もうけが残っています`}>
      <p className="mk-margin__key" aria-hidden="true">
        <small>単位: {unit}</small><b>売上</b>
        <span>{parts.map((p, i) => <span key={p} data-part={i}>{p}</span>)}<span data-part="left">残り</span>{[...mock.rows, ...next.rows].some((r) => left(r) < 0) && <span data-part="over">赤字</span>}</span>
        <b>残り</b>
      </p>
      <ul>
        {list.map((row, i) => {
          const { key, was, it: r, hit } = row, rest = left(r), total = spent(r), seen = run.live || i < run.shown;
          const at = r.costs.map((_, k) => r.costs.slice(0, k).reduce((a, b) => a + b, 0)), inside = (v: number) => Math.min(v, r.sales);
          const bar = (part: number | string, from: number, to: number) => <i key={part} data-part={part} style={{ left: w(from), width: w(to - from) }} />;
          return (
            <li key={key} {...rowMarks(row)} data-red={(seen && rest < 0) || undefined} data-hit={hit || undefined}>
              <div><b>{r.name}</b>{r.note && <small data-edit={(hit && !!was && was.note !== r.note) || undefined}>{r.note}</small>}</div>
              <p><Edit was={was && num(was.sales)} hit={hit}>{num(r.sales)}</Edit></p>
              <span className="mk-margin__bar" aria-hidden="true" style={vars({ '--end': w(r.sales) })}>
                {r.costs.map((c, k) => bar(k, inside(at[k]), inside(at[k] + c)))}
                {seen && bar('left', inside(total), r.sales)}
                {bar('over', r.sales, Math.max(r.sales, total))}
                {hit && was && was.sales !== r.sales && <i data-part="was" style={{ left: w(was.sales) }} />}
              </span>
              <p className="mk-margin__left">
                {seen ? <>
                  <strong>{rest < 0 && <Sign is="warn" />}{hit && was && left(was) !== rest && <Was>{left(was)}</Was>}<Roll>{rest}</Roll></strong>
                  <small>{rest < 0 ? '赤字 ' : ''}<Roll show={pct}>{rate(r)}</Roll></small>
                </> : <small>まだ</small>}
              </p>
              <span className="sr-only">費用は、{parts.map((p, k) => `${p} ${num(r.costs[k])}`).join('、')}。</span>
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
