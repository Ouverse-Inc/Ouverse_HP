import { Row, Val, pair } from '../parts';
import type { KindProps } from '../types';

/** 1 人・1 台・1 件の記録の積み重ね */
export function Timeline({ b, a, d }: KindProps<'timeline'>) {
  const list = pair(b.events, a.events, (e) => e.title, d);
  return (
    <div className="k-tl">
      <div className="cap"><b data-f="題">{(d ? a : b).subject}</b><span className="i2" data-f="件">記録 {list.length}件</span></div>
      <div className="ev">
        {list.map((r) => <Row key={r.k} r={r}><time data-f={`日${r.k}`}>{r.it.date}</time><i className="dot" data-f={`丸${r.k}`} /><b className="nm" data-f={`名${r.k}`}>{r.it.title}</b><Val k={`記${r.k}`} was={r.b?.detail} now={r.a?.detail} d={d} free /></Row>)}
      </div>
    </div>
  );
}
