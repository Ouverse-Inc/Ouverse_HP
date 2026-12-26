import { useState } from 'react';
import { GoButton, ScreenFrame, day, num } from './ScreenFrame';
import { State } from './marks';

const TODAY = 31;
/** due は 3 月 1 日から数えた日（41 = 4 月 10 日） */
const INVOICES = ([
  ['2101', 'A商店', 385000, 25], ['2102', 'B工業', 1254000, 25], ['2103', 'C食品', 264000, 31], ['2104', 'D製作所', 473000, 31], ['2105', 'E設備', 682000, 31],
  ['2106', 'F不動産', 2200000, 31], ['2107', 'G運輸', 918500, 31], ['2098', 'H商会', 357500, 20], ['2108', 'I医院', 1595000, 31], ['2109', 'J建設', 3080000, 41],
] as const).map(([no, name, amount, due]) => ({ no, name, amount, due }));

/** to: 結び付く請求の位置 / fee: 引かれた振込手数料 */
interface Deposit { date: number; name: string; amount: number; to: number; fee?: number }
const READ: Deposit[] = [
  { date: 24, name: 'カ）エーシヨウテン', amount: 385000, to: 0 }, { date: 25, name: 'ビーコウギヨウ（カ', amount: 1254000, to: 1 },
  { date: 29, name: 'カ）デイーセイサクシヨ', amount: 472340, to: 3, fee: 660 }, { date: 30, name: 'シーシヨクヒン（カ', amount: 264000, to: 2 },
];
const ARRIVED: Deposit[] = [{ date: 31, name: 'カ）エフフドウサン', amount: 2200000, to: 5 }, { date: 31, name: 'イーセツビ（カ', amount: 682000, to: 4 }, { date: 31, name: 'ジーウンユ（カ', amount: 918500, to: 6 }];
const total = (list: typeof INVOICES) => list.reduce((a, v) => a + v.amount, 0);

/** 線の両端は、左右の表の行の中心（行の高さを 1 とする） */
const link = (from: number, to: number) => `M0 ${from + 0.5}C.5 ${from + 0.5} .5 ${to + 0.5} 1 ${to + 0.5}`;
const ends = (from: number, to: number) => `M0 ${from + 0.5}h0M1 ${to + 0.5}h0`;

/** 請求・入金。入金の明細を取り込むと、請求と線で結ばれ、まだの相手だけが残る */
export function BillingScreen() {
  const [read, setRead] = useState(false);
  const deposits = read ? [...READ, ...ARRIVED] : READ, paid = new Set(deposits.map((d) => d.to)), rest = INVOICES.filter((_, i) => !paid.has(i));
  const state = (due: number) => (due < TODAY ? <State is="ng" tone="warn">{TODAY - due}日すぎ</State> : due === TODAY ? <State is="wait" tone="now">今日まで</State> : <State>期日の前</State>);
  return (
    <ScreenFrame title="3月の請求と入金" meta={<><span>請求 <b>{num(total(INVOICES))}円</b></span><span>まだ <b>{num(total(rest))}円</b></span></>}>
      <div className="bill">
        <section className="bill__in">
          <h4>入金の明細<span>{deposits.length}件</span></h4>
          <table className="scr-table">
            <thead><tr><th>日付</th><th>振込名義</th><th className="num">金額 円</th></tr></thead>
            <tbody>{deposits.map((d, i) => <tr key={d.name} data-new={i >= READ.length || undefined}><td>{day(3, d.date)}</td><td>{d.name}</td><td className="num">{num(d.amount)}{d.fee && <small>手数料 {d.fee}</small>}</td></tr>)}</tbody>
          </table>
          <div className="bill__act" data-on={read || undefined} role="status">
            {read ? <p><b>まだの相手は{rest.length}件</b>{paid.size}件は請求と結び付きました</p> : <p>3/31の明細が{ARRIVED.length}件届いています</p>}
            <GoButton done={read} width={read ? 116 : 190} onClick={() => setRead(!read)}>明細を取り込む</GoButton>
          </div>
        </section>
        <div className="bill__links" aria-hidden="true">
          {[READ, read ? ARRIVED : []].map((list, group) => (
            <svg key={group + String(read)} viewBox={`0 0 1 ${INVOICES.length}`} preserveAspectRatio="none" data-new={group > 0 || undefined}>
              {list.map((d, i) => { const row = i + group * READ.length; return <g key={d.name}><path d={link(row, d.to)} /><path d={ends(row, d.to)} /></g>; })}
            </svg>
          ))}
        </div>
        <section className="bill__out">
          <h4>請求<span>{INVOICES.length}件のうち入金済み {paid.size}件</span></h4>
          <table className="scr-table">
            <thead><tr><th>番号</th><th>相手</th><th className="num">請求額 円</th><th>期日</th><th>今日 3/31</th></tr></thead>
            <tbody>{INVOICES.map((v, i) => <tr key={v.no} data-paid={paid.has(i) || undefined}><td>{v.no}</td><td>{v.name}</td><td className="num">{num(v.amount)}</td><td>{day(3, v.due)}</td><td>{paid.has(i) ? <State is="ok">入金済み</State> : state(v.due)}</td></tr>)}</tbody>
          </table>
        </section>
      </div>
    </ScreenFrame>
  );
}
