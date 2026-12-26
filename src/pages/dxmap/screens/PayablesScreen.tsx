import { useState } from 'react';
import { ScreenFrame, jp, useSequence, yen } from './ScreenFrame';

const BILLS = [
  { from: '資材の仕入先 A', bill: 385000, order: 385000 },
  { from: '塗装の外注先 B', bill: 640000, order: 640000 },
  { from: '重機のリース先 C', bill: 143000, order: 121000 },
  { from: '電気の外注先 D', bill: 297000, order: 297000 },
  { from: '産廃の処理先 E', bill: 88000, order: 88000 },
];
const same = BILLS.filter((b) => b.bill === b.order);
const total = same.reduce((sum, b) => sum + b.bill, 0);

/** 請求書の照合と支払。照合すると金額の合うものが済み、違うものだけが残る。続けて支払の予定に入れる */
export function PayablesScreen() {
  const { done, run, reset } = useSequence(BILLS.length);
  const [planned, setPlanned] = useState(false);
  const checked = done === BILLS.length;
  const action = planned
    ? <button type="button" onClick={() => { setPlanned(false); reset(); }}>元に戻す</button>
    : checked
      ? <button type="button" onClick={() => setPlanned(true)}>合った {same.length} 件を支払の予定に入れる</button>
      : <button type="button" onClick={run}>発注書と照合する</button>;
  return (
    <ScreenFrame title="今月届いた請求書" action={action}>
      <table className="tbl">
        <thead><tr><th>請求元</th><th className="num">請求書</th><th className="num">発注書</th><th>結果</th></tr></thead>
        <tbody>
          {BILLS.map((b, i) => {
            const ok = b.bill === b.order, seen = i < done;
            return (
              <tr key={b.from} data-state={!seen ? undefined : ok ? 'ok' : 'check'}>
                <td>{b.from}</td><td className="num">{yen(b.bill)}</td><td className="num">{yen(b.order)}</td>
                <td><span className="scr-chip" data-tone={!seen ? undefined : ok ? 'ok' : 'warn'}>{!seen ? 'まだ' : !ok ? `${yen(b.bill - b.order)}多い` : planned ? '月末に支払' : '一致'}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="scr__result" role="status" data-on={checked || undefined}>
        {jp(planned ? `月末の支払は ${same.length} 件、合計 ${yen(total)}です` : checked ? '確かめるのは、金額の違う 1 件だけです' : `${BILLS.length} 件の請求書が、照合を待っています`)}
      </p>
    </ScreenFrame>
  );
}
