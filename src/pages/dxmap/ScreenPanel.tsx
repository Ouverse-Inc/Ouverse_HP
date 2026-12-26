import type { ComponentType } from 'react';
import { useState } from 'react';
import { Phrases } from '../../components/legal/JpText';
import type { BuiltId } from './built';
import type { Source } from './cases/types';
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
  /** 無いときは閉じるボタンを出さない（一覧の版は、上の「← 業務の一覧」で戻る） */
  onClose?(): void;
}

/** 画面の例をはさむガラスの盤。上に題と切り替え、中に明るい紙、下に添える文。3D の版と一覧の版で共通 */
export function ScreenPanel({ job, screen, onScreen, onClose }: Props) {
  const info = job.screens[screen];
  return (
    <div className="dxm-screen">
      <Slab />
      <header className="dxm-screen__head">
        <h2>{info.title}</h2>
        {info.offer?.built && <span className="dxm-badge">開発実績あり</span>}
        {job.screens.length > 1 && (
          <div className="dxm-tabs" role="group" aria-label="画面の切り替え">
            {job.screens.map((s, i) => <button key={s.id} type="button" aria-pressed={i === screen} onClick={() => onScreen(i)}>{s.title}</button>)}
          </div>
        )}
        {onClose && <button type="button" className="dxm-close" aria-label="閉じる" onClick={onClose}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>}
      </header>
      <Body key={info.id} info={info} />
      <footer className="dxm-facts" data-cases={!info.offer || undefined}>
        <section><h3>今の困りごと</h3><p><Phrases parts={info.trouble} /></p></section>
        <section><h3>こう変わる</h3><p><Phrases parts={info.change} /></p></section>
        <section><h3>使う人</h3><p><Phrases parts={info.users.match(/[^・]+・?/g) ?? []} /></p></section>
        {info.offer ? <Offer {...info.offer} /> : !!info.sources?.length && <Sources key={info.id} list={info.sources} />}
        <div className="dxm-facts__go">
          <ConsultLink what="job" />
          {info.offer?.demo && <a className="dxm-line" href={info.offer.demo} target="_blank" rel="noopener">実際のデモを開く<Out /><span className="sr-only">（新しいタブで開きます）</span></a>}
        </div>
      </footer>
    </div>
  );
}

const Out = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5h6.5V10M12.2 3.8 4 12" /></svg>;

/** 縁の目盛り。左の並びの行の間隔（JobRail の STEP）を 5 つに分け、行の高さだけ長くする。0 は画面の高さの真ん中 */
const TICK = 11.12, FIRST_ROW = -271;
const ticks = (long: boolean) => Array.from({ length: 140 }, (_, i) => i - 60).filter((k) => (k % 5 === 0) === long).map((k) => `M0 ${(FIRST_ROW + k * TICK).toFixed(2)}H${long ? 9 : 4}`).join('');
const SMALL = ticks(false), LONG = ticks(true);

/** 盤の厚み: 側面・奥の面の稜線・縁の光・目盛り */
const Slab = () => (
  <div className="dxm-slab" aria-hidden="true">
    <i className="dxm-slab__side" /><i className="dxm-slab__face" /><i className="dxm-slab__back" /><i className="dxm-slab__rim" />
    <div className="dxm-slab__scale"><svg viewBox="0 -700 12 1400"><path d={SMALL} /><path d={LONG} /></svg></div>
  </div>
);

function Body({ info: { body } }: { info: ScreenInfo }) {
  if ('mock' in body) return <MockScreen {...body.mock} />;
  const Built = BUILT_VIEWS[body.built];
  return <Built />;
}

function Offer({ price, monthly, period }: NonNullable<ScreenInfo['offer']>) {
  if (!monthly) return <section><h3>費用の目安</h3><p className="nw">{price}</p></section>;
  return (
    <section>
      <h3>費用と期間の目安</h3>
      <dl>
        <dt>初期</dt><dd>{price}</dd>
        <dt>月額</dt><dd>{monthly}<small>（税別）</small></dd>
        <dt>期間</dt><dd>{period}</dd>
      </dl>
      <small>範囲によって変わります</small>
    </section>
  );
}

/** 参考にした事例。自社の実績と読み違えないように、見出しと公開元の名前で「他社の公開事例」と分かるようにする */
function Sources({ list }: { list: readonly Source[] }) {
  const [open, setOpen] = useState(false);
  const [first] = list;
  /** short: 公開元の（ ）の中の補足を省く。補足まで読める全部の一覧は、「ほかN件」で開く */
  const item = (s: Source, short: boolean) => (
    <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" title={`${s.publisher}「${s.title}」`}>
      <span><b>{short ? s.publisher.replace(/（.*）$/, '') : s.publisher}</b><span>「{s.title}」</span></span><Out /><span className="sr-only">（新しいタブで開きます）</span>
    </a>
  );
  return (
    <section className="dxm-sources" onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); setOpen(false); } }}>
      <h3>参考にした他社の事例</h3>
      {item(first, true)}
      {list.length > 1 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '閉じる' : `ほか${list.length - 1}件`}</button>}
      {open && <div>{list.map((s) => item(s, false))}</div>}
    </section>
  );
}
