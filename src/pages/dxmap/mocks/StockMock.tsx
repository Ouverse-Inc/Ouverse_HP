import { num } from '../screens/ScreenFrame';
import { compare } from './change';
import { Edit, MockFrame, Roll, Tag, rowMarks, useRun, vars } from './parts';
import type { MockProps } from './types';

/** 最低の数の 1.5 倍に戻すだけの発注の数。100 以上の品は 10 の単位に丸める（after の無い画面で使う） */
const order = (now: number, min: number) => { const step = min >= 100 ? 10 : 1; return Math.ceil((min * 1.5 - now) / step) * step; };
/** どの行も、最低の数が同じ縦の線（40%）に来るように棒を描く */
const reach = (count: number, min: number) => (min > 0 ? Math.min(100, (count / min) * 40) : 100);

/** 在庫と発注の見込み。押すと、数が替わった品だけ、棒が伸び縮みする。増えた分は斜めの線、減った分は点線で残る */
export function StockMock(props: MockProps<'stock'>) {
  const { mock } = props, next = props.after?.mock ?? mock, short = mock.rows.filter((r) => r.now < r.min);
  const rows = compare(mock.rows, next.rows, (r) => r.name);
  const run = useRun(props, props.after ? { turns: rows.turns } : { show: Math.max(1, short.length), ms: 900 });
  const list = rows.list(run), gains = list.map((r) => (r.hit && r.was ? r.it.now - r.was.now : 0));
  const lacking = list.filter((r) => r.it.now < r.it.min).length;
  return (
    <MockFrame kind="stock" screen={props} run={run} head={lacking ? `${list.length} 品・足りない ${lacking} 品` : `${list.length} 品とも足りている`}
      before={`${mock.rows.length} 品のうち ${short.length} 品が、最低の数を下回っています`}
      result={short.length ? `足りない ${short.length} 品だけに、発注の数が入りました` : '足りない品はありません'}>
      <p className="mk-stock__key">
        {run.live ? <>{gains.some((g) => g > 0) && <span data-is="add">増えた数</span>}{gains.some((g) => g < 0) && <span data-is="less">減った数</span>}</> : <span data-is="add">発注する数</span>}
        <span>今ある数</span><span data-is="min">最低の数</span>
      </p>
      <ul>
        {list.map((row, i) => {
          const { key, was, it: r, hit } = row, lack = r.now < r.min, ordered = !run.live && lack && short.indexOf(r) < run.shown;
          const gain = ordered ? order(r.now, r.min) : gains[i], base = reach(gain < 0 || ordered ? r.now : r.now - gain, r.min), top = reach(ordered ? r.now + gain : gain < 0 ? r.now - gain : r.now, r.min);
          const state = <Tag is={lack ? 'warn' : 'ok'}>{lack ? '足りない' : '足りている'}</Tag>;
          return (
            <li key={key} {...rowMarks(row)} data-state={ordered ? 'ordered' : lack ? 'short' : undefined} data-hit={hit || undefined}>
              <div><b>{r.name}</b><small data-edit={(hit && !!was && was.out !== r.out) || undefined}>{r.out}</small></div>
              <span className="mk-stock__bar" aria-hidden="true" style={vars({ '--now': `${base}%`, '--add': `${top - base}%` })}><i /><i data-is={gain < 0 ? 'less' : 'add'} /></span>
              <p><b><Roll>{r.now}</Roll> {r.unit}</b><small>最低 <Edit was={was && num(was.min)} hit={hit}>{num(r.min)}</Edit></small></p>
              <div className="mk-stock__act" data-on={ordered || gain !== 0 || undefined}>
                {ordered ? <><small>発注</small><strong>{num(gain)} {r.unit}</strong></> : gain ? <><strong>{gain > 0 ? '+' : ''}{num(gain)} {r.unit}</strong>{state}</> : state}
              </div>
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
