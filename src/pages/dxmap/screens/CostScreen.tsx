import { useState } from 'react';
import { GoButton, ScreenFrame, num, pct } from './ScreenFrame';

/** 金額は万円。used: 使った原価 / rest: これからの見込み。最終の見込み = used + rest */
interface Row { name: string; budget: number; used: number; rest: number }
/** progress: 工事の進み（%）。A現場は、工程表（ScheduleScreen）の進みを日数で重み付けした平均 / price: 請負金額 / budget: 実行予算 */
const SITES: (Row & { progress: number; price: number })[] = [
  { name: 'A現場 外壁の改修', progress: 49, price: 1860, budget: 1488, used: 742, rest: 738 },
  { name: 'B商店 店舗の改装', progress: 86, price: 920, budget: 745, used: 610, rest: 128 },
  { name: 'C倉庫 新築', progress: 61, price: 8640, budget: 7430, used: 4915, rest: 2560 },
  { name: 'D工場 床の補修', progress: 100, price: 640, budget: 512, used: 505, rest: 0 },
  { name: 'E住宅 増築', progress: 34, price: 1380, budget: 1145, used: 386, rest: 772 },
  { name: 'F事務所 空調の入替', progress: 90, price: 1120, budget: 930, used: 905, rest: 92 },
  { name: 'G駐車場 舗装', progress: 18, price: 760, budget: 620, used: 130, rest: 490 },
];
/** F事務所の内訳。足すと SITES の行と同じになる */
const DETAIL: Row[] = [
  { name: '材料費', budget: 420, used: 455, rest: 0 }, { name: '労務費', budget: 180, used: 186, rest: 10 },
  { name: '外注費', budget: 250, used: 182, rest: 80 }, { name: '経費', budget: 80, used: 82, rest: 2 },
];
/** 請求書が届いた現場と費目。INVOICE: 請求額 / PLANNED: これからの見込みに入れていた額 */
const SITE = 5, ITEM = 2, INVOICE = 236, PLANNED = 80;

/** 請求書を入れると、使った原価が増え、その分の見込みが減る */
const enter = <T extends Row>(rows: T[], at: number, entered: boolean) => rows.map((r, i) => (entered && i === at ? { ...r, used: r.used + INVOICE, rest: r.rest - PLANNED } : r));
const sum = (rows: Row[], key: 'budget' | 'used' | 'rest') => rows.reduce((a, r) => a + r[key], 0);

/** 予算（縦の線）に対する、使った原価とこれからの見込み。予算を超えた分は注意の色 */
function Bar({ row: { budget, used, rest }, max }: { row: Omit<Row, 'name'>; /** 棒の右端が予算の何倍か */ max: number }) {
  const w = (v: number) => `${(v / budget / max) * 100}%`, inside = Math.min(used, budget), next = Math.max(0, Math.min(rest, budget - used));
  return (
    <span className="cost-bar" aria-hidden="true">
      <i style={{ width: w(inside) }} /><i style={{ left: w(inside), width: w(next) }} /><i style={{ left: w(budget), width: w(Math.max(0, used + rest - budget)) }} /><i style={{ left: w(budget) }} />
    </span>
  );
}

/** 工事原価。届いた請求書を入れると、利益の見込みが変わり、赤字になりそうな現場がすぐ分かる */
export function CostScreen() {
  const [entered, setEntered] = useState(false);
  const sites = enter(SITES, SITE, entered).map((r) => ({ ...r, profit: r.price - r.used - r.rest })), detail = enter(DETAIL, ITEM, entered);
  const price = sites.reduce((a, r) => a + r.price, 0), profit = sites.reduce((a, r) => a + r.profit, 0), total = { budget: sum(sites, 'budget'), used: sum(sites, 'used'), rest: sum(sites, 'rest') };
  return (
    <ScreenFrame title="現場ごとの原価" meta={<><span>3/11時点</span><span>単位は万円</span></>}>
      <div className="cost">
        <table className="scr-table cost__table">
          <thead><tr><th>現場</th><th className="num">工事の進み</th><th className="num">請負金額</th><th className="num">実行予算</th><th className="num">使った原価</th><th className="num">これから</th><th>予算に対する最終の見込み</th><th className="num">見込み利益</th><th className="num">利益率</th></tr></thead>
          <tbody>
            {sites.map((r, i) => (
              <tr key={r.name} data-focus={i === SITE || undefined} data-warn={r.profit < 0 || undefined}>
                <td>{r.name}</td><td className="num">{r.progress}%</td><td className="num">{num(r.price)}</td><td className="num">{num(r.budget)}</td><td className="num">{num(r.used)}</td><td className="num">{num(r.rest)}</td>
                <td><Bar row={r} max={1.3} /></td><td className="num"><b>{num(r.profit)}</b></td><td className="num">{pct((r.profit / r.price) * 100)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>合計</td><td /><td className="num">{num(price)}</td><td className="num">{num(total.budget)}</td><td className="num">{num(total.used)}</td><td className="num">{num(total.rest)}</td>
              <td><Bar row={total} max={1.3} /></td><td className="num">{num(profit)}</td><td className="num">{pct((profit / price) * 100)}</td>
            </tr>
          </tfoot>
        </table>
        <section className="cost__invoice">
          <h4>{entered ? '原価に入れた請求書' : '届いた請求書'}</h4>
          <dl>
            <div><dt>F事務所</dt><dd>配管の追加工事（外注費）</dd><dd className="num">{INVOICE}</dd></div>
            <div><dt>予定</dt><dd>これからの見込みに入れていた額</dd><dd className="num">{PLANNED}</dd></div>
            <div><dt>差</dt><dd>見込みを超えた分</dd><dd className="num" data-warn>＋{INVOICE - PLANNED}</dd></div>
          </dl>
          <div role="status">
            {entered ? <strong data-warn>このままだと{num(-sites[SITE].profit)}万円の赤字</strong> : <span>利益の見込み <b>{num(sites[SITE].profit)}</b></span>}
            <GoButton done={entered} width={132} onClick={() => setEntered(!entered)}>原価に入れる</GoButton>
          </div>
        </section>
        <section className="cost__detail">
          <h4>F事務所の内訳</h4>
          <p className="cost__key" aria-hidden="true"><span>使った原価</span><span>これから</span><span>予算を超えた分</span><span>予算</span></p>
          <ul>
            {detail.map((d) => (
              <li key={d.name}><b>{d.name}</b><span><small>予算</small> {num(d.budget)}</span><Bar row={d} max={1.75} /><span data-warn={d.used + d.rest > d.budget * 1.1 || undefined}><small>見込み</small> <strong>{num(d.used + d.rest)}</strong></span></li>
            ))}
          </ul>
        </section>
      </div>
    </ScreenFrame>
  );
}
