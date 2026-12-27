import { Sign, cls } from '../parts';
import { num } from '../text';
import { Cap, type BuiltProps } from './shared';

const TAX = 0.1;
/** 品名, 単位, 発注の数量, 請求の数量, 単価 */
export const LINES = ([['外壁パネル', '枚', 40, 48, 3850], ['胴縁', '本', 120, 120, 420], ['防水シート', '巻', 6, 6, 5200], ['シーリング材', '本', 30, 30, 780], ['水切り', '本', 14, 14, 1650], ['運搬費', '式', 1, 1, 12000]] as const)
  .map(([name, unit, ordered, billed, price]) => ({ name, unit, ordered: ordered as number, billed: billed as number, price }));
type Side = 'ordered' | 'billed';
const WRONG = LINES[0], TITLE: Record<Side, string> = { ordered: '発注書', billed: '請求書' };
function totals(side: Side) {
  const net = LINES.reduce((a, l) => a + l[side] * l.price, 0), tax = Math.floor(net * TAX);
  return { net, tax, all: net + tax };
}
const ORDERED = totals('ordered'), BILLED = totals('billed');
/** 発注書と違う 2 件。over は、多く請求された額 */
const DIFFS = [{ name: 'A建材', billed: BILLED.all, over: BILLED.all - ORDERED.all }, { name: 'B鋼材', billed: 460460, over: 10560 }];
const MATCHED: [name: string, amount: number][] = [['C塗料店', 148500], ['D電材', 96800], ['E重機', 330000], ['F足場', 528000], ['G設備', 214500], ['H運送', 71500], ['I産業', 181500], ['J硝子', 264000], ['K木材', 402600], ['L金物', 58300]];
const MATCHED_ALL = num(MATCHED.reduce((a, r) => a + r[1], 0));

/** 請求書の照合。発注書と請求書を同じ行の高さで並べ、違う行だけに色を付ける。狭い画面では、違う行だけを出す */
export function Payables({ d, m, tel }: BuiltProps) {
  const list = (
    <>
      <h4><b>違うもの {DIFFS.length}件</b><span>請求額 円</span></h4>
      {DIFFS.map((r, i) => <div key={r.name} data-r className={cls('pay__pick', i === 0 && 'on', d && i === 0 && 'hit')}><b>{r.name}</b><span className="num">{num(r.billed)}</span><span className="mk warn">{d && i === 0 ? <><Sign is="wait" />取引先に確かめ中</> : <><Sign is="ng" />{num(r.over)}円 多い</>}</span></div>)}
    </>
  );
  return (
    <>
      <Cap title="3月に届いた請求書"><span><b>{DIFFS.length + MATCHED.length}件</b>のうち <b>{MATCHED.length}件</b>は<wbr />発注書と同じ</span></Cap>
      {m ? (
        <div className="pay">
          <div className="pay__list">{list}</div>
          <div className="pay__diff">
            <h4>{DIFFS[0].name} {WRONG.name}</h4>
            <p>違う行だけを出しています</p>
            <table>
              <thead><tr><th>項目</th><th className="num">発注</th><th className="num">請求</th></tr></thead>
              <tbody>
                {([['数量', WRONG.ordered + WRONG.unit, WRONG.billed + WRONG.unit], ['単価', num(WRONG.price), num(WRONG.price)], ['金額', num(WRONG.ordered * WRONG.price), num(WRONG.billed * WRONG.price)], ['合計（税込）', num(ORDERED.all), num(BILLED.all)]] as const)
                  .map(([name, ordered, billed]) => <tr key={name}><td>{name}</td><td className="num">{ordered}</td><td className={cls('num', ordered !== billed && 'off')}>{billed}</td></tr>)}
              </tbody>
            </table>
          </div>
          <p className="pay__rest"><span>同じもの {MATCHED.length}件</span><span className="num">計 {MATCHED_ALL}円</span></p>
        </div>
      ) : (
        <div className="pay" data-one={tel || undefined}>
          {!tel && (
            <div className="pay__list">
              {list}
              <h4><b>同じもの {MATCHED.length}件</b><span>計 {MATCHED_ALL}</span></h4>
              <ul>{MATCHED.map(([name, amount]) => <li key={name}><Sign is="ok" /><span>{name}</span><span className="num">{num(amount)}</span></li>)}</ul>
            </div>
          )}
          <div className="pay__docs">
            <Page side="ordered" />
            <ul className="pay__spine" aria-label="行ごとの結果">{LINES.map((l) => <li key={l.name} data-off={l === WRONG || undefined}><Sign is={l === WRONG ? 'ng' : 'ok'} /><span className="sr">{l.name}は{l === WRONG ? '違う' : '同じ'}</span></li>)}</ul>
            <Page side="billed" />
          </div>
        </div>
      )}
    </>
  );
}

function Page({ side }: { side: Side }) {
  const { net, tax, all } = side === 'ordered' ? ORDERED : BILLED;
  return (
    <div className="pay__page" data-f={`紙${side}`}>
      <h4>{TITLE[side]}<span>{side === 'ordered' ? 'No. 0318' : DIFFS[0].name}</span></h4>
      <table>
        <thead><tr><th>品名</th><th className="num">数量</th><th className="num">単価</th><th className="num">金額</th></tr></thead>
        <tbody>{LINES.map((l) => { const off = l === WRONG; return <tr key={l.name} data-off={off || undefined}><td>{l.name}</td><td className={cls('num', off && 'off')}>{l[side]}<small>{l.unit}</small></td><td className="num">{num(l.price)}</td><td className={cls('num', off && 'off')}>{num(l[side] * l.price)}</td></tr>; })}</tbody>
        <tfoot>
          <tr><td colSpan={2}>小計</td><td colSpan={2} className="num">{num(net)}</td></tr>
          <tr><td colSpan={2}>消費税10%</td><td colSpan={2} className="num">{num(tax)}</td></tr>
          <tr><td colSpan={2}>合計</td><td colSpan={2} className="num">{num(all)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}
