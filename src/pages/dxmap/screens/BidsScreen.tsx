import { useState } from 'react';
import { ScreenFrame, jp, man } from './ScreenFrame';

/** 過去の落札率（予定価格に対する割合・%）。similar: 同じ工種・同じ規模 */
const RESULTS = [
  { rate: 86.4 }, { rate: 87.6 }, { rate: 88.5 }, { rate: 89.6 }, { rate: 90.6, similar: true }, { rate: 91.0, similar: true },
  { rate: 91.3, similar: true }, { rate: 91.5 }, { rate: 91.7, similar: true }, { rate: 91.9, similar: true }, { rate: 92.2, similar: true },
  { rate: 92.6, similar: true }, { rate: 93.1, similar: true }, { rate: 94.2 }, { rate: 95.3 }, { rate: 96.1 }, { rate: 97.4 }, { rate: 98.6 },
];
const SIMILAR = RESULTS.filter((r) => r.similar);
const MIN = 85, MAX = 100, FLOOR = 90, ESTIMATE = 2000;
const at = (rate: number) => `${((rate - MIN) / (MAX - MIN)) * 100}%`;

/** 入札の分析。似た案件にしぼると見当の幅が出て、入札額を動かすと過去の結果と比べられる */
export function BidsScreen() {
  const [narrow, setNarrow] = useState(false);
  const [rate, setRate] = useState(94);
  const pool = narrow ? SIMILAR : RESULTS;
  const wins = pool.filter((r) => r.rate > rate).length;
  const low = rate < FLOOR;
  return (
    <ScreenFrame title="道路の舗装工事" action={<button type="button" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>{narrow ? 'すべての案件を見る' : '似た案件にしぼる'}</button>}>
      <div className="bids">
        <p className="bids__legend"><span>● 過去の落札</span><span data-kind="floor">失格になりやすい額</span><span data-kind="mine">今回の入札額</span></p>
        <div className="bids__plot" data-narrow={narrow || undefined}>
          <i className="bids__floor" style={{ width: at(FLOOR) }} />
          <i className="bids__band" style={{ left: at(90.6), width: `${((93.1 - 90.6) / (MAX - MIN)) * 100}%` }}><b>見当の幅</b></i>
          {RESULTS.map((r, i) => <i key={i} className="bids__dot" data-similar={r.similar} style={{ left: at(r.rate), top: `${34 + ((i * 37) % 50)}%` }} />)}
          <i className="bids__mine" style={{ left: at(rate) }} />
        </div>
        <div className="bids__axis" aria-hidden="true">{[85, 90, 95, 100].map((n) => <span key={n} style={{ left: at(n) }}>{n}%</span>)}</div>
        <div className="bids__own">
          <span>今回の入札額</span>
          <span className="bids__step"><button type="button" aria-label="10 万円下げる" onClick={() => setRate(Math.max(MIN + 1, rate - 0.5))}>−</button>
          <strong>{man(Math.round((ESTIMATE * rate) / 100))}</strong>
          <button type="button" aria-label="10 万円上げる" onClick={() => setRate(Math.min(MAX - 1, rate + 0.5))}>＋</button></span>
          <small>予定価格の {rate.toFixed(1)}%</small>
        </div>
      </div>
      <p className="scr__result" role="status" data-on={narrow || undefined} data-warn={low || undefined}>
        {jp(low ? '安すぎて失格になるおそれがあります' : `${narrow ? '似た案件' : '過去の案件'} ${pool.length} 件のうち、この額なら ${wins} 件で一番安い札です`)}
      </p>
    </ScreenFrame>
  );
}
