import { useState, type CSSProperties } from 'react';
import { Phrases } from '../../../../components/legal/JpText';
import { num } from '../text';
import { Cap, pct, type BuiltProps } from './shared';

/** 予定価格と積算した工事費（万円・税抜）、最低制限の目安（%） */
const PLANNED = 2480, ESTIMATE = 1985, FLOOR = 84.2;
/** 押す前と後の、予定価格に対する割合（%） */
const BEFORE = 90, AFTER = 87.5;
/** グラフの左端と右端（%）、つまみの動く幅 */
const LO = 82, HI = 97, MIN = 84, MAX = 93.5;
/** 粒を積む幅（%） */
const BIN = 0.5;

/** 開札, 案件, 予定価格, 落札額（万円）, 参加した会社の数 */
export const ROWS = ([
  ['2026/11', '排水路の補修', 2310, 2026, 6], ['2026/09', '側溝の改修', 2640, 2297, 8], ['2026/06', '水路の改良', 2150, 1914, 5], ['2026/02', '道路側溝の補修', 2875, 2484, 9],
  ['2025/12', '排水管の布設替え', 2420, 2139, 6], ['2025/10', '護岸の補修', 1980, 1831, 3], ['2025/08', '水路の底ざらえ', 2760, 2389, 7],
] as const).map(([opened, name, planned, won, bidders]) => ({ opened, name, planned, won, bidders, rate: (won / planned) * 100 }));
/** 表に出す件数（近い順） */
const SHOWN = ROWS.slice(0, 4);

/** 落札率ごとの件数。上の案件もこの中に入る */
const COUNTS: [rate: number, count: number][] = [[84.5, 1], [85, 2], [85.5, 4], [86, 6], [86.5, 8], [87, 9], [87.5, 8], [88, 6], [88.5, 5], [89, 4], [89.5, 2], [90, 2], [90.5, 1], [91, 1], [91.5, 1], [92.5, 1], [95, 1]];
const RATES = COUNTS.flatMap(([from, count]) => {
  const known = ROWS.map((r) => r.rate).filter((r) => r >= from && r < from + BIN), rest = count - known.length;
  return [...known, ...Array.from({ length: rest }, (_, i) => from + (BIN * (i + 0.5)) / rest)];
}).sort((a, b) => a - b);
const quantile = (f: number) => { const at = (RATES.length - 1) * f, i = Math.floor(at); return RATES[i] + (RATES[i + 1] - RATES[i]) * (at - i); };
/** 半分の案件が決まった幅 */
const Q1 = quantile(0.25), Q3 = quantile(0.75);
/** level: 同じ幅の中で下から何番目か */
const DOTS = RATES.map((rate, i) => { const bin = Math.floor(rate / BIN + 1e-6); return { rate, bin, level: RATES.slice(0, i).filter((r) => Math.floor(r / BIN + 1e-6) === bin).length }; });

const share = (rate: number) => (rate - LO) / (HI - LO), x = (rate: number) => `${share(rate) * 100}%`, amountOf = (rate: number) => Math.round((PLANNED * rate) / 100), winsAt = (rate: number) => RATES.filter((r) => r > rate).length;
/** 0.5% ごとの目盛り。2% ごとを長くする */
const ticks = (pick: (i: number) => boolean, height: number) => Array.from({ length: (HI - LO) * 2 + 1 }, (_, i) => i).filter(pick).map((i) => `M${i} 0V${height}`).join('');

function verdict(rate: number) {
  const wins = winsAt(rate);
  if (rate < FLOOR) return ['最低制限の', '目安を下回り、', '失格に', 'なりそうな額'];
  if (wins >= RATES.length / 2) return ['過去の半分より', '多くの案件で', '取れていた額'];
  if (wins >= RATES.length / 4) return ['取れるかどうかは', '相手しだいの額'];
  return ['過去の結果に', '当てはめると', '高すぎる額'];
}

/** 入札の分析。似た案件を 1 件 1 粒で積む。押すと入札額が下がり、件数・表・残る利益が同じ配列から計算し直される。つまみは手でも動かせる */
export function Bids({ d, m, moved, onSay }: BuiltProps) {
  const [pulled, setPulled] = useState(AFTER);
  const rate = moved ? pulled : d ? AFTER : BEFORE, amount = amountOf(rate), profit = amount - ESTIMATE, low = rate < FLOOR;
  const pull = (rate: number) => { setPulled(rate); onSay(`${num(amountOf(rate))}万円なら、${RATES.length}件中${winsAt(rate)}件で一番安い札です`); };
  const total = <><p className="a">この額で入れると</p><p className="bids__amount">{num(amount)}<small>万円</small></p></>;
  const chart = (
    <div className="bids__chart">
      <div className="bids__plot">
        <i className="bids__band" style={{ left: x(Q1), width: `${(share(Q3) - share(Q1)) * 100}%` }} />
        <i className="bids__floor" style={{ width: `calc(${x(FLOOR)} + var(--pad))` }} />
        <p className="bids__limit">{m ? <>最低<br />制限<br /></> : <>最低制限の<br />目安 </>}{pct(FLOOR)}</p>
        <p className="bids__key">半分の案件が<br />決まった幅</p>
        {DOTS.map((q, i) => <i key={i} className="bids__dot" data-on={q.rate > rate || undefined} style={{ left: x((q.bin + 0.5) * BIN), '--k': q.level } as CSSProperties} />)}
        {d && <><i className="bids__was was-line" style={{ left: x(BEFORE) }} /><p className="bids__from was-line" style={{ left: x(BEFORE) }}>{num(amountOf(BEFORE))}万円</p></>}
        <i className="bids__line" data-f="線" style={{ left: x(rate) }} />
        <b className="bids__flag" data-f="旗" style={{ left: x(rate) }}>{num(amount)}万円</b>
      </div>
      <div className="bids__axis">
        <svg viewBox={`0 0 ${(HI - LO) * 2} 11`} preserveAspectRatio="none" aria-hidden="true"><path d={ticks((i) => i % 2 === 1, 5)} /><path d={ticks((i) => i % 4 === 2, 8)} /><path d={ticks((i) => i % 4 === 0, 11)} data-long /></svg>
        {[84, 86, 88, 90, 92, 94, 96].map((v) => <p key={v} style={{ left: x(v) }}><b>{v}%</b>{!m && <span>{num(amountOf(v))}万円</span>}</p>)}
        <input type="range" aria-label="入札額（予定価格に対する割合）" aria-valuetext={`${num(amount)}万円、予定価格の${pct(rate)}`} min={MIN} max={MAX} step={0.1} value={rate} onChange={(e) => pull(e.target.valueAsNumber)}
          style={{ left: `calc(${x(MIN)} - var(--knob) / 2)`, width: `calc(${(share(MAX) - share(MIN)) * 100}% + var(--knob))` }} />
        {/* つまみの絵。押したときに、線と旗と一緒に滑らせる */}
        <i className="bids__knob" data-f="つまみ" style={{ left: x(rate) }}><svg viewBox="0 0 34 34" aria-hidden="true"><path d="M13 12.5 8.5 17l4.5 4.5M21 12.5l4.5 4.5L21 21.5" /></svg></i>
      </div>
    </div>
  );
  const result = (
    <>
      <ul>
        <li><span>予定価格に対して</span><b>{pct(rate)}</b></li>
        <li><span>一番安い札になる案件</span><b>{RATES.length}件中{winsAt(rate)}件</b></li>
        <li><span>最低制限の目安まで</span><b className={low ? 'warn' : undefined}>{low ? '下回る' : `あと${num(amount - amountOf(FLOOR))}万円`}</b></li>
        <li><span>積算した工事費</span><b>{num(ESTIMATE)}万円</b></li>
        <li><span>残る利益</span><b>{num(profit)}万円（{pct((profit / amount) * 100)}）</b></li>
      </ul>
      <p className="bids__verdict"><Phrases parts={verdict(rate)} /></p>
      <p className="bids__note">似た案件の半分は、<wbr /><b>{num(amountOf(Q1))}〜{num(amountOf(Q3))}万円</b>に<wbr />あたる率で<wbr />決まっています</p>
    </>
  );
  const table = (
    <table>
      <thead><tr>{!m && <th>開札</th>}<th>似た案件（近い順）</th>{!m && <><th className="num">予定価格 万円</th><th className="num">落札額 万円</th></>}<th className="num">落札率</th>{!m && <th className="num">参加社数</th>}<th>この額なら</th></tr></thead>
      <tbody>
        {SHOWN.map((r) => (
          <tr key={r.opened} data-on={r.rate > rate || undefined}>
            {!m && <td>{r.opened}</td>}<td>{r.name}</td>{!m && <><td className="num">{num(r.planned)}</td><td className="num">{num(r.won)}</td></>}<td className="num">{pct(r.rate)}</td>{!m && <td className="num">{r.bidders}</td>}<td>{r.rate > rate ? '一番安い' : '負けていた'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <>
      <Cap title="A地区 排水路の補修"><span>予定価格 <b>{num(PLANNED)}万円</b></span><span>土木一式</span></Cap>
      {m ? <div className="bids"><div className="bids__side">{total}</div>{chart}<div className="bids__side">{result}</div>{table}</div>
        : <div className="bids"><div className="bids__left">{chart}{table}</div><div className="bids__side">{total}{result}</div></div>}
    </>
  );
}
