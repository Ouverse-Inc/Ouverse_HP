import { yen } from '../screens/ScreenFrame';
import { MockFrame, num, useRun } from './parts';
import type { MockProps } from './types';

/** 書類の自動作成。押すと、紙の欄と明細が上から順に埋まり、最後に合計が出る */
export function SheetMock({ title, touch, mock: { doc, fields, lines = [], total } }: MockProps<'sheet'>) {
  const money = total !== undefined && lines.length > 0;
  const run = useRun(fields.length + lines.length + (money ? 1 : 0), 1400);
  const at = fields.length;
  return (
    <MockFrame kind="sheet" title={title} touch={touch} run={run}
      before={`${doc}は、まだ白紙です`}
      after={money ? `${fields.length} つの欄と明細 ${lines.length} 行が入り、合計は ${yen(total)}です` : `${doc}の ${fields.length} つの欄が埋まりました`}>
      <div className="mk-sheet__paper" data-money={money || undefined}>
        <h3>{doc}</h3>
        <dl>{fields.map((f, i) => <div key={i}><dt>{f.label}</dt><dd data-on={i < run.done || undefined}><span>{f.value}</span></dd></div>)}</dl>
        {money && (
          <table>
            <thead><tr><th>品目</th><th>数</th><th>単価</th><th>金額</th></tr></thead>
            <tbody>{lines.map((l, i) => <tr key={i} data-on={at + i < run.done || undefined}><td><span>{l.name}</span></td><td><span>{num(l.qty)}</span></td><td><span>{num(l.price)}</span></td><td><span>{num(l.amount)}</span></td></tr>)}</tbody>
            <tfoot><tr data-on={run.end || undefined}><th colSpan={3}>合計</th><td><span>{yen(total)}</span></td></tr></tfoot>
          </table>
        )}
      </div>
    </MockFrame>
  );
}
