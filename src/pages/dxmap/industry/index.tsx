/* 業種の段の部品: 左の欄（問い・業態・お金の流れ・目的と測り方）、下の流れの言葉、業務の名前。業種に入るときに読む */
import { useRef, type CSSProperties, type KeyboardEvent as KeyboardEventOf, type PointerEvent as PointerEventOf, type Ref, type RefObject } from 'react';
import { SLOTS } from '../../../three/dxmap/placement';
import { Phrases } from '../../../components/legal/JpText';
import { jobAt, type IndustryContent, type Look, type ScreenInfo } from '../content';
import { INDUSTRIES } from '../data';
import { flow } from '../result/text';
import './industry.css';

export { JobLabel } from './JobLabel';

const NEXT = 'M3 8h9.4M8.6 4.2 12.4 8l-3.8 3.8', OUT = 'M6 3.5h6.5V10M12.2 3.8 4 12', SHUT = 'M3.5 3.5l9 9M12.5 3.5l-9 9';
const Icon = ({ d }: { d: string }) => <svg className="dxm-ico" viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>;
/** お金の流れの役の名前 */
const ROLE = { in: '収入の根拠', bill: '請求', unit: '経営で見る単位', pay: '支払', cost: '費用の根拠' };

/** 触れた・離れた（-1） */
type Point = (job: number) => void;
/** 触れると、その業務の球が光る */
const touching = (job: number, point: Point) => ({
  onPointerEnter: () => point(job), onPointerLeave: () => point(-1), onBlur: () => point(-1),
  onFocus: (e: { currentTarget: Element }) => { if (e.currentTarget.matches(':focus-visible')) point(job); },
});
const find = ({ jobs }: IndustryContent, id: string): ScreenInfo | undefined => jobs.flatMap((j) => j.screens).find((s) => s.id === id);

export interface StageProps { content: IndustryContent; look: Look; /** お金の流れに並び替えている */ money: boolean; /** 「目的と測り方」を開いている */ about: boolean; onPoint: Point; /** 業務の画面を開く。screen は画面の id */ onOpen(job: number, screen?: string): void }
interface SideProps extends StageProps {
  /** 選んでいる業態。0 はすべての業務 */
  no: number;
  onStyle(no: number): void; onMoney(): void; onAbout(): void;
  /** 問いを押した。from: 光が出る所（入口の右の端） */
  onAsk(from: DOMRect): void;
  /** 光が走っているか */
  asking: RefObject<number>;
  aboutButton: Ref<HTMLButtonElement>; moneyButton: Ref<HTMLButtonElement>;
}
/** 左の欄 */
export function Side({ content, look, money, about, no, onPoint, onOpen: _, onStyle, onMoney, onAbout, onAsk, asking, aboutButton, moneyButton }: SideProps) {
  const { jobs, overview } = content, go = useRef<HTMLSpanElement>(null), options = useRef<(HTMLButtonElement | null)[]>([]);
  if (!overview) return null;
  const { ask, styles, money: flows } = overview, answer = jobAt(jobs, ask.job), names = ['すべての業務', ...styles.map((s) => s.name)], wall = !about || undefined;
  /** 光が走っている間は、答えの球を光らせたままにする */
  const point: Point = (i) => { if (!asking.current) onPoint(i); };
  const onKey = (e: KeyboardEventOf, k: number) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = (k + step + names.length) % names.length;
    onStyle(to);
    options.current[to]?.focus();
  };
  return (
    <div className="dxm-left dxm-io" data-in="industry" key={content.index}>
      <button type="button" className="dxm-ask" data-wall={(!money && wall) || undefined} data-off={(look.lit && !look.lit.includes(answer)) || undefined} onClick={() => onAsk(go.current!.getBoundingClientRect())} {...touching(answer, point)}
        // 止まったままの指し示す印の下に出てきただけでは、光らせない
        onPointerEnter={undefined} onPointerMove={(e: PointerEventOf) => { if (e.movementX || e.movementY) point(answer); }}>
        <span className="dxm-ask__text"><Phrases parts={ask.text} /></span>
        <span className="dxm-ask__go" ref={go}>{ask.go ?? `${find(content, ask.screen)!.title}を見る`}<Icon d={NEXT} /></span>
      </button>
      <div className="dxm-types" data-wall={(!money && wall) || undefined}>
        <h2 id="dxm-types">貴社に近い業態を選ぶ</h2>
        <div role="radiogroup" aria-labelledby="dxm-types" style={{ '--at': no } as CSSProperties}>
          <i />
          {names.map((name, k) => <button key={name} ref={(el) => { options.current[k] = el; }} type="button" role="radio" aria-checked={k === no} tabIndex={k === no ? 0 : -1} onClick={() => onStyle(k)} onKeyDown={(e) => onKey(e, k)}>{name}</button>)}
        </div>
      </div>
      <div className="dxm-key" data-wall={(money && wall) || undefined}>
        <h2>お金の流れ</h2>
        <p><Phrases parts={['収入と費用が', 'そろうと、', `${flows.unit.text}が`, '見える']} /></p>
        <p data-side="in">{ROLE.in}<Icon d={NEXT} />{ROLE.bill}</p>
        <p data-side="out">{ROLE.cost}<Icon d={NEXT} />{ROLE.pay}</p>
      </div>
      <div className="dxm-ways" data-wall={wall}>
        <button type="button" ref={moneyButton} aria-pressed={money} onClick={onMoney}>{money ? '業務の並びに戻す' : 'お金の流れを見る'}</button>
        <button type="button" ref={aboutButton} aria-expanded={about} onClick={onAbout}>目的と測り方</button>
      </div>
      <p className="sr-only" role="status">{money ? `お金の流れ。${SLOTS.map((s) => `${ROLE[s]}、${flows[s].text}`).join('。')}` : look.style ? `${look.style.name}。関係する業務は、${look.lit!.map((i) => look.names[i]).join('、')}` : 'すべての業務'}</p>
    </div>
  );
}

/** 盤の下。業態を選ぶ前は案内、選ぶと、流れの言葉と最初に見る画面。delays: 業務に光が着くまでの ms */
export function Path({ content, look, money, about, hint, delays, onPoint, onOpen }: StageProps & { /** 案内を出すか */ hint: boolean; delays: readonly number[] }) {
  const { style } = look, first = delays[0] ?? 0, last = delays[delays.length - 1] ?? 0, wall = (!money && !about) || undefined;
  if (!style) return <p className="dxm-foot dxm-io" data-in="industry" data-wall={(hint && wall) || undefined} data-off={!hint || undefined}><span key={content.index}>球を押すと、その業務の画面の例が開きます</span></p>;
  const leg = (last - first) / (style.path.length - 1), ms = (n: number) => `${Math.round(n)}ms`, info = find(content, style.first)!, job = content.jobs.findIndex((j) => j.screens.includes(info));
  return (
    <div className="dxm-foot dxm-io" data-in="industry" data-wall={wall} key={`${content.index}.${style.name}`} style={{ '--from': ms(first - 160) } as CSSProperties}>
      <ol>{style.path.map((p, k) => <li key={p} style={{ '--d': ms(first + leg * k), '--e': ms(first + leg * (k - 0.8)), '--t': ms(leg * 0.8) } as CSSProperties}>{p}</li>)}</ol>
      <button type="button" style={{ '--d': ms(last + 250) } as CSSProperties} onClick={() => onOpen(job, info.id)} {...touching(job, onPoint)}>{info.title}を見る<Icon d={NEXT} /></button>
    </div>
  );
}

/** 兼業の案内。右下 */
export function Also({ content: { overview, index }, money, about, onIndustry }: StageProps & { onIndustry(index: number): void }) {
  const also = overview?.also, to = also ? INDUSTRIES.findIndex((d) => d.id === also.to) : -1;
  return also ? <button type="button" className="dxm-also dxm-io" data-in="industry" key={index} data-wall={(!money && !about) || undefined} onClick={() => onIndustry(to)}><span>{also.when}</span><b>{INDUSTRIES[to].name}<Icon d={NEXT} /></b></button> : null;
}

/** お金の流れの説明 1 つ。n は並びの順（SLOTS） */
export function Caption({ content, look, n }: Pick<StageProps, 'content' | 'look'> & { n: number }) {
  const slot = SLOTS[n], flow = content.overview?.money[slot];
  if (!flow) return null;
  const name = look.names[jobAt(content.jobs, flow.job)];
  return <><small>{ROLE[slot]}</small><b>{flow.text}</b>{!name.startsWith(ROLE[slot]) && <span>{name}</span>}</>;
}

/** 目的と測り方。効果の数字は書かず、何と何を割る・引くかだけを出す */
export function About({ content, look, about, box, onPoint, onClose }: Omit<StageProps, 'onOpen' | 'money'> & { box: Ref<HTMLElement>; onClose(): void }) {
  const { overview, jobs, name } = content;
  if (!overview) return null;
  const { purpose, measure, links, ai, terms } = overview, called = (job: string) => look.names[jobAt(jobs, job)];
  return (
    <section className="dxm-about" ref={box} role="dialog" tabIndex={-1} aria-label={`${name}の目的と測り方`} data-wall={about || undefined}>
      <header><h2><small>{name}</small>目的と測り方</h2><button type="button" className="dxm-round" aria-label="閉じる" onClick={onClose}><Icon d={SHUT} /></button></header>
      <p>{flow(purpose)}</p>
      <section>
        <h3>効果の測り方</h3>
        <ul>{measure.map((m) => <li key={m.name} onPointerEnter={() => onPoint(jobAt(jobs, m.job))} onPointerLeave={() => onPoint(-1)}><b>{m.name}</b><small>{called(m.job)}</small><span>{flow(m.how)}</span></li>)}</ul>
      </section>
      <section><h3>つなぐ相手の候補</h3><p><Phrases parts={links.map((l, i) => (i < links.length - 1 ? `${l}、` : l))} /></p></section>
      <section><h3>AI・自動化の候補</h3><p>{flow(ai.text)}</p><small>{called(ai.job)}</small></section>
      {terms && <a href={terms.url} target="_blank" rel="noopener noreferrer"><span>{flow(terms.label)}</span><Icon d={OUT} /><span className="sr-only">（新しいタブで開きます）</span></a>}
    </section>
  );
}
