import { num, yen } from '../screens/ScreenFrame';
import { compare } from './change';
import { Edit, MockFrame, Roll, rowMarks, useRun } from './parts';
import type { MockProps } from './types';

/** 書類の自動作成。開くと、紙の欄と明細が上から順に埋まり、最後に合計が出る。押すと、変わった欄・行・合計だけが替わる */
export function SheetMock(props: MockProps<'sheet'>) {
  const { mock } = props, next = props.after?.mock ?? mock, { fields, lines = [], total } = mock;
  const money = total !== undefined && lines.length > 0;
  const items = compare(fields, next.fields, (f) => f.label, { id: '欄 ' }), rows = compare(lines, next.lines ?? [], (l) => l.name, { id: '行 ' });
  const show = fields.length + lines.length + (money ? 1 : 0), at = fields.length;
  const run = useRun(props, { show, turns: [...(mock.doc === next.doc ? [] : ['題']), ...items.turns, ...rows.turns, ...(total === next.total ? [] : ['合計'])], ms: 1400 });
  const doc = run.hit('題') ? next.doc : mock.doc, sum = run.hit('合計') ? next.total : total, seen = (i: number) => run.full || i < run.shown || undefined;
  return (
    <MockFrame kind="sheet" screen={props} run={run} head={`${items.list(run).length} 項目${lines.length ? `・明細 ${rows.list(run).length} 行` : 'の書類'}`}
      before={`${mock.doc}は、まだ白紙です`}
      result={money ? `${fields.length} つの欄と明細 ${lines.length} 行が入り、合計は ${yen(total)}です` : `${mock.doc}の ${fields.length} つの欄が埋まりました`}>
      <div className="mk-sheet__paper" data-money={money || (sum !== undefined && !!next.lines?.length) || undefined}>
        <h3><span data-hit={run.hit('題') || undefined}>{doc}</span></h3>
        <dl>{items.list(run).map((row, i) => (
          <div key={row.key} {...rowMarks(row)}><dt>{row.it.label}</dt><dd data-on={seen(i)} data-hit={row.hit || undefined}><span><Edit was={row.was?.value} hit={row.hit} room={money ? 14 : 27}>{row.it.value}</Edit></span></dd></div>
        ))}</dl>
        {sum !== undefined && (money || !!next.lines?.length) && (
          <table>
            <thead><tr><th>品目</th><th>数</th><th>単価</th><th>金額</th></tr></thead>
            <tbody>{rows.list(run).map((row, i) => {
              const { was, it: l, hit } = row, cell = (k: 'qty' | 'price' | 'amount') => <td data-hit={(hit && !!was && was[k] !== l[k]) || undefined}><span><Edit was={was && num(was[k])} hit={hit} room={{ qty: 6, price: 8, amount: 13 }[k]}>{num(l[k])}</Edit></span></td>;
              return <tr key={row.key} {...rowMarks(row)} data-on={seen(at + i)}><td><span>{l.name}</span></td>{cell('qty')}{cell('price')}{cell('amount')}</tr>;
            })}</tbody>
            <tfoot><tr data-on={seen(show - 1)}><th colSpan={3}>合計</th><td data-hit={run.hit('合計') || undefined}><span><Roll>{sum}</Roll> 円</span></td></tr></tfoot>
          </table>
        )}
      </div>
    </MockFrame>
  );
}
