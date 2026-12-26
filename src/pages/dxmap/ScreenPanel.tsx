import type { ComponentType } from 'react';
import { Phrases } from '../../components/legal/JpText';
import { ConsultLink } from './ConsultLink';
import { SCREENS, type Job, type ScreenId } from './data';
import { BidsScreen } from './screens/BidsScreen';
import { BillingScreen } from './screens/BillingScreen';
import { CostScreen } from './screens/CostScreen';
import { DailyScreen } from './screens/DailyScreen';
import { PayablesScreen } from './screens/PayablesScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';

const VIEWS: Record<ScreenId, ComponentType> = {
  bids: BidsScreen, schedule: ScheduleScreen, daily: DailyScreen, cost: CostScreen, payables: PayablesScreen, billing: BillingScreen,
};

interface Props { job: Job; screen: ScreenId; onScreen(id: ScreenId): void; 
  /** 無いときは ✕ を出さない（一覧の版は、上の「← 業務の一覧」で戻る） */
  onClose?(): void;
}

/** 画面の例と、添える文（今の困りごと・こう変わる・使う人・費用と期間）。3D の版と一覧の版で共通 */
export function ScreenPanel({ job, screen, onScreen, onClose }: Props) {
  const info = SCREENS[screen], Screen = VIEWS[screen];
  return (
    <div className="dxm-screen">
      <div className="dxm-screen__head">
        {job.screens.length > 1 ? (
          <div className="dxm-tabs" role="group" aria-label="画面の切り替え">
            {job.screens.map((id) => <button key={id} type="button" aria-pressed={id === screen} onClick={() => onScreen(id)}>{SCREENS[id].title}</button>)}
          </div>
        ) : <h2>{info.title}</h2>}
        {info.built && <span className="dxm-badge">開発実績あり</span>}
        {onClose && <button type="button" className="dxm-close" aria-label="閉じる" onClick={onClose}><span aria-hidden="true">✕</span></button>}
      </div>
      <Screen key={screen} />
      <div className="dxm-facts">
        <dl>
          <div><dt>今の困りごと</dt><dd><Phrases parts={info.trouble} /></dd></div>
          <div><dt>こう変わる</dt><dd><Phrases parts={info.change} /></dd></div>
          <div><dt>使う人</dt><dd>{info.users}</dd></div>
          <div>
            <dt>{info.period ? '費用と期間の目安' : '費用の目安'}</dt>
            <dd>
              <span className="nw">{info.price}</span>
              {info.monthly && <>、<span className="nw">{info.monthly}（税別）</span></>}
              {info.period && <>、<span className="nw">{info.period}</span></>}
              <small className="nw">範囲によって変わります</small>
            </dd>
          </div>
        </dl>
        <div className="dxm-facts__go">
          {info.demo && <a className="dxm-line" href={info.demo} target="_blank" rel="noopener">実際のデモを開く<span className="sr-only">（新しいタブで開きます）</span></a>}
          <ConsultLink what="job" />
        </div>
      </div>
    </div>
  );
}
