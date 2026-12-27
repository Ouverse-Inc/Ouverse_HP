import { Sign, Val, cls } from '../parts';
import { flow } from '../text';
import type { KindProps } from '../types';

/** 問い合わせへの返事 */
export function Talk({ b, a, d, sent }: KindProps<'talk'>) {
  const cur = d ? a : b;
  return (
    <div className="k-talk">
      <div className="in">
        <div className="q" data-r><p className="h" data-f="人">{cur.from}</p><p data-f="問">{flow(cur.message)}</p></div>
        <h4 data-f="記">もとにした社内の記録</h4>
        <ul>{b.refs.map((r, i) => <li key={i} data-r className={d && a.refs[i] !== r ? 'hit' : undefined}><i data-f={`番${i}`}>{i + 1}</i><Val k={`記${i}`} was={r} now={a.refs[i]} d={d} /></li>)}</ul>
      </div>
      <div className={cls('out', d && 'hit')} data-r>
        <p className="h" data-f="題">{d ? <><Sign is="ok" />{sent ? '送った返事' : '残した記録'}</> : '返事の下書き'}</p>
        <p className="tx" data-f="返">{flow(cur.draft)}</p>
      </div>
    </div>
  );
}
