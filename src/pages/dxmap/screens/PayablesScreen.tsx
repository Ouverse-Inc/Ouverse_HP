import { useState } from 'react';
import { Phrases } from '../../../components/legal/JpText';
import { GoButton, ScreenFrame, num, useWide } from './ScreenFrame';
import { Mark, State } from './marks';

const TAX = 0.1;
interface Line { name: string; unit: string; /** 数量と単価 */ ordered: [number, number]; billed: [number, number] }
const same = (name: string, unit: string, count: number, price: number): Line => ({ name, unit, ordered: [count, price], billed: [count, price] });
interface Doc { name: string; no: string; lines: Line[]; /** 発注書のほうが正しいと分かる、もう 1 つの書類 */ proof: string; ask: readonly string[] }
/** 発注書と違う 2 件 */
const DOCS: Doc[] = [
  {
    name: 'A建材', no: '0318', proof: '納品書も40枚', ask: ['外壁パネルが、', '発注と納品は40枚、', '請求は48枚です。'],
    lines: [{ name: '外壁パネル', unit: '枚', ordered: [40, 3850], billed: [48, 3850] }, same('胴縁', '本', 120, 420), same('防水シート', '巻', 6, 5200), same('シーリング材', '本', 30, 780), same('水切り', '本', 14, 1650), same('運搬費', '式', 1, 12000)],
  },
  {
    name: 'B鋼材', no: '0322', proof: '見積書も18,400円', ask: ['H形鋼の単価が、', '発注は18,400円、', '請求は19,200円です。'],
    lines: [{ name: 'H形鋼', unit: '本', ordered: [12, 18400], billed: [12, 19200] }, same('山形鋼', '本', 24, 3600), same('平鋼', '本', 32, 1050), same('高力ボルト', '本', 160, 95), same('切断加工', '式', 1, 38000), same('運搬費', '式', 1, 15000)],
  },
];
const MATCHED: [name: string, amount: number][] = [['C塗料店', 148500], ['D電材', 96800], ['E重機', 330000], ['F足場', 528000], ['G設備', 214500], ['H運送', 71500], ['I産業', 181500], ['J硝子', 264000], ['K木材', 402600], ['L金物', 58300]];

type Side = 'ordered' | 'billed';
const TITLE: Record<Side, string> = { ordered: '発注書', billed: '請求書' };
const differs = ({ ordered, billed }: Line) => ordered[0] !== billed[0] || ordered[1] !== billed[1];
function totals(doc: Doc, side: Side) {
  const net = doc.lines.reduce((a, l) => a + l[side][0] * l[side][1], 0), tax = Math.floor(net * TAX);
  return { net, tax, all: net + tax };
}
const over = (doc: Doc) => totals(doc, 'billed').all - totals(doc, 'ordered').all;

/** 請求書の照合。発注書と請求書を同じ行の高さで並べ、違う行だけに色を付ける。狭い画面では、違う行だけを出す */
export function PayablesScreen() {
  const wide = useWide();
  const [at, setAt] = useState(0);
  const [asked, setAsked] = useState<number[]>([]);
  const doc = DOCS[at], waiting = asked.includes(at);
  return (
    <ScreenFrame title="3月に届いた請求書" meta={<span><b>{DOCS.length + MATCHED.length}件</b>のうち <b>{MATCHED.length}件</b>は発注書と同じ</span>}>
      <div className="pay">
        <div className="pay__list">
          <h4><b>違うもの {DOCS.length}件</b><span>請求額 円</span></h4>
          {DOCS.map((d, i) => (
            <button key={d.no} type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
              <b>{d.name}</b><span>{num(totals(d, 'billed').all)}</span>
              {asked.includes(i) ? <State is="wait" tone="warn">取引先に確かめ中</State> : <State is="ng" tone="warn">{num(over(d))}円 多い</State>}
            </button>
          ))}
          <h4><b>同じもの {MATCHED.length}件</b><span>計 {num(MATCHED.reduce((a, m) => a + m[1], 0))}</span></h4>
          {wide && <ul>{MATCHED.map(([name, amount]) => <li key={name}><Mark is="ok" /><span>{name}</span><span>{num(amount)}</span></li>)}</ul>}
        </div>
        <div className="pay__main">
          {wide ? (
            <div className="pay__docs">
              <Paper doc={doc} side="ordered" />
              <ul className="pay__spine" aria-label="行ごとの結果">{doc.lines.map((l) => <li key={l.name} data-differs={differs(l) || undefined}><Mark is={differs(l) ? 'ng' : 'ok'} /><span className="sr-only">{l.name}は{differs(l) ? '違う' : '同じ'}</span></li>)}</ul>
              <Paper doc={doc} side="billed" />
            </div>
          ) : <Differences doc={doc} />}
          <div className="pay__say" role="status">
            {waiting
              ? <p><b>確かめる文を作りました</b><span><Phrases parts={doc.ask} /></span><span>ご確認をお願いします。</span></p>
              : <p><b data-warn>{num(over(doc))}円 多く請求されています</b><span><Phrases parts={[`${doc.proof}で、`, '発注書と同じです']} /></span></p>}
            <GoButton done={waiting} undo="取り消す" width={190} onClick={() => setAsked(waiting ? asked.filter((i) => i !== at) : [...asked, at])}>取引先に確かめる</GoButton>
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}

function Paper({ doc, side }: { doc: Doc; side: Side }) {
  const { net, tax, all } = totals(doc, side);
  return (
    <div className="pay__paper">
      <h4>{TITLE[side]}<span>{side === 'ordered' ? `No. ${doc.no}` : doc.name}</span></h4>
      <table className="scr-table">
        <thead><tr><th>品名</th><th className="num">数量</th><th className="num">単価</th><th className="num">金額</th></tr></thead>
        <tbody>
          {doc.lines.map((l) => {
            const [count, price] = l[side], row = differs(l);
            return (
              <tr key={l.name} data-differs={row || undefined}>
                <td>{l.name}</td><td className="num" data-hit={l.ordered[0] !== l.billed[0] || undefined}>{count}<small>{l.unit}</small></td>
                <td className="num" data-hit={l.ordered[1] !== l.billed[1] || undefined}>{num(price)}</td><td className="num" data-hit={row || undefined}>{num(count * price)}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>小計</td><td colSpan={2} className="num">{num(net)}</td></tr>
          <tr><td colSpan={2}>消費税10%</td><td colSpan={2} className="num">{num(tax)}</td></tr>
          <tr><td colSpan={2}>合計</td><td colSpan={2} className="num">{num(all)}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}

/** 違う品だけの比べ方 */
function Differences({ doc }: { doc: Doc }) {
  const lines = doc.lines.filter(differs);
  return (
    <div className="pay__diff">
      {lines.map((l) => (
        <table key={l.name} className="scr-table">
          <caption>{doc.name}の{l.name}</caption>
          <thead><tr><th /><th className="num">数量</th><th className="num">単価</th><th className="num">金額</th></tr></thead>
          <tbody>
            {(['ordered', 'billed'] as const).map((side) => (
              <tr key={side} data-differs={side === 'billed' || undefined}>
                <th scope="row">{TITLE[side]}</th><td className="num" data-hit={l.ordered[0] !== l.billed[0] || undefined}>{l[side][0]}<small>{l.unit}</small></td>
                <td className="num" data-hit={l.ordered[1] !== l.billed[1] || undefined}>{num(l[side][1])}</td><td className="num" data-hit>{num(l[side][0] * l[side][1])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <p><Mark is="ok" />ほかの{doc.lines.length - lines.length}品は、発注書と同じです</p>
    </div>
  );
}
