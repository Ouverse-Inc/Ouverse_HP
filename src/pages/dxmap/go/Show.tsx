/* 順番に見せる。選んだ画面を、今の紙 → 画面 → 結果 の 3 拍で進める。
   左の列は、その画面の話。右の台は、盤の中の紙と画面（paper/Duo.tsx）を 1.14 倍にした物。「次へ」「戻る」は、いつでも同じ場所で 1 拍ずつ。
   紙や画面を直に触ったとき（主ボタンを押す・指で拭く）は、拍の方が合わせて動く */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Phrases } from '../../../components/legal/JpText';
import { loadScreen, type Progress, type ScreenInfo } from '../content';
import { INDUSTRIES } from '../data';
import { finder } from '../find/ready';
import { Duo, type DuoGrip } from '../paper/Duo';
import type { Side } from '../paper/lever';
import { loadPaper, readAhead } from '../paper/load';
import { calm } from '../result/motion';
import { flow } from '../result/text';
import '../panel.css';
import './show.css';

const BEATS = ['今の紙', '画面', '結果'] as const, PAPER = 0, SCREEN = 1, RESULT = 2;
/** 1440×810 の盤の中の px に対する、台の大きさ */
const ZOOM = 1.14;
/** 画面に替わってから、主ボタンを押すまで */
const PRESS_MS = 260;

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 16 16" aria-hidden="true"><path d={d} /></svg>;
const BACK = 'M9.8 3.4 5.2 8l4.6 4.6', NEXT = 'M6.2 3.4 10.8 8l-4.6 4.6', CROSS = 'M3.5 3.5l9 9M12.5 3.5l-9 9';

export default function Show({ list, onEnd }: { list: readonly string[]; onEnd(): void }) {
  const items = useMemo(() => list.flatMap((id) => finder.screen(id) ?? []), [list]), count = items.length;
  /** 何拍目か。1 つの画面が 3 拍 */
  const [n, setN] = useState(0), at = Math.floor(n / 3), beat = n % 3, it = items[at];
  const [dark, setDark] = useState(false);
  const [infos, setInfos] = useState<readonly ScreenInfo[] | null>(null), info = infos?.[at];
  const next = useRef<HTMLButtonElement>(null), box = useRef<HTMLElement>(null), end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });

  // 1 枚目の紙がそろってから始め、残りの紙は見せている間に読んでおく。紙が読めないときは画面から見せる
  useEffect(() => {
    const stop = new AbortController(), alive = () => !stop.signal.aborted;
    Promise.all(items.map(async (s) => (await loadScreen(s.id))!.info)).then(async (all) => {
      await loadPaper(all[0]).catch(() => { /* 画面から */ });
      if (!alive()) return;
      setInfos(all);
      void readAhead(all, stop.signal);
    }).catch(() => { if (alive()) end.current(); });
    return () => stop.abort();
  }, [items]);

  // 出ている間、下のページは触れない。終わったら、元の所へ焦点を返す
  useLayoutEffect(() => {
    const from = document.activeElement as HTMLElement | null, under = document.querySelector('main');
    if (under) under.inert = true;
    next.current!.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    return () => { if (under) under.inert = false; from?.focus({ preventScroll: true }); };
  }, []);

  const step = useCallback((by: 1 | -1) => { const to = n + by; if (to >= count * 3) onEnd(); else if (to >= 0) setN(to); }, [n, count, onEnd]);
  useEffect(() => {
    /** 空白のキーで押せる物の上では、その物を押す */
    const held = (e: KeyboardEvent) => { const on = (e.target as Element).closest('button, a, input'); return !!on && !on.matches('.dxm-show__next, .dxm-show__back'); };
    const onKey = (e: KeyboardEvent) => {
      // 下のページのキー（探す・元に戻す・1 つ戻る）を働かせない
      if (e.ctrlKey || e.metaKey || e.altKey) { e.stopPropagation(); return; }
      const take = () => { e.preventDefault(); e.stopPropagation(); };
      if (dark) { take(); if (!e.repeat && e.key !== 'Shift') setDark(false); return; }
      if (e.key === '.' || e.key === 'b') { take(); setDark(true); return; }
      if (e.key === 'Escape') { take(); onEnd(); return; }
      if (e.key === 'Tab') {
        // 端まで来たら反対の端へ。下のページやブラウザの枠へは出さない
        const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select, textarea, summary, [tabindex="0"]')].filter((el) => !el.closest('[inert]') && el.tabIndex >= 0 && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
        const on = all.indexOf(document.activeElement as HTMLElement);
        if (on < 0 || on === (e.shiftKey ? 0 : all.length - 1)) { take(); all.at(e.shiftKey ? -1 : 0)?.focus({ preventScroll: true }); }
        return;
      }
      if ((e.target as Element).closest('input') || (e.key === ' ' && held(e))) return;
      const by = { ArrowRight: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, PageUp: -1 }[e.key];
      if (by) { take(); if (!e.repeat) { next.current!.focus({ preventScroll: true, focusVisible: false } as FocusOptions); step(by as 1 | -1); } } else if (e.key === 'Home') { take(); setN(0); }
    };
    // 空白のキーは、離したときにボタンを押すブラウザがある
    const onUp = (e: KeyboardEvent) => { if (e.key === ' ' && (dark || !held(e))) e.preventDefault(); };
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', onUp, true);
    return () => { removeEventListener('keydown', onKey, true); removeEventListener('keyup', onUp, true); };
  }, [dark, step, onEnd]);

  // 題を全部並べて入らなければ、今のものだけ題を出す
  const run = useRef<HTMLDivElement>(null), [many, setMany] = useState(count > 4);
  useLayoutEffect(() => {
    const el = run.current!, fit = () => { delete el.dataset.many; const over = count > 4 || el.scrollWidth > el.clientWidth + 1; el.toggleAttribute('data-many', over); setMany(over); };
    fit();
    void document.fonts.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [count]);

  const last = n === count * 3 - 1, after = items[at + 1], act = info?.act;
  return createPortal(
    <section className="dxm dxm-show" role="dialog" aria-modal="true" aria-label="順番に見せる" ref={box}>
      <p className="dxm-show__no" aria-label={`${count}つのうち${at + 1}つめ`}><b>{at + 1}</b><span>／{count}</span></p>
      <div className="dxm-show__talk">
        <p>{it.industry < 0 ? 'どの業種でも' : INDUSTRIES[it.industry].name}</p>
        <h2>{flow(it.pain)}</h2>
        {info && act && (
          <div aria-live="polite">
            {beat === RESULT ? (
              <>
                <h3>「{act.touch}」を押すと</h3><p>{flow(act.after.say)}</p>
                <h3>次の業務へ渡るもの</h3><p>{act.next.job}へ、<wbr />{flow(act.next.what)}</p>
              </>
            ) : beat === SCREEN ? <><h3>こう変わる</h3><p><Phrases parts={info.change} /></p></> : <><h3>今の困りごと</h3><p><Phrases parts={info.trouble} /></p></>}
          </div>
        )}
      </div>
      <div className="dxm-show__head">
        <h1>{it.title}</h1>
        <div role="group" aria-label="紙・画面・結果">
          {BEATS.map((name, i) => <button key={name} type="button" aria-current={i === beat ? 'step' : undefined} onClick={() => setN(at * 3 + i)}>{name}</button>)}
        </div>
      </div>
      <button type="button" className="dxm-show__end" onClick={onEnd}>終わる<Icon d={CROSS} /></button>
      <div className="dxm-show__well dxm">{info && <Scene key={info.address} info={info} beat={beat} onBeat={(b) => setN(at * 3 + b)} />}</div>
      <button type="button" className="dxm-show__back" onClick={() => { if (n) step(-1); else onEnd(); }}><Icon d={BACK} />戻る</button>
      <div className="dxm-show__run" role="group" aria-label="見せる順" ref={run} data-many={many ? '' : undefined}>
        {items.map((s, i) => <button key={s.id} type="button" aria-label={`${i + 1}。${s.title}`} aria-current={i === at || undefined} onClick={() => setN(i * 3)}><i>{i + 1}</i><span>{s.title}</span></button>)}
      </div>
      <button type="button" className="dxm-show__next" ref={next} onClick={() => step(1)}>{last ? '並びに戻る' : <>{beat === PAPER ? '画面を見る' : beat === SCREEN ? '結果を見る' : `次は、${after.title}`}<Icon d={NEXT} /></>}</button>
      {/* 話に戻ってもらうための幕。何かのキーか、押すと開く */}
      {dark && <div className="dxm-show__dark" onClick={() => setDark(false)} />}
    </section>, document.body);
}

/** 右の台。拍に合わせて、紙と画面を替え、主ボタンを押す */
function Scene({ info, beat, onBeat }: { info: ScreenInfo; beat: number; onBeat(beat: number): void }) {
  const [layer, setLayer] = useState<HTMLElement | null>(null), grip = useRef<DuoGrip>(null);
  /** 台が今いる拍。台の方から変わったときは、beat より先に変わる */
  const now = useRef(beat), begun = useRef(false), paperSeen = useRef(false), step = useRef<Progress['step']>('before');
  const lead = (to: number) => { if (now.current === to) return; now.current = to; onBeat(to); };
  useEffect(() => {
    if (!layer) return;
    const first = !begun.current;
    begun.current = true;
    // 始まりが紙と画面のときは、Duo が opening のとおりに出す
    if (first ? beat !== RESULT : now.current === beat) return;
    now.current = beat;
    if (beat === PAPER) { grip.current!.show('paper'); return; }
    let timer = 0;
    grip.current!.show('screen', () => {
      if (beat === SCREEN) grip.current!.turn(false); else timer = window.setTimeout(() => grip.current?.turn(true), calm() ? 0 : PRESS_MS);
    });
    return () => clearTimeout(timer);
  }, [layer, beat]);

  const onSide = (side: Side) => {
    // 出したときは、紙を敷く前に 1 回だけ画面の側になる
    if (side === 'paper') { paperSeen.current = true; lead(PAPER); } else if (now.current === PAPER && paperSeen.current) lead(SCREEN);
  };
  const onProgress = ({ step: to }: Progress) => {
    const was = step.current;
    step.current = to;
    if (to === was) return;
    if (to !== 'before') lead(RESULT); else if (now.current === RESULT) lead(SCREEN);
  };
  const opening = useRef({ by: beat === PAPER ? 'paper' : 'screen' } as const);
  return (
    <div className="dxm-pair">
      <div className="dxm-screen"><Duo info={info} zoom={ZOOM} opening={opening.current} layer={layer} onSide={onSide} onProgress={onProgress} onNext={() => { /* 「この後」は左の列に書く（show.css で隠す） */ }} grip={grip} /></div>
      <div className="dxm-paper" ref={setLayer} />
    </div>
  );
}
