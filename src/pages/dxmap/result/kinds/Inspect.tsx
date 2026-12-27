import { Row, Sign, Val, cls, pair } from '../parts';
import type { KindProps } from '../types';

const SIGNS = { 良: 'ok', 注意: 'ng', 不良: 'bad' } as const;

/** 点検・検査・見回り */
export function Inspect({ b, a, d }: KindProps<'inspect'>) {
  const cur = d ? a : b, count = (k: string) => cur.items.filter((i) => i.result === k).length;
  return (
    <div className="k-ins">
      <div className="cap"><b data-f="対象">{cur.target}</b><span className="ct" data-f="数">{(['良', '注意', '不良'] as const).filter(count).map((k) => <i key={k} className={k === '良' ? undefined : 'warn'}>{k} {count(k)}</i>)}</span></div>
      {pair(b.items, a.items, (r) => r.name, d).map((r) => {
        const q = r.it, x = q.result !== '良';
        return (
          <Row key={r.k} r={r} className={x ? 'x' : ''}>
            <b className="nm" data-f={`名${r.k}`}>{q.name}</b>
            <Val k={`値${r.k}`} was={r.b?.value} now={r.a?.value} d={d} />
            <span className={cls('mk rs', x && 'warn')} data-f={`印${r.k}`}><Sign is={SIGNS[q.result]} />{q.result}</span>
          </Row>
        );
      })}
    </div>
  );
}
