import { Sign, cls } from '../parts';
import { num } from '../text';
import { Cap, day, type BuiltProps } from './shared';

const TODAY = 31;
/** due は 3 月 1 日から数えた日（41 = 4 月 10 日） */
export const INVOICES = ([
  ['2101', 'A商店', 385000, 25], ['2102', 'B工業', 1254000, 25], ['2103', 'C食品', 264000, 31], ['2104', 'D製作所', 473000, 31], ['2105', 'E設備', 682000, 31],
  ['2106', 'F不動産', 2200000, 31], ['2107', 'G運輸', 918500, 31], ['2098', 'H商会', 357500, 20], ['2108', 'I医院', 1595000, 31], ['2109', 'J建設', 3080000, 41],
] as const).map(([no, name, amount, due]) => ({ no, name, amount, due }));

/** to: 結び付く請求の位置 / fee: 引かれた振込手数料 */
interface Deposit { date: number; name: string; amount: number; to: number; fee?: number }
export const READ: Deposit[] = [
  { date: 24, name: 'カ）エーシヨウテン', amount: 385000, to: 0 }, { date: 25, name: 'ビーコウギヨウ（カ', amount: 1254000, to: 1 },
  { date: 29, name: 'カ）デイーセイサクシヨ', amount: 472340, to: 3, fee: 660 }, { date: 30, name: 'シーシヨクヒン（カ', amount: 264000, to: 2 },
];
const ARRIVED: Deposit[] = [{ date: 31, name: 'カ）エフフドウサン', amount: 2200000, to: 5 }, { date: 31, name: 'イーセツビ（カ', amount: 682000, to: 4 }, { date: 31, name: 'ジーウンユ（カ', amount: 918500, to: 6 }];
const total = (list: typeof INVOICES) => num(list.reduce((a, v) => a + v.amount, 0));

/** 線の両端は、左右の表の行の中心（行の高さを 1 とする） */
const link = (from: number, to: number) => `M0 ${from + 0.5}C.5 ${from + 0.5} .5 ${to + 0.5} 1 ${to + 0.5}`;
const ends = (from: number, to: number) => `M0 ${from + 0.5}h0M1 ${to + 0.5}h0`;

function State({ paid, due }: { paid: boolean; due: number }) {
  if (paid) return <span className="mk i2"><Sign is="ok" />入金済み</span>;
  if (due < TODAY) return <span className="mk warn"><Sign is="ng" />{TODAY - due}日すぎ</span>;
  return due === TODAY ? <span className="mk"><Sign is="wait" />今日まで</span> : <span className="mk i2">期日の前</span>;
}

/** 請求・入金。入金の明細を取り込むと、請求と線で結ばれ、まだの相手だけが残る */
export function Billing({ d, m }: BuiltProps) {
  const deposits = d ? [...READ, ...ARRIVED] : READ, paid = new Set(deposits.map((q) => q.to)), rest = INVOICES.filter((_, i) => !paid.has(i)), fresh = (i: number) => d && ARRIVED.some((q) => q.to === i);
  const act = d ? <p className="bill__done"><b>まだの相手は{rest.length}件</b><span>{paid.size}件は<wbr />請求と結び付きました</span></p> : <p className="bill__slot">3/31の明細が<wbr />{ARRIVED.length}件届いています</p>;
  const rowOf = (i: number) => ({ 'data-r': true, 'data-paid': paid.has(i) || undefined, className: fresh(i) ? 'hit' : undefined });
  return (
    <>
      <Cap title="3月の請求と入金"><span>請求 <b>{total(INVOICES)}円</b></span><span>まだ <b>{total(rest)}円</b></span></Cap>
      {m ? (
        <div className="bill">
          {act}
          <table className="bill__out">
            <thead><tr><th>相手</th><th className="num">請求額 円</th><th>今日 3/31</th></tr></thead>
            <tbody>{INVOICES.map((v, i) => <tr key={v.no} {...rowOf(i)}><td>{v.name}</td><td className="num">{num(v.amount)}</td><td><State paid={paid.has(i)} due={v.due} /></td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div className="bill">
          <section className="bill__in">
            <h4>入金の明細<span>{deposits.length}件</span></h4>
            <table>
              <thead><tr><th>日付</th><th>振込名義</th><th className="num">金額 円</th></tr></thead>
              <tbody>{deposits.map((q, i) => <tr key={q.name} data-r data-f={`入${i}`} className={i >= READ.length ? 'hit' : undefined}><td>{day(3, q.date)}</td><td>{q.name}</td><td className="num">{num(q.amount)}{q.fee && <small>手数料 {q.fee}</small>}</td></tr>)}</tbody>
            </table>
            {act}
          </section>
          <div className="bill__links" aria-hidden="true">
            <svg viewBox={`0 0 1 ${INVOICES.length}`} preserveAspectRatio="none">
              {deposits.map((q, row) => <g key={q.name} className={cls(row >= READ.length && 'new-line')}><path d={link(row, q.to)} /><path d={ends(row, q.to)} /></g>)}
            </svg>
          </div>
          <section className="bill__out">
            <h4>請求<span>{INVOICES.length}件のうち入金済み {paid.size}件</span></h4>
            <table>
              <thead><tr><th>番号</th><th>相手</th><th className="num">請求額 円</th><th>期日</th><th>今日 3/31</th></tr></thead>
              <tbody>{INVOICES.map((v, i) => <tr key={v.no} {...rowOf(i)}><td>{v.no}</td><td>{v.name}</td><td className="num">{num(v.amount)}</td><td>{day(3, v.due)}</td><td><State paid={paid.has(i)} due={v.due} /></td></tr>)}</tbody>
            </table>
          </section>
        </div>
      )}
    </>
  );
}
