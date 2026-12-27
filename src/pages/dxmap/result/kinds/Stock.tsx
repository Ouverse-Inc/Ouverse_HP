import { Row, Sign, Val, pair, pc } from '../parts';
import { num } from '../text';
import type { KindProps } from '../types';

/** 棒の長さ。最低の数を 40% の所に置く */
const width = (now: number, min: number) => pc(min > 0 ? Math.min(100, (now / min) * 40) : 100);

/** 在庫と期限 */
export function Stock({ b, a, d }: KindProps<'stock'>) {
  return (
    <div className="k-stock">
      <div className="hd"><span>品名</span><span>いつまで</span><span className="ln"><i>最低の数</i></span><span className="num">今ある数</span><span className="num">最低</span></div>
      {pair(b.rows, a.rows, (r) => r.name, d).map((r) => {
        const q = r.it, low = q.now < q.min;
        return (
          <Row key={r.k} r={r} className={low && !d ? 'x' : ''}>
            <b className="nm" data-f={`名${r.k}`}>{q.name}</b>
            <Val k={`期${r.k}`} was={r.b?.out} now={r.a?.out} d={d} className="out" />
            <span className="bx"><i className={low ? 'lo' : undefined} data-fs={`棒${r.k}`} style={{ width: width(q.now, q.min) }} /><u /></span>
            <span className="num q">{low && <Sign is="ng" />}<Val k={`数${r.k}`} was={r.b?.now} now={r.a?.now} d={d} /><small data-f={`単${r.k}`}>{q.unit}</small></span>
            <span className="num mn" data-f={`低${r.k}`}>{num(q.min)}</span>
          </Row>
        );
      })}
    </div>
  );
}
