/* 左の列の一覧: 探した結果と困りごとの札・「うちもこれ」の並び・同じ仕組みの画面。どれも、選んだ行の画面が右の盤に開く。
   索引（virtual:dxmap-index）と一緒に、3D の用意ができた後か、探す欄に触れたときに読む */
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as KeyboardEventOf, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../../components/layout/nav';
import { INDUSTRIES, numberOf } from '../data';
import { contactPath, linkOf, sheetPath, trip, useTrip } from '../go/trip';
import { flow } from '../result/text';
import type { MockKind } from '../result/types';
import { norm, type Answer, type Found, type Pain } from './finder';
import { KIND_NAMES } from './keys';
import { finder, kinOf } from './ready';
import './lists.css';

export { finder, kinOf };

/** 左の列に出す一覧。text は探した言葉（空なら、困りごとの札） */
export type List = { at: 'find'; text: string } | { at: 'mine' } | { at: 'same'; kind: MockKind };

/** 起きたこと。link は、写せなかったときに手で写してもらうリンク */
export interface Said { key: number; text: string; undo?: boolean; link?: string }

interface Props {
  list: List;
  /** 言葉から引いた結果。言葉が無ければ null */
  answer: Answer | null;
  /** 右の盤に開いている画面の番地 */
  open: string | null;
  onOpen(id: string): void;
  onSearch(text: string): void;
  onIndustry(index: number): void;
  /** 触れている行の業種（-1 で離れた） */
  onPoint(industry: number, keyboard?: boolean): void;
  /** 一番上の行で ↑。探す欄へ戻る */
  onUp(): void;
  say(said: Omit<Said, 'key'>): void;
  /** 題を先に出してあった（MineHead.tsx） */
  still?: boolean;
  /** 順番に見せる。無ければ釦を出さない（狭い画面） */
  onShow?(): void;
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>;
const FLAG = 'M4 14V2.4M4 3h8.2L9.8 5.9l2.4 2.9H4', CROSS = 'M3.5 3.5l9 9M12.5 3.5l-9 9', NEXT = 'M6.2 3.4 10.8 8l-4.6 4.6', UP = 'M8 12.6V3.4M4.4 7 8 3.4 11.6 7', DOWN = 'M8 3.4v9.2M4.4 9 8 12.6 11.6 9';

/** 札に添える言葉。名前や、前に出した言葉と 2 字以上重なるものは除き、3 つまで */
function examples({ name, words }: Pain) {
  const pairs = (s: string) => [...s].slice(1).map((c, i) => s[i] + c), used = new Set(pairs(name)), out: string[] = [];
  for (const w of words) {
    if (out.length > 2) break;
    const g = pairs(w);
    if (w.length > 6 || out.join('').length + w.length > 13 || g.some((x) => used.has(x)) || w[0] === out.at(-1)?.[0]) continue;
    out.push(w);
    for (const x of g) used.add(x);
  }
  return out.join('、');
}
const PAINS = finder.pains.map((p) => ({ name: p.name, count: p.count, words: examples(p) }));

export function Lists(props: Props) {
  const { list, open, onUp } = props, { list: chosen } = useTrip(), box = useRef<HTMLDivElement>(null);
  const [clamp, setClamp] = useState<number | null>(null);
  /** 続きのある一覧は下の端をぼかし、留め具を選んだ行の下の線に合わせる */
  const settle = () => {
    const rows = box.current?.querySelector<HTMLElement>('.dxm-rows'), on = rows?.querySelector<HTMLElement>('[data-on]');
    rows?.toggleAttribute('data-more', rows.scrollHeight - rows.scrollTop - rows.clientHeight > 8);
    const y = rows && on ? on.offsetTop + on.offsetHeight - rows.scrollTop : 0;
    setClamp(rows && on && y > 8 && y < rows.clientHeight + 6 ? rows.offsetTop + y : null);
  };
  const text = list.at === 'find' ? list.text : '';
  useLayoutEffect(() => { const rows = box.current?.querySelector('.dxm-rows'); if (rows) rows.scrollTop = 0; }, [text]);
  // 選んだ行が隠れていたら、真ん中に来るまで送る
  useLayoutEffect(() => {
    const rows = box.current?.querySelector<HTMLElement>('.dxm-rows'), on = rows?.querySelector<HTMLElement>('[data-on]');
    if (rows && on && (on.offsetTop < rows.scrollTop || on.offsetTop + on.offsetHeight * 1.7 > rows.scrollTop + rows.clientHeight)) rows.scrollTop = on.offsetTop - (rows.clientHeight - on.offsetHeight) / 2;
  }, [open]);
  useLayoutEffect(settle, [open, list, chosen]);
  useEffect(() => { const o = new ResizeObserver(settle); o.observe(box.current!); return () => o.disconnect(); }, []);

  /** ↑↓ で前後の行へ。盤が開いていれば、移った行の画面が開く */
  const onKey = (e: KeyboardEventOf<HTMLElement>) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    const all = [...box.current!.querySelectorAll<HTMLElement>('[data-hit]')], i = all.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    e.preventDefault();
    const to = all[i + step];
    if (!to) { if (!i) onUp(); return; }
    to.focus();
    if (open && to.dataset.hit) props.onOpen(to.dataset.hit);
  };
  return (
    <div className="dxm-lists" data-still={props.still || undefined} key={list.at} ref={box} data-open={open ? '' : undefined} onKeyDown={onKey} onScrollCapture={settle}>
      {list.at === 'mine' ? <Mine {...props} /> : list.at === 'same' ? <Same {...props} kind={list.kind} /> : text ? <Results {...props} text={text} /> : <Pains {...props} />}
      <svg className="dxm-lists__clamp" data-on={open && clamp !== null ? '' : undefined} style={{ transform: `translateY(${clamp ?? 0}px)` }} viewBox="0 0 44 56" aria-hidden="true">
        <path d="M13 14h13v28H13a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" fill="#a8741f" /><path d="M26 14h12a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H26z" fill="#dda53b" />
      </svg>
    </div>
  );
}

const Cap = ({ children, after }: { children: ReactNode; after?: ReactNode }) => <div className="dxm-cap"><h2>{children}</h2>{after}</div>;

/** 1 行 = 1 つの画面。困りごとが見出しで、下に画面の名前と業種 */
function Row({ it, n, open, flag, onOpen, onPoint, children }: Pick<Props, 'open' | 'onOpen' | 'onPoint'> & { it: Found; /** 並びの番号。無ければ業種の番号 */ n?: number; /** 「うちもこれ」に入っている印を付けるか */ flag?: boolean; children?: ReactNode }) {
  const on = it.id === open, wide = it.industry < 0;
  return (
    <li data-on={on || undefined}>
      <button type="button" className="dxm-hit" data-hit={it.id} aria-current={on || undefined} onClick={() => onOpen(it.id)}
        onPointerEnter={() => onPoint(it.industry)} onPointerLeave={() => onPoint(-1)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onPoint(it.industry, true); }} onBlur={() => onPoint(-1)}>
        <i data-jp={(wide && n === undefined) || undefined}>{n ?? (wide ? '共' : numberOf(it.industry))}</i>
        <b>{flow(it.pain)}</b>
        <small><span>{it.title}</span><span>{wide ? 'どの業種でも' : INDUSTRIES[it.industry].name}</span></small>
        {flag && <em title="うちもこれに入れた画面"><Icon d={FLAG} /></em>}
      </button>
      {children}
    </li>
  );
}

/** 困りごとの札 */
function Pains({ onSearch, low }: Pick<Props, 'onSearch'> & { /** 数だけの小さい形 */ low?: boolean }) {
  return (
    <>
      <Cap after={!low && <span>画面の例の数</span>}>よくある困りごと</Cap>
      <ul className="dxm-pains" data-low={low || undefined}>
        {PAINS.map((p) => <li key={p.name}><button type="button" data-hit="" onClick={() => onSearch(p.name)}><b>{p.name}</b><i>{p.count}</i>{!low && <small>{p.words}</small>}</button></li>)}
      </ul>
      {!low && <p className="dxm-hint">{flow('「運送 手書き」のように、業種と困りごとを並べても探せます。')}</p>}
    </>
  );
}

function Results({ text, answer, onSearch, onIndustry, ...row }: Props & { text: string }) {
  const { list: chosen } = useTrip(), hits = answer?.hits ?? [], rest = answer?.rest ?? [], about = answer?.about ?? [];
  if (!hits.length) return <None text={text} vague={!!answer?.vague} onSearch={onSearch} />;
  /** 札でつながる画面の見出し */
  const byTag = (head: string) => (about.length === 1 ? `${head}「${about[0]}」の困りごと` : '近い困りごと');
  const industry = answer!.industry >= 0 && !rest.length && hits.every((h) => h.industry === answer!.industry) ? answer!.industry : -1;
  const rows = (list: readonly Found[]) => list.map((it) => <Row key={it.id} it={it} flag={chosen.includes(it.id)} {...row} />);
  return (
    <>
      <Cap after={industry >= 0 && <button type="button" className="dxm-link" onClick={() => onIndustry(industry)}>この業種をひらく<Icon d={NEXT} /></button>}>
        {answer!.loose ? byTag('') : answer!.near ? '近い画面の例' : '当てはまる画面の例'} <b>{hits.length}</b>
      </Cap>
      <ul className="dxm-rows">
        {rows(hits)}
        {rest.length > 0 && <li className="dxm-rows__mid"><h2>{byTag('同じ')} <b>{rest.length}</b></h2></li>}
        {rows(rest)}
      </ul>
    </>
  );
}
function None({ text, vague, onSearch }: Pick<Props, 'onSearch'> & { text: string; /** 中身の語が無い文。無理に当てず、困りごとの札と相談を見せる */ vague: boolean }) {
  if (vague) return (
    <>
      <div className="dxm-none">
        <h2>近い困りごとを選ぶと、<wbr />画面の例が出ます</h2>
        <p>{flow('何から始めるか決まっていなくても、ご相談いただけます。')}</p>
        <Link className="dxm-cta" to={CONTACT_PAGE_PATH}>相談する</Link>
      </div>
      <Pains low onSearch={onSearch} />
    </>
  );
  const near = finder.suggest(text).filter((w) => norm(w) !== norm(text));
  return (
    <>
      <div className="dxm-none">
        <h2>「{text}」に<wbr />合う画面の例は、<wbr />まだありません</h2>
        {near.length > 0 && <><p>近い言葉で探す</p><ul>{near.map((w) => <li key={w}><button type="button" data-hit="" onClick={() => onSearch(w)}>{w}</button></li>)}</ul></>}
        <p>{flow('例が無くても、作れないわけではありません。困りごとの言葉のまま、お聞かせください。')}</p>
        {/* 打った言葉は住所に載せない */}
        <Link className="dxm-cta" to={CONTACT_PAGE_PATH}>この困りごとを相談する</Link>
      </div>
      <Pains low onSearch={onSearch} />
    </>
  );
}

/** 「うちもこれ」の並び */
function Mine({ say, onShow, ...row }: Props) {
  const { list, borrowed } = useTrip(), [moving, setMoving] = useState(false), items = list.flatMap((id) => finder.screen(id) ?? []), n = items.length;
  // 押した釦が消えたり押せなくなったりしたら、フォーカスを隣の釦へ移す
  const box = useRef<HTMLDivElement>(null), pressed = useRef<{ row: number; by?: 1 | -1 } | null>(null);
  useLayoutEffect(() => {
    const was = pressed.current;
    pressed.current = null;
    if (!was) return;
    const all = [...box.current!.querySelectorAll('.dxm-rows > li')], row = all[Math.min(was.row, all.length - 1)], keys = [...(row?.querySelectorAll<HTMLButtonElement>('.dxm-move button, .dxm-drop') ?? [])];
    ((was.by === 1 ? keys.reverse() : keys).find((b) => !b.disabled) ?? box.current!.querySelector<HTMLElement>('.dxm-none button'))?.focus({ preventScroll: true });
  }, [list]);
  const move = (id: string, k: number, by: 1 | -1) => { pressed.current = { row: k + by, by }; trip.move(id, by); };
  const drop = ({ id, title }: Found, k: number) => { pressed.current = { row: k }; trip.toggle(id); say({ text: `「${title}」を外しました`, undo: true }); };
  const clear = () => { pressed.current = { row: 0 }; trip.clear(); say({ text: `${n > 1 ? `${n}つを全部` : ''}外し、この端末からも消しました`, undo: true }); };
  const copy = async () => {
    const link = linkOf(list);
    try { await navigator.clipboard.writeText(link); say({ text: `リンクを写しました。選んだ${n}つの画面がひらきます` }); } catch { say({ text: 'このリンクを写してください', link }); }
  };
  /** 狭い画面では、端末の共有を開く。無ければリンクを写す */
  const send = async () => { if (!navigator.share) { await copy(); return; } try { await navigator.share({ title: '中小企業DXマップ', text: `選んだ${n}つの画面の例`, url: linkOf(list) }); } catch { /* 共有をやめた */ } };
  return (
    <div className="dxm-lists__mine" ref={box}>
      <h1>うちもこれ</h1>
      {n > 0 && <p className="dxm-lists__lead">{flow(borrowed ? `もらったリンクの、${n}つの画面です` : `${n}つの画面。この端末の中だけに残ります`)}</p>}
      {n > 0 ? (
        <>
          <Cap after={<span className="dxm-cap__go">{n > 1 && <button type="button" className="dxm-link" aria-pressed={moving} onClick={() => setMoving(!moving)}>{moving ? '並べ替えを終える' : '順番を変える'}</button>}<button type="button" className="dxm-link" onClick={clear}>全部外す</button></span>}>見せる順</Cap>
          <ul className="dxm-rows" data-moving={moving || undefined}>
            {items.map((it, k) => (
              <Row key={it.id} it={it} n={k + 1} {...row}>
                {moving
                  ? <span className="dxm-move"><button type="button" aria-label={`${it.title}を前へ`} disabled={!k} onClick={() => move(it.id, k, -1)}><Icon d={UP} /></button><button type="button" aria-label={`${it.title}を後ろへ`} disabled={k === n - 1} onClick={() => move(it.id, k, 1)}><Icon d={DOWN} /></button></span>
                  : <button type="button" className="dxm-drop" aria-label={`${it.title}を外す`} onClick={() => drop(it, k)}><Icon d={CROSS} /></button>}
              </Row>
            ))}
          </ul>
          <div className="dxm-acts">
            {onShow ? <button type="button" className="dxm-go" onClick={onShow}>順番に見せる</button> : <button type="button" className="dxm-go" onClick={() => void send()}>選んだ画面を人に送る</button>}
            <div>
              <a className="dxm-line" href={sheetPath(list)} target="_blank" rel="noopener">A4の1枚にする<span className="sr-only">（新しいタブで開きます）</span></a>
              {onShow && <button type="button" className="dxm-line" onClick={() => void copy()}>リンクを写す</button>}
            </div>
            <Link className="dxm-cta" to={contactPath(CONTACT_PAGE_PATH, list)}>この{n > 1 ? `${n}つ` : '画面'}を相談する</Link>
          </div>
        </>
      ) : (
        <div className="dxm-none">
          <p>{flow('画面の例の「うちもこれ」を押すと、ここに並びます。人に見せる順にも、送るリンクにも、A4の1枚にもなります。')}</p>
          {trip.canUndo() && <button type="button" className="dxm-line" onClick={() => { pressed.current = { row: 0 }; trip.undo(); }}>外した並びを元に戻す</button>}
        </div>
      )}
    </div>
  );
}

/** 同じ仕組みの画面を、業種の順に */
function Same({ kind, ...row }: Props & { kind: MockKind }) {
  const { list: chosen } = useTrip(), all = finder.sameKind(kind);
  return (
    <>
      <h1>{KIND_NAMES[kind]}</h1>
      <p className="dxm-lists__lead">{flow('同じ仕組みを、業種の項目と言葉に合わせて作り替えた例です')}</p>
      <Cap>この仕組みの画面がある業種 <b>{new Set(all.map((s) => s.industry)).size}</b></Cap>
      <ul className="dxm-rows">{all.map((it) => <Row key={it.id} it={it} flag={chosen.includes(it.id)} {...row} />)}</ul>
    </>
  );
}

/** 起きたことの 1 行。取り消せるものには「元に戻す」を付ける */
export function Note({ said, onUndo }: { said: Said | null; onUndo(): void }) {
  const link = useRef<HTMLInputElement>(null);
  useEffect(() => { link.current?.select(); }, [said]);
  // 「元に戻す」にフォーカスがあるまま消えたら、並びの先頭か、開いている盤へ移す
  const held = useRef(false);
  useLayoutEffect(() => {
    if (!held.current || document.activeElement !== document.body) return;
    held.current = false;
    [...document.querySelectorAll<HTMLElement>('.dxm-lists .dxm-drop, .dxm-lists .dxm-move button:not(:disabled), .dxm-panel .dxm-close, .dxm-lists [data-hit], .dxm-find input')].find((el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')?.focus({ preventScroll: true });
  }, [said]);
  return (
    <div className="dxm-said" role="status" data-on={said ? '' : undefined} onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }}>
      {said && <><p>{flow(said.text)}</p>{said.undo && <button type="button" className="dxm-link" onClick={onUndo}>元に戻す</button>}{said.link && <input ref={link} readOnly value={said.link} aria-label="リンク" />}</>}
    </div>
  );
}
