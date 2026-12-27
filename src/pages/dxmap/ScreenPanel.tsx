import { useCallback, useEffect, useRef, useState } from 'react';
import { Phrases } from '../../components/legal/JpText';
import type { Source } from './cases/types';
import { ConsultLink } from './ConsultLink';
import type { Job, ScreenInfo } from './content';
import { Duo, type DuoGrip, type Opening } from './paper/Duo';
import type { Side } from './paper/lever';
import type { ResultProps } from './result/Result';
import './panel.css';

interface Props extends Omit<ResultProps, 'info'> {
  job: Job;
  /** 業務の中の何番目の画面か */
  screen: number;
  /** 開いた回。替わったら、画面の例を最初から始める */
  visit: number;
  /** 開いたときの見せ方。同じ業務の中で画面を替えたときは使わない */
  opening: Opening;
  onScreen(index: number): void;
  /** 「うちもこれ」に入っているか */
  taken: boolean;
  onTake(): void;
  /** 同じ仕組みの画面がある、ほかの業種の数。0 なら出さない */
  kin?: number;
  onKin(): void;
  /** 今の困りごとを、題のすぐ下に出す（手のひらの版） */
  lead?: boolean;
  /** 無いときは閉じるボタンを出さない（手のひらの版は、上の帯の「戻る」で戻る） */
  onClose?(): void;
}

/** 画面の例をはさむガラスの盤。上に題と切り替え、中に明るい紙、下に添える文。惑星儀の版と手のひらの版で共通 */
export function ScreenPanel({ job, screen, visit, opening, onScreen, onClose, lead, taken, onTake, kin, onKin, ...result }: Props) {
  const info = job.screens[screen], many = job.screens.length > 1;
  const [side, setSide] = useState<Side>('screen'), [layer, setLayer] = useState<HTMLElement | null>(null), duo = useRef<DuoGrip>(null);
  /** 同じ業務の中で画面を替えたときは、紙か画面かをそのままにする */
  const last = useRef({ job, screen }), kept: Opening | null = last.current.job === job && last.current.screen !== screen ? { by: side } : null;
  useEffect(() => { last.current = { job, screen }; }, [job, screen]);
  return (
    <div className="dxm-pair">
      <div className="dxm-screen">
        <Slab />
        <header className="dxm-screen__head">
          <h2 className={many ? 'sr-only' : undefined}>{info.title}</h2>
          {info.offer?.built && <span className="dxm-badge">開発実績あり</span>}
          {many && (
            <div className="dxm-tabs" role="group" aria-label="画面の切り替え">
              {job.screens.map((s, i) => <button key={s.id} type="button" aria-pressed={i === screen} onClick={() => onScreen(i)}>{s.title}</button>)}
            </div>
          )}
          {lead && <p className="dxm-lead"><b>いま</b><span><Phrases parts={info.trouble} /></span></p>}
          <div className="dxm-swap" role="group" aria-label="いまの紙と、これからの画面">
            <button type="button" aria-pressed={side === 'paper'} onClick={() => duo.current?.show('paper')}><small>今</small><span>{many ? '紙' : info.paper}</span></button>
            <button type="button" aria-pressed={side === 'screen'} onClick={() => duo.current?.show('screen')}><small>これから</small><span>画面</span></button>
          </div>
          {onClose && <button type="button" className="dxm-close" onClick={onClose}>閉じる<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>}
        </header>
        <Duo key={`${info.id}.${visit}`} info={info} {...result} opening={kept ?? opening} layer={layer} onSide={setSide} grip={duo} />
        <footer className="dxm-facts" data-cases={!info.offer || undefined}>
          {!lead && <section><h3>今の困りごと</h3><p><Phrases parts={info.trouble} /></p></section>}
          <section><h3>こう変わる</h3><p><Phrases parts={info.change} /></p></section>
          <section><h3>使う人</h3><p><Phrases parts={info.users.match(/[^・]+・?/g) ?? []} /></p>
            {!!kin && <button type="button" className="dxm-more dxm-kin" onClick={onKin}>ほかの{kin}業種で見る<Icon d={NEXT} /></button>}
            {info.offer?.demo && <a className="dxm-more" href={info.offer.demo} target="_blank" rel="noopener">実際のデモを開く<Icon d={OUT} /><span className="sr-only">（新しいタブで開きます）</span></a>}
            {!info.offer && !!info.sources?.length && <Sources key={info.id} list={info.sources} />}
          </section>
          {info.offer && <Offer {...info.offer} />}
          <div className="dxm-facts__go">
            <button type="button" className="dxm-take" aria-pressed={taken} onClick={onTake}><Icon d={taken ? CHECK : FLAG} />うちもこれ</button>
            <ConsultLink what="job" screen={info.address} />
          </div>
        </footer>
      </div>
      <div className="dxm-paper" ref={setLayer} />
    </div>
  );
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>;
const OUT = 'M6 3.5h6.5V10M12.2 3.8 4 12', NEXT = 'M6.2 3.4 10.8 8l-4.6 4.6', DOWN = 'M3.4 6.2 8 10.8l4.6-4.6', FLAG = 'M4 14V2.4M4 3h8.2L9.8 5.9l2.4 2.9H4', CHECK = 'M3 8.6l3.4 3.4L13 4.6';

/** 盤の厚み: 手前の面と、左の側面 */
const Slab = () => (
  <div className="dxm-slab" aria-hidden="true">
    <i className="dxm-slab__side" /><i className="dxm-slab__face" />
  </div>
);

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

/** 参考にした他社の公開事例。1 行のボタンに畳み、押すと全件の板が開く。
    自社の実績と読み違えないように、板の頭に断りを置く */
function Sources({ list }: { list: readonly Source[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  // 押しただけでは焦点が当たらないブラウザ（Safari）でも、続けて Esc で板を閉じられるように、開くときも焦点を置く
  const show = useCallback((on: boolean) => { setOpen(on); button.current?.focus(); }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) show(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, show]);
  return (
    // Esc は板だけを閉じる（盤は閉じない）
    <div className="dxm-sources" ref={box} onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); show(false); } }}>
      <button ref={button} type="button" className="dxm-more" aria-expanded={open} onClick={() => show(!open)}>参考にした公開事例<Icon d={DOWN} /></button>
      {open && (
        <div className="dxm-sources__list">
          <p>他社が公開した事例です。当社の実績ではありません</p>
          <ul>
            {list.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer"><span><b>{s.publisher}</b><span>「{s.title}」</span></span><Icon d={OUT} /><span className="sr-only">（新しいタブで開きます）</span></a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
