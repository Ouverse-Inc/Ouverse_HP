import { useEffect, useRef, type KeyboardEvent as KeyboardEventOf, type ReactNode, type RefObject } from 'react';
import { Phrases } from '../../../components/legal/JpText';
import { ConsultLink } from '../ConsultLink';
import { ROLE, jobAt, type IndustryContent, type Job, type Look } from '../content';
import { INDUSTRIES, numberOf } from '../data';
import { Tag } from '../Mark';
import { flow } from '../result/text';
import { prefetchIndustry } from '../useMapState';
import { Ball, Icon, Name } from './parts';

/** お金の流れの並び。前の 2 つは下へ、後の 2 つは上へ、真ん中の「経営で見る単位」に集まる */
const MONEY = ['in', 'bill', 'unit', 'pay', 'cost'] as const;

interface Props {
  content: IndustryContent; look: Look;
  /** 選んでいる業態。0 はすべての業務 */
  no: number;
  /** 横の形で、右に開いている業務 */
  current: number;
  hidden: boolean;
  box: RefObject<HTMLElement>;
  onStyle(no: number): void;
  /** 業務の画面を開く。from: 押した部品 */
  onOpen(job: number, screen: string | undefined, from: Element): void;
  onIndustry(index: number): void;
}
/** 業種の段。問い・業態・仕事の流れ・お金の流れ・目的と測り方を、上から順に */
export function Industry({ content, look, no, current, hidden, box, onStyle, onOpen, onIndustry }: Props) {
  const { index, name, jobs, overview } = content, lit = look.lit, last = INDUSTRIES.length;
  const row = (d: Job, i: number, small?: boolean) => {
    const text = look.names[i];
    return (
      <li key={d.name}>
        <button type="button" className="pk-row" data-job-at={i} data-off={(lit && !lit.includes(i)) || undefined} aria-current={current === i || undefined} onClick={(e) => onOpen(i, undefined, e.currentTarget.firstElementChild!)}>
          <Ball kind={d.screens[0]?.model ?? 'sheet'} />
          <span className="pk-row__text"><b key={text} data-mine={text !== d.name || undefined}>{flow(text)}</b>{!small && (d.pain || d.sub) && <small>{flow(d.pain || d.sub)}</small>}</span>
          {!small && <Icon is="next" className="pk-ico pk-next" />}
        </button>
      </li>
    );
  };
  const of = (...kinds: Job['kind'][]) => jobs.flatMap((d, i) => (kinds.includes(d.kind) ? [row(d, i, !kinds.includes('step') && !kinds.includes('cost'))] : []));
  const screenOf = (id: string) => { const job = jobs.findIndex((j) => j.screens.some((s) => s.id === id)); return { job, info: jobs[job]?.screens.find((s) => s.id === id) }; };
  const ask = overview?.ask, first = look.style && screenOf(look.style.first), also = overview?.also ? INDUSTRIES.findIndex((d) => d.id === overview.also!.to) : -1;
  const go = (to: number) => ({ onPointerDown: () => { prefetchIndustry(to)?.catch(() => { /* 押したときにもう一度読む */ }); }, onClick: () => onIndustry(to) });
  return (
    <section className="pk-in" ref={box} hidden={hidden} aria-label={name}>
      <Head index={index} name={name}>
        {ask && (
          <button type="button" className="pk-ask" onClick={(e) => onOpen(jobAt(jobs, ask.job), ask.screen, e.currentTarget)}>
            <span><Phrases parts={ask.text} /></span>
            <b><span>{flow(ask.go ?? `${screenOf(ask.screen).info!.title}を見る`)}</span><Icon is="next" /></b>
          </button>
        )}
      </Head>
      <div className="pk-gap" aria-hidden="true" />
      <i className="pk-tee" aria-hidden="true" />
      <div className="pk-jobs">
        <i className="pk-rail" aria-hidden="true" /><i className="pk-mast" aria-hidden="true" />
        {overview && <Types names={overview.styles.map((s) => s.name)} no={no} onStyle={onStyle} />}
        {look.style && (
          <div className="pk-path" key={look.style.name} role="status">
            <ol>{look.style.path.map((p, i) => <li key={p}>{i > 0 && <Icon is="next" />}{p}</li>)}</ol>
            {first?.info && <button type="button" className="pk-link" onClick={(e) => onOpen(first.job, first.info!.id, e.currentTarget)}><span>{flow(`${first.info.title}を見る`)}</span><Icon is="next" /></button>}
          </div>
        )}
        <h2>仕事の流れ</h2>
        <ol className="pk-flow">{of('step')}</ol>
        <h2>もうけと管理</h2>
        <ul className="pk-flow">{of('cost')}</ul>
      </div>
      <div className="pk-com"><h2>どの会社にもある業務</h2><ul className="pk-common">{of('core', 'common')}</ul></div>
      {overview && (
        <div className="pk-money">
          <h2>お金の流れ</h2>
          <ol>
            {MONEY.map((slot, k) => {
              const { text, job } = overview.money[slot], i = jobAt(jobs, job), called = look.names[i];
              return (
                <li key={slot} data-unit={slot === 'unit' || undefined}>
                  {k > 0 && <Icon is={k < 3 ? 'down' : 'up'} />}
                  <button type="button" onClick={(e) => onOpen(i, undefined, e.currentTarget)}><small>{ROLE[slot]}</small><b>{flow(text)}</b>{!called.startsWith(ROLE[slot]) && <span>{flow(called)}</span>}<Icon is="next" /></button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div className="pk-end">
        {overview && (
          <details className="pk-about">
            <summary>目的と測り方</summary>
            <p>{flow(overview.purpose)}</p>
            <h3>効果の測り方</h3>
            <ul>{overview.measure.map((m) => <li key={m.name}><b>{m.name}</b><small>{look.names[jobAt(jobs, m.job)]}</small><span>{flow(m.how)}</span></li>)}</ul>
            <h3>つなぐ相手の候補</h3><p><Phrases parts={overview.links.map((l, i, all) => (i < all.length - 1 ? `${l}、` : l))} /></p>
            <h3>AI・自動化の候補</h3><p>{flow(overview.ai.text)}</p>
            {overview.terms && <a href={overview.terms.url} target="_blank" rel="noopener noreferrer"><span>{flow(overview.terms.label)}</span><Icon is="out" /><span className="sr-only">（新しいタブで開きます）</span></a>}
          </details>
        )}
        <ConsultLink what="industry" />
        {also >= 0 && <button type="button" className="pk-also" {...go(also)}><span>{overview!.also!.when}</span><b><span><Name>{INDUSTRIES[also].name}</Name></span><Icon is="next" /></b></button>}
        <nav aria-label="前後の業種">
          {([-1, 1] as const).map((by) => { const to = (index + by + last) % last; return <button key={by} type="button" {...go(to)}>{by < 0 && <Icon is="back" />}<span><small>{by < 0 ? '前の業種' : '次の業種'}</small><Name>{INDUSTRIES[to].name}</Name></span>{by > 0 && <Icon is="next" />}</button>; })}
        </nav>
      </div>
    </section>
  );
}

/** 番号と業種の名前。直に着いた人には、中身を読む前に、これだけを同じ場所に出す */
export const Head = ({ index, name, dev = INDUSTRIES[index].dev, children }: { index: number; name: string; /** 開発案件があるか */ dev?: boolean; children?: ReactNode }) => (
  <header className="pk-head">
    <p className="pk-crumb">中小企業DXマップ</p>
    {dev && <Tag short />}
    <h1 tabIndex={-1}><b>{numberOf(index)}</b><span><Name>{name}</Name></span></h1>
    {children}
  </header>
);

/** 業態の札。横に並べ、指で送る */
function Types({ names, no, onStyle }: { names: readonly string[]; no: number; onStyle(no: number): void }) {
  const all = ['すべての業務', ...names], row = useRef<HTMLDivElement>(null);
  // 選んだ札が見切れていたら、真ん中へ送る
  useEffect(() => { const el = row.current!, on = el.children[no] as HTMLElement; el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: document.documentElement.classList.contains('prefers-still') ? 'auto' : 'smooth' }); }, [no]);
  const onKey = (e: KeyboardEventOf, k: number) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = (k + step + all.length) % all.length;
    onStyle(to);
    (row.current!.children[to] as HTMLElement).focus({ preventScroll: true });
  };
  return (
    <div className="pk-types">
      <h2 id="pk-types">貴社に近い業態を選ぶ</h2>
      <div role="radiogroup" aria-labelledby="pk-types" ref={row}>
        {all.map((name, k) => <button key={name} type="button" role="radio" aria-checked={k === no} tabIndex={k === no ? 0 : -1} onClick={() => onStyle(k)} onKeyDown={(e) => onKey(e, k)}>{name}</button>)}
      </div>
    </div>
  );
}
