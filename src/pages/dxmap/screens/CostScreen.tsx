import { useState } from 'react';
import { ScreenFrame, jp, man } from './ScreenFrame';

const CONTRACT = 2400;
/** used: 届いた請求の合計、rest: これから届く分（万円） */
const ITEMS = [
  { name: '材料費', budget: 720, used: 510, rest: 190 },
  { name: '外注費', budget: 860, used: 540, rest: 310, bill: 60 },
  { name: '労務費', budget: 380, used: 230, rest: 150 },
  { name: '経費', budget: 160, used: 90, rest: 60 },
];
const SCALE = 960;
const width = (n: number) => `${(n / SCALE) * 100}%`;

/** 工事原価。届いた請求書を取り込むと、利益の見込みがその場で変わる */
export function CostScreen() {
  const [taken, setTaken] = useState(false);
  const rows = ITEMS.map((i) => {
    const used = i.used + (taken ? i.bill ?? 0 : 0);
    return { ...i, used, over: Math.max(0, used + i.rest - i.budget) };
  });
  const profit = CONTRACT - rows.reduce((sum, r) => sum + r.used + r.rest, 0);
  const over = rows.find((r) => r.over);
  return (
    <ScreenFrame title="ビル改修工事の原価" action={<button type="button" onClick={() => setTaken(!taken)}>{taken ? '元に戻す' : '届いた請求書を取り込む'}</button>}>
      <div className="cost">
        <p className="bids__legend"><span data-kind="used">届いた分</span><span data-kind="rest">これから届く分</span><span data-kind="budget">予算</span></p>
        {rows.map((r) => (
          <div key={r.name} className="cost__row" data-over={r.over > 0 || undefined}>
            <b>{r.name}</b>
            <span className="cost__bar">
              <i data-kind="used" style={{ width: width(r.used) }} />
              <i data-kind="rest" style={{ width: width(r.rest) }} />
              <i data-kind="budget" style={{ left: width(r.budget) }} />
            </span>
            <span className="cost__num">{man(r.used + r.rest)}<small>予算 {man(r.budget)}</small></span>
          </div>
        ))}
        <div className="cost__sum"><span>利益の見込み</span><strong key={profit}>{man(profit)}</strong><small>請負金額 {man(CONTRACT)}</small></div>
      </div>
      <p className="scr__result" role="status" data-on={taken || undefined} data-warn={over ? '' : undefined}>
        {jp(over ? `${over.name}が予算を ${man(over.over)}超えそうです。工事の途中で手を打てます` : 'どの費用も、予算の中に収まる見込みです')}
      </p>
    </ScreenFrame>
  );
}
