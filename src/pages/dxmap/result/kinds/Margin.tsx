import { Row, Val, pair, pc, same } from '../parts';
import type { KindProps, MockData } from '../types';

type Item = MockData['margin']['rows'][number];
const spent = (r: Item) => r.costs.reduce((x, y) => x + y, 0), rest = (r: Item) => Math.round((r.sales - spent(r)) * 100) / 100;

/** 1 件ごとのもうけ。棒の全体が売上で、費用の後に残った分がもうけ */
export function Margin({ b, a, d }: KindProps<'margin'>) {
  const all = [...b.rows, ...a.rows], max = Math.max(...all.map((r) => Math.max(r.sales, spent(r)))), W = (v: number) => pc((v / max) * 100);
  return (
    <div className="k-mg">
      <div className="hd">
        <span>単位 {b.unit}</span><span className="num">売上</span>
        <span className="lg">{b.parts.map((p, i) => <span key={p} className={`kp p${i}`}>{p}</span>)}<span className="kp left">残り</span>{all.some((r) => rest(r) < 0) && <span className="kp over">赤字</span>}</span>
        <span className="num">残り</span>
      </div>
      {pair(b.rows, a.rows, (r) => r.name, d).map((r) => {
        const q = r.it, l = rest(q), at = q.costs.map((_, i) => Math.min(q.sales, q.costs.slice(0, i).reduce((x, y) => x + y, 0))), will = !d && !!r.a && !same(r.b, r.a);
        return (
          <Row key={r.k} r={r} className={l < 0 ? 'x' : will ? 'pick' : ''}>
            <div className="n"><b className="nm" data-f={`名${r.k}`}>{q.name}</b>{(q.note || r.b?.note) && <Val k={`記${r.k}`} was={r.b?.note ?? ''} now={r.a?.note ?? ''} d={d} className="nt" />}</div>
            <span className="num sl"><small className="mo">売上</small><Val k={`売${r.k}`} was={r.b?.sales} now={r.a?.sales} d={d} /></span>
            <span className="bx" aria-hidden="true">
              {q.costs.map((v, i) => <i key={i} className={`p${i}`} data-fs={`費${i}${r.k}`} style={{ left: W(at[i]), width: W(Math.min(at[i] + v, q.sales) - at[i]) }} />)}
              {/* 残りがごく少ないときも、見える幅にする */}
              <i className="left" data-fs={`残${r.k}`} style={l > 0 && l / max < 0.012 ? { right: `calc(100% - ${W(q.sales)})`, width: 'calc(var(--u) * 6)' } : { left: W(Math.min(spent(q), q.sales)), width: W(Math.max(0, l)) }} />
              <i className="over" data-fs={`赤${r.k}`} style={{ left: W(q.sales), width: W(Math.max(0, -l)) }} />
              {r.hit && r.b && r.b.sales !== q.sales && <em style={{ left: W(r.b.sales) }} />}
              <u data-f={`線${r.k}`} style={{ left: W(q.sales) }} />
            </span>
            <span className="num lf"><Val k={`残り${r.k}`} was={r.b && rest(r.b)} now={r.a && rest(r.a)} d={d} /><small data-f={`率${r.k}`}>{l < 0 ? '赤字' : q.sales ? `${((l / q.sales) * 100).toFixed(1)}%` : ''}</small></span>
          </Row>
        );
      })}
    </div>
  );
}
