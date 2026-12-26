import { MockFrame, Sign, num, useRun } from './parts';
import type { MockProps } from './types';

const show = (v: string | number) => (typeof v === 'number' ? num(v) : v);

/** 2 つの書類の突き合わせ。押すと上から照らし合わせ、違う行だけが大きく残る */
export function MatchMock({ title, touch, mock: { left, right, rows } }: MockProps<'match'>) {
  const run = useRun(rows.length);
  const same = rows.filter((r) => String(r.left) === String(r.right)).length, differ = rows.length - same;
  return (
    <MockFrame kind="match" title={title} touch={touch} run={run} warn={differ > 0}
      before={`${rows.length} 項目が、照らし合わせを待っています`}
      after={differ ? `${same} 項目は一致しました。確かめるのは、違う ${differ} 項目だけです` : `${same} 項目がすべて一致しました`}>
      <div className="mk-match__head" aria-hidden="true"><b>{left}</b><b>{right}</b></div>
      <ul data-many={rows.length > 4 || undefined}>
        {rows.map((r, i) => {
          const ok = String(r.left) === String(r.right), seen = i < run.done;
          const gap = typeof r.left === 'number' && typeof r.right === 'number' ? `差 ${num(Math.abs(r.left - r.right))}` : '違う';
          return (
            <li key={i} data-state={!seen ? undefined : ok ? 'same' : 'differ'}>
              <div><b>{r.item}</b><small>{!seen ? 'まだ' : <><Sign is={ok ? 'ok' : 'warn'} />{ok ? '一致' : gap}</>}</small></div>
              <p><small>{left}</small><span>{show(r.left)}</span></p>
              <p><small>{right}</small><span>{show(r.right)}</span></p>
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
