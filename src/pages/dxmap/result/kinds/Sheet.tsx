import { Row, Val, cls, pair } from '../parts';
import type { KindProps } from '../types';

/** 書類を作る画面 */
export function Sheet({ b, a, d }: KindProps<'sheet'>) {
  const cur = d ? a : b, money = !!cur.lines?.length;
  return (
    <div className={cls('k-sh', money && 'mo')}>
      <div className="pg" data-fs="紙" />
      <h4 data-f="題">{cur.doc}</h4>
      <div className="fs">
        {pair(b.fields, a.fields, (f) => f.label, d).map((r) => <Row key={r.k} r={r}><span className="nm" data-f={`名${r.k}`}>{r.it.label}</span><Val k={`値${r.k}`} was={r.b?.value} now={r.a?.value} d={d} /></Row>)}
      </div>
      {money && (
        <div className="tb">
          <div className="hd"><span>品目</span><span className="num">数</span><span className="num">単価</span><span className="num">金額</span></div>
          {pair(b.lines ?? [], a.lines ?? [], (l) => l.name, d).map((r) => (
            <Row key={r.k} r={r}>
              <span className="nm" data-f={`品${r.k}`}>{r.it.name}</span>
              {(['qty', 'price', 'amount'] as const).map((k) => <span key={k} className="num"><Val k={k + r.k} was={r.b?.[k]} now={r.a?.[k]} d={d} /></span>)}
            </Row>
          ))}
          {cur.total !== undefined && <Row r={{ k: '合計', hit: d && b.total !== a.total }} className="sum"><span className="nm" data-f="合計">合計</span><span className="num"><Val k="計" was={b.total} now={a.total} d={d} /><small data-f="円">円</small></span></Row>}
        </div>
      )}
    </div>
  );
}
