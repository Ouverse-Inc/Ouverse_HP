import type { ComponentType } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
        {onClose && <button type="button" className="dxm-close" onClick={onClose}>閉じる<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>}
      </header>
      <Body key={info.id} info={info} />
      <footer className="dxm-facts" data-cases={!info.offer || undefined}>
        <section><h3>今の困りごと</h3><p><Phrases parts={info.trouble} /></p></section>
        <section><h3>こう変わる</h3><p><Phrases parts={info.change} /></p></section>
        <section><h3>使う人</h3><p><Phrases parts={info.users.match(/[^・]+・?/g) ?? []} /></p></section>
        {info.offer && <Offer {...info.offer} />}
        <div className="dxm-facts__go">
          {!info.offer && !!info.sources?.length && <Sources key={info.id} list={info.sources} />}
          {info.offer?.demo && <a className="dxm-line" href={info.offer.demo} target="_blank" rel="noopener">実際のデモを開く<Out /><span className="sr-only">（新しいタブで開きます）</span></a>}
          <ConsultLink what="job" />
        </div>
      </footer>
    </div>
  );
}

const Out = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5h6.5V10M12.2 3.8 4 12" /></svg>;

/** 盤の厚み: 手前の面と、左の側面 */
const Slab = () => (
  <div className="dxm-slab" aria-hidden="true">
    <i className="dxm-slab__side" /><i className="dxm-slab__face" />
  </div>
);

function Body({ info: { body } }: { info: ScreenInfo }) {
  if ('mock' in body) return <MockScreen {...body.mock} />;
  const Built = BUILT_VIEWS[body.built];
  return <Built />;
}

/** 「210〜300万円」「1枠2年で50万円」の、単位の前の数だけを大きく出す */
function Amount({ children: text }: { children: string }) {
  const [, lead, value, unit] = text.match(/^(.*?)([\d.〜～]+)([^\d.〜～]+)$/) ?? [];
  return value ? <>{lead}<b>{value}</b>{unit}</> : <>{text}</>;
}

function Offer({ price, monthly, period }: NonNullable<ScreenInfo['offer']>) {
  if (!monthly) return <section><h3>費用の目安</h3><dl><div><dd><Amount>{price}</Amount></dd></div></dl></section>;
  return (
    <section>
      <h3>費用と期間の目安</h3>
      <dl>
        <div><dt>初期</dt><dd><Amount>{price}</Amount></dd></div>
        <div><dt>月額</dt><dd><Amount>{monthly}</Amount></dd></div>
        <div><dt>期間</dt><dd><Amount>{period!}</Amount></dd></div>
      </dl>
      <p className="dxm-facts__note">税別。範囲によって変わります</p>
    </section>
  );
}

const Chevron = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 6.2 8 10.8l4.6-4.6" /></svg>;

/** 参考にした他社の公開事例。1 行のボタンに畳み、押すと全件の板が開く。
    自社の実績と読み違えないように、板の頭に断りを置く */
function Sources({ list }: { list: readonly Source[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const shut = useCallback(() => { setOpen(false); button.current?.focus(); }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) shut(); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, shut]);
  return (
    // Esc は板だけを閉じる（盤は閉じない）
    <div className="dxm-sources" ref={box} onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); shut(); } }}>
      <button ref={button} type="button" aria-expanded={open} onClick={() => (open ? shut() : setOpen(true))}>参考にした公開事例<Chevron /></button>
      {open && (
        <div className="dxm-sources__list">
          <p>他社が公開した事例です。当社の実績ではありません</p>
          <ul>
            {list.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><span><b>{s.publisher}</b><span>「{s.title}」</span></span><Out /><span className="sr-only">（新しいタブで開きます）</span></a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
