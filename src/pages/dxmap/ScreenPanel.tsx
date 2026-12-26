import type { ComponentType } from 'react';
import { Phrases } from '../../components/legal/JpText';
import type { BuiltId } from './built';
import { ConsultLink } from './ConsultLink';
import type { Job, ScreenInfo } from './content';
import { MockScreen } from './mocks/MockScreen';
import { BidsScreen } from './screens/BidsScreen';
import { BillingScreen } from './screens/BillingScreen';
import { CostScreen } from './screens/CostScreen';
import { DailyScreen } from './screens/DailyScreen';
import { PayablesScreen } from './screens/PayablesScreen';
import { ScheduleScreen } from './screens/ScheduleScreen';
import './panel.css';

const BUILT_VIEWS: Record<BuiltId, ComponentType> = {
  bids: BidsScreen, schedule: ScheduleScreen, daily: DailyScreen, cost: CostScreen, payables: PayablesScreen, billing: BillingScreen,
};

interface Props {
  job: Job;
  /** 業務の中の何番目の画面か */
  screen: number;
  onScreen(index: number): void;
  /** 無いときは ✕ を出さない（一覧の版は、上の「← 業務の一覧」で戻る） */
  onClose?(): void;
}

/** 画面の例と、添える文（今の困りごと・こう変わる・使う人・費用と期間・参考にした事例）。3D の版と一覧の版で共通 */
export function ScreenPanel({ job, screen, onScreen, onClose }: Props) {
  const info = job.screens[screen];
  return (
    <div className="dxm-screen">
      <div className="dxm-screen__head">
        {job.screens.length > 1 ? (
          <div className="dxm-tabs" role="group" aria-label="画面の切り替え">
            {job.screens.map((s, i) => <button key={s.id} type="button" aria-pressed={i === screen} onClick={() => onScreen(i)}>{s.title}</button>)}
          </div>
        ) : <h2>{info.title}</h2>}
        {info.offer?.built && <span className="dxm-badge">開発実績あり</span>}
        {onClose && <button type="button" className="dxm-close" aria-label="閉じる" onClick={onClose}><span aria-hidden="true">✕</span></button>}
      </div>
      <Body key={info.id} info={info} />
      <div className="dxm-facts">
        <dl>
          <div><dt>今の困りごと</dt><dd><Phrases parts={info.trouble} /></dd></div>
          <div><dt>こう変わる</dt><dd><Phrases parts={info.change} /></dd></div>
          <div><dt>使う人</dt><dd>{info.users}</dd></div>
          {info.offer && <Offer {...info.offer} />}
          {!!info.sources?.length && (
            <div><dt>参考の事例</dt><dd className="dxm-sources">{info.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.publisher}「{s.title}」<span className="sr-only">（新しいタブで開きます）</span></a>)}</dd></div>
          )}
        </dl>
        <div className="dxm-facts__go">
          {info.offer?.demo && <a className="dxm-line" href={info.offer.demo} target="_blank" rel="noopener">実際のデモを開く<span className="sr-only">（新しいタブで開きます）</span></a>}
          <ConsultLink what="job" />
        </div>
      </div>
    </div>
  );
}

function Body({ info: { body } }: { info: ScreenInfo }) {
  if ('mock' in body) return <MockScreen {...body.mock} />;
  const Built = BUILT_VIEWS[body.built];
  return <Built />;
}

function Offer({ price, monthly, period }: NonNullable<ScreenInfo['offer']>) {
  return (
    <div>
      <dt>{period ? '費用と期間の目安' : '費用の目安'}</dt>
      <dd>
        <span className="nw">{price}</span>
        {monthly && <>、<span className="nw">{monthly}（税別）</span></>}
        {period && <>、<span className="nw">{period}</span></>}
        <small className="nw">範囲によって変わります</small>
      </dd>
    </div>
  );
}
