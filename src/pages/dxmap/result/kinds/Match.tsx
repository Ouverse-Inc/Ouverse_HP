import { Row, Sign, Val, pair } from '../parts';
import type { KindProps } from '../types';

/** 2 つの書類の突き合わせ。違う行は、押すと直した値か、返事待ちに変わる */
export function Match({ b, a, d }: KindProps<'match'>) {
  const cur = d ? a : b;
  return (
    <div className="k-match">
      <div className="hd"><span /><b data-f="左">{cur.left}</b><span /><b data-f="右">{cur.right}</b></div>
      {pair(b.rows, a.rows, (r) => r.item, d).map((r) => {
        const equal = String(r.it.left) === String(r.it.right), sign = equal ? 'ok' : r.it.state ?? 'ng';
        return (
          <Row key={r.k} r={r} className={sign === 'ng' ? 'x' : ''}>
            <b className="nm" data-f={`名${r.k}`}>{r.it.item}</b>
            <div className="p"><Val k={`左${r.k}`} was={r.b?.left} now={r.a?.left} d={d} /></div>
            <span className={`mid ${sign}`} data-f={`印${r.k}`}><Sign is={sign} /><span className="sr">{equal ? '同じ' : '違う'}</span></span>
            <div className="p"><Val k={`右${r.k}`} was={r.b?.right} now={r.a?.right} d={d} /></div>
          </Row>
        );
      })}
    </div>
  );
}
