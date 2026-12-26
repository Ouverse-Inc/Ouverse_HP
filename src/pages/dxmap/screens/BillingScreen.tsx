import { useState } from 'react';
import { ScreenFrame, jp, useSequence, yen } from './ScreenFrame';

const BILLS = [
  { to: '元請 A', amount: 1980000, due: '11/30', paid: true },
  { to: '元請 B', amount: 742500, due: '11/30', paid: true },
  { to: '管理会社 C', amount: 316800, due: '11/30', paid: false },
  { to: '元請 D', amount: 1210000, due: '11/30', paid: true },
  { to: '個人のお客様 E', amount: 165000, due: '11/30', paid: true },
];
const late = BILLS.find((b) => !b.paid)!;

/** 請求・入金。入金の明細を取り込むと請求書と結び付き、まだの相手だけが残る。続けて確認の文を作る */
export function BillingScreen() {
  const { done, run, reset } = useSequence(BILLS.length);
  const [letter, setLetter] = useState(false);
  const finished = done === BILLS.length;
  const left = BILLS.reduce((sum, b, i) => sum + (b.paid && i < done ? 0 : b.amount), 0);
  const action = finished
    ? <button type="button" onClick={() => { setLetter(false); reset(); }}>元に戻す</button>
    : <button type="button" onClick={run}>入金の明細を取り込む</button>;
  return (
    <ScreenFrame title="11 月の請求" action={action}>
      <table className="tbl">
        <thead><tr><th>請求先</th><th className="num">請求額</th><th>期日</th><th>入金</th></tr></thead>
        <tbody>
          {BILLS.map((b, i) => {
            const seen = i < done;
            return (
              <tr key={b.to} data-state={!seen ? undefined : b.paid ? 'ok' : 'check'}>
                <td>{b.to}</td><td className="num">{yen(b.amount)}</td><td>{b.due}</td>
                <td>{seen && !b.paid
                  ? <button type="button" className="scr-chip" data-tone="warn" aria-expanded={letter} onClick={() => setLetter(!letter)}>確認の文を作る</button>
                  : <span className="scr-chip" data-tone={seen ? 'ok' : undefined}>{seen ? '入金済み' : 'まだ'}</span>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {letter && finished && <p className="letter"><b>{late.to} 様への下書き</b>{jp(`11 月分のご請求 ${yen(late.amount)}`)}につきまして、まだご入金を確認できておりません。お手数ですが、ご確認をお願いいたします。</p>}
      <p className="scr__result" role="status" data-on={finished || undefined}>まだ入金の無い請求は、合計 <strong>{jp(yen(left))}</strong>です</p>
    </ScreenFrame>
  );
}
