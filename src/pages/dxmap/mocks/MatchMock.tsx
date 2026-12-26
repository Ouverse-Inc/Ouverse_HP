import { num } from '../screens/ScreenFrame';
import { compare } from './change';
import { Edit, MockFrame, Sign, rowMarks, useRun } from './parts';
import type { MockData, MockProps } from './types';

type Row = MockData['match']['rows'][number];
const show = (v: string | number) => (typeof v === 'number' ? num(v) : v);
const agrees = (r: Row) => String(r.left) === String(r.right);

/** 2 つの書類の突き合わせ。開くと上から照らし合わせ、違う行だけが大きく残る。押すと、直した値が替わる */
export function MatchMock(props: MockProps<'match'>) {
  const { mock } = props, next = props.after?.mock ?? mock, { left, right } = mock;
  const rows = compare(mock.rows, next.rows, (r) => r.item);
  const run = useRun(props, { show: mock.rows.length, turns: rows.turns });
  const list = rows.list(run), same = mock.rows.filter(agrees).length, differ = mock.rows.length - same;
  return (
    <MockFrame kind="match" screen={props} run={run} head={`${left} / ${right}`} warn={differ > 0}
      before={`${mock.rows.length} 項目が、照らし合わせを待っています`}
      result={differ ? `${same} 項目は一致しました。確かめるのは、違う ${differ} 項目だけです` : `${same} 項目がすべて一致しました`}>
      <div className="mk-match__head" aria-hidden="true"><b>{left}</b><b>{right}</b></div>
      <ul data-many={list.length > 4 || undefined}>
        {list.map((row, i) => {
          const { key, was, now, it: r, hit } = row, ok = agrees(r), seen = run.full || i < run.shown;
          const gap = typeof r.left === 'number' && typeof r.right === 'number' ? `差 ${num(Math.abs(r.left - r.right))}` : '違う';
          const side = (name: string, k: 'left' | 'right') => (
            <p data-hit={(hit && was?.[k] !== r[k]) || undefined}><small>{name}</small><span><Edit was={was && show(was[k])} room={13}>{show(r[k])}</Edit></span></p>
          );
          return (
            // 違っていた行の高さは、直った後も変えない（ほかの行を動かさない）
            <li key={key} {...rowMarks(row)} data-state={!seen ? undefined : ok ? 'same' : 'differ'} data-big={(was && !agrees(was)) || (now && !agrees(now)) || undefined}>
              <div><b>{r.item}</b><small>{!seen ? 'まだ' : <><Sign is={ok ? 'ok' : 'warn'} />{ok ? '一致' : gap}</>}</small></div>
              {side(left, 'left')}
              {side(right, 'right')}
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
