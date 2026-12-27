import { Fragment } from 'react';
import { Val, cls } from '../parts';
import { flow, num } from '../text';
import { Cap, pct, type BuiltProps } from './shared';

/** 金額は万円。used: 使った原価 / rest: これからの見込み。最終の見込み = used + rest */
interface Row { name: string; budget: number; used: number; rest: number }
/** progress: 工事の進み（%）。A現場は、工程表（Schedule.tsx）の進みを日数で重み付けした平均 / price: 請負金額 / budget: 実行予算 */
interface Site extends Row { progress: number; price: number }
const SITES: Site[] = [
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
const enter = <T extends Row>(rows: T[], at: number): T[] => rows.map((r, i) => (i === at ? { ...r, used: r.used + INVOICE, rest: r.rest - PLANNED } : r));
const profitOf = (r: { price: number; used: number; rest: number }) => r.price - r.used - r.rest;
const totalOf = (rows: Site[]) => { const sum = (key: 'price' | 'budget' | 'used' | 'rest') => rows.reduce((a, r) => a + r[key], 0); return { price: sum('price'), budget: sum('budget'), used: sum('used'), rest: sum('rest') }; };
export const SITES_AFTER = enter(SITES, SITE);
const DETAIL_AFTER = enter(DETAIL, ITEM);

/** 予算（縦の線）に対する、使った原価とこれからの見込み。予算を超えた分は注意の色。max は、棒の右端が予算の何倍か */
function Bar({ k, row: { budget, used, rest }, max }: { k: string; row: Omit<Row, 'name'>; max: number }) {
  const w = (v: number) => `${(v / budget / max) * 100}%`, inside = Math.min(used, budget), next = Math.max(0, Math.min(rest, budget - used));
  return (
    <span className="cost__bar" aria-hidden="true">
      <i data-fs={`済${k}`} style={{ width: w(inside) }} /><i data-fs={`見${k}`} style={{ left: w(inside), width: w(next) }} /><i data-fs={`超${k}`} style={{ left: w(budget), width: w(Math.max(0, used + rest - budget)) }} /><i style={{ left: w(budget) }} />
    </span>
  );
}

/** 工事原価。届いた請求書を入れると利益の見込みが変わり、赤字になりそうな現場がすぐ分かる */
export function Cost({ d, m }: BuiltProps) {
  const sites = d ? SITES_AFTER : SITES, total = totalOf(sites), detail = d ? DETAIL_AFTER : DETAIL;
  return (
    <>
      <Cap title="現場ごとの原価"><span>3/11 時点</span><span>単位は万円</span></Cap>
      <div className="cost">
        <table className="cost__table">
          <thead><tr><th>現場</th>{!m && <><th className="num">工事の進み</th><th className="num">請負金額</th><th className="num">実行予算</th><th className="num">使った原価</th><th className="num">これから</th><th className="cost__wide">予算に対する最終の見込み</th></>}<th className="num">見込み利益</th><th className="num">利益率</th></tr></thead>
          <tbody>
            {sites.map((r, i) => {
              const was = SITES[i], now = SITES_AFTER[i], profit = profitOf(r), minus = profit < 0;
              return (
                <tr key={r.name} data-r data-focus={i === SITE || undefined} className={d && i === SITE ? 'hit' : undefined}>
                  <td>{r.name}</td>
                  {!m && <><td className="num">{r.progress}%</td><td className="num">{num(r.price)}</td><td className="num">{num(r.budget)}</td><td className="num"><Val k={`使${i}`} was={was.used} now={now.used} d={d} /></td><td className="num"><Val k={`残${i}`} was={was.rest} now={now.rest} d={d} /></td><td className="cost__wide"><Bar k={String(i)} row={r} max={1.3} /></td></>}
                  <td className={cls('num big', minus && 'warn')}><Val k={`利${i}`} was={profitOf(was)} now={profitOf(now)} d={d} /></td><td className={cls('num', minus && 'warn', !m && minus && 'big')}>{pct((profit / r.price) * 100)}</td>
                </tr>
              );
            })}
            <tr data-r className={cls('sum', d && 'hit')}>
              <td>合計</td>{!m && <><td /><td className="num">{num(total.price)}</td><td className="num">{num(total.budget)}</td><td className="num">{num(total.used)}</td><td className="num">{num(total.rest)}</td><td className="cost__wide"><Bar k="計" row={total} max={1.3} /></td></>}<td className="num">{num(profitOf(total))}</td><td className="num">{pct((profitOf(total) / total.price) * 100)}</td>
            </tr>
          </tbody>
        </table>
        <div className="cost__low">
          <section className="cost__invoice">
            <h4>F事務所に{d ? '入れた請求書' : '届いた請求書'}</h4>
            <div>{([['配管の追加工事（外注費）', INVOICE], ['見込みに入れていた額', PLANNED]] as const).map(([name, amount]) => <Fragment key={name}><span>{flow(name)}</span><b className="num">{amount}</b></Fragment>)}<span>見込みを超えた分</span><b className="num warn">＋{INVOICE - PLANNED}</b></div>
          </section>
          <section className="cost__detail">
            <h4>F事務所の内訳</h4>
            <p className="cost__key" aria-hidden="true"><span>使った原価</span><span>これから</span><span>予算を超えた分</span><span>予算</span></p>
            <ul>
              {detail.map((r, i) => <li key={r.name} data-r className={d && i === ITEM ? 'hit' : undefined}><b>{r.name}</b><span className="num"><small>予算</small> {num(r.budget)}</span><Bar k={r.name} row={r} max={1.75} /><span className="num"><small>見込み</small> <strong className={r.used + r.rest > r.budget * 1.1 ? 'warn' : undefined}>{num(r.used + r.rest)}</strong></span></li>)}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
