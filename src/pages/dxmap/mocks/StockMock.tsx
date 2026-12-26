import { MockFrame, Tag, num, useRun, vars } from './parts';
import type { MockProps } from './types';

/** 最低の数の 1.5 倍に戻すだけの発注の数。100 以上の品は 10 の単位に丸める */
const order = (now: number, min: number) => { const step = min >= 100 ? 10 : 1; return Math.ceil((min * 1.5 - now) / step) * step; };
/** どの行も、最低の数が同じ縦の線（40%）に来るように棒を描く */
const reach = (count: number, min: number) => (min > 0 ? Math.min(100, (count / min) * 40) : 100);

/** 在庫と発注の見込み。押すと、最低の数を割った品にだけ発注の数が入る */
export function StockMock({ title, touch, mock: { rows } }: MockProps<'stock'>) {
  const short = rows.filter((r) => r.now < r.min);
  const run = useRun(Math.max(1, short.length), 900);
  return (
    <MockFrame kind="stock" title={title} touch={touch} run={run}
      before={`${rows.length} 品のうち ${short.length} 品が、最低の数を下回っています`}
      after={short.length ? `足りない ${short.length} 品だけに、発注の数が入りました` : '足りない品はありません'}>
      <p className="mk-stock__key"><span>今ある数</span><span>最低の数</span><span>発注する数</span></p>
      <ul>
        {rows.map((r, i) => {
          const lack = r.now < r.min, ordered = lack && short.indexOf(r) < run.done, add = order(r.now, r.min);
          return (
            <li key={i} data-state={ordered ? 'ordered' : lack ? 'short' : undefined}>
              <div><b>{r.name}</b><small>{r.out}</small></div>
              <span className="mk-stock__bar" aria-hidden="true" style={vars({ '--now': `${reach(r.now, r.min)}%`, '--add': `${ordered ? reach(r.now + add, r.min) - reach(r.now, r.min) : 0}%` })}><i /><i /></span>
              <p><b>{num(r.now)} {r.unit}</b><small>最低 {num(r.min)}</small></p>
              <div className="mk-stock__act" data-on={ordered || undefined}>{ordered ? <><small>発注</small><strong>{num(add)} {r.unit}</strong></> : lack ? <Tag is="warn">足りない</Tag> : <Tag is="ok">足りている</Tag>}</div>
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
