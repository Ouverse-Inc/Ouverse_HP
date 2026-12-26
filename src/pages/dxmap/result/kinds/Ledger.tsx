import type { CSSProperties } from 'react';
import { Row, Sign, Val, cls, pair, type Pair } from '../parts';
import { em, flow } from '../text';
import type { KindProps } from '../types';

/** 一覧と状態 */
export function Ledger({ b, a, d, m }: KindProps<'ledger'>) {
  const cur = d ? a : b, state = cur.stateCol, first = state ? 0 : 1, list = pair(b.rows, a.rows, (r) => r[first], d), all = [...b.rows, ...a.rows];
  const number = (i: number) => i !== first && all.every((r) => /^[+\-−–¥約]?[\d,.]+\s?\D{0,3}$/.test(r[i] ?? ''));
  /** 押すと変わる行。押す前に、目を向ける行として印を付ける */
  const will = (r: Pair<string[]>) => !d && !!r.a && r.b?.join('\n') !== r.a.join('\n');
  const Mark = ({ r, className }: { r: Pair<string[]>; className?: string }) => {
    const sign = cur.marks[r.at];
    return <span className={cls('mk', className, sign === 'ng' && 'warn')}><Sign is={sign} /><Val k={`状${r.k}`} was={r.b?.[state]} now={r.a?.[state]} d={d} /></span>;
  };
  if (m) return (
    <div className="k-led">
      {list.map((r) => (
        <Row key={r.k} r={r} className={will(r) ? 'x' : ''}>
          <div className="t"><b className="nm">{r.it[first]}</b><Mark r={r} /></div>
          {cur.cols.map((h, i) => i !== first && i !== state && <p key={i}><small>{flow(h)}</small><Val k={i + r.k} was={r.b?.[i]} now={r.a?.[i]} d={d} /></p>)}
        </Row>
      ))}
    </div>
  );
  const widths = cur.cols.map((h, i) => Math.max(em(h) * 0.93, ...all.map((r) => em(r[i] ?? '') + (i === state ? 1.6 : 0))));
  return (
    <div className="k-led" style={{ '--c': widths.map((x) => `minmax(max-content,${x.toFixed(1)}fr)`).join(' ') } as CSSProperties}>
      <div className="hd">{cur.cols.map((h, i) => <span key={i} className={number(i) ? 'num' : undefined} data-f={`見${i}`}>{h}</span>)}</div>
      {list.map((r) => (
        <Row key={r.k} r={r} className={will(r) ? 'x' : ''}>
          {cur.cols.map((_, i) => (i === state ? <Mark key={i} r={r} className="st" /> : <span key={i} className={cls(number(i) && 'num', i === first && 'nm') || undefined}><Val k={i + r.k} was={r.b?.[i]} now={r.a?.[i]} d={d} /></span>))}
        </Row>
      ))}
    </div>
  );
}
