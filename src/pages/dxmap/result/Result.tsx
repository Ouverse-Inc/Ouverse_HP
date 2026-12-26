/* 6 つの専用の画面（built）の決まりより先に読む */
import './result.css';
import { useCallback, useContext, useEffect, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ComponentType, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { Well, scrollerOf } from '../page';
import type { Arrival, Progress, ScreenInfo } from '../content';
import { BUILT_VIEWS } from './built';
import { KINDS } from './kinds';
import { BoardKey } from './kinds/Board';
import { OUT, T, calm, extra, later, play, run, shift, snap, stop, type Snap } from './motion';
import { FICTION, Narrow, Sign, cls } from './parts';
import { Paper } from './Paper';
import { Phone } from './Phone';
import { flow } from './text';
import type { KindProps, MockKind } from './types';

const PhoneIcon = () => <svg className="ic" viewBox="0 0 18 18" aria-hidden="true"><path d="M5.5 2h7v14h-7zM8 13.6h2" /></svg>;
const PaperIcon = () => <svg className="ic" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 2.5h6.5l3 3v10h-9.5zM11 2.5v3h3M7 9h4.5M7 12h4.5" /></svg>;

/** 中身の幅と、1440×810 の 1px が何 px か（result.css・panel.css の --u と同じ式）。m は縦に積む狭い画面 */
interface Size { w: number; u: number; m: boolean }
const unit = (well: number, zoom = 1): Omit<Size, 'w'> => ({ m: well > 0, u: well ? 1 : zoom * Math.min(innerWidth / 1440, innerHeight / 810) });
/** 送っている枠の上の端（窓なら 0） */
const topOf = (box: Element) => (box === document.scrollingElement ? 0 : box.getBoundingClientRect().top);
/** 測る前の見当。盤の左右の余白を引く。ほとんどの画面で、測った値と同じになる */
const guess = (well: number, zoom?: number): Size => { const { m, u } = unit(well, zoom); return { m, u, w: well || (zoom ? 935 * u : innerWidth - 504 * u) }; };

export interface ResultProps {
  info: ScreenInfo;
  /** 前の業務から届いたもの */
  from?: Arrival;
  /** 履歴から戻ってきたときの、前の続き */
  start?: Progress;
  /** 進み具合が変わった。delay は「この後」が出るまでの時間、pressed は押した瞬間か */
  onProgress(now: Progress, delay: number, pressed: boolean): void;
  /** 次の業務へ */
  onNext(): void;
  /** 順番に見せるときだけ: 1440×810 の何倍の大きさで出すか（go/show.css の盤の --u と同じ） */
  zoom?: number;
}
/** 紙と見比べる側（paper/Duo.tsx）から使う */
export interface ResultGrip extends Omit<Size, 'w'> { root: HTMLElement; /** 押す前のまま */ fresh: boolean; /** 動きを付けずに、押す前へ戻す */ reset(): void; /** 主ボタンを押した後・押す前にする。もうそうなっていれば何もしない */ turn(done: boolean): void }
const START: Progress = { step: 'before', open: true };

/** 画面の例と、ボタンを押した結果。before → done →（相手の返事）reply。
    画面はいつも状態から描き直し、動きは前の姿との差を motion.ts が後から足す */
export function Result({ info, from, start = START, onProgress, onNext, zoom, grip }: ResultProps & { grip: Ref<ResultGrip> }) {
  const { act, body } = info, { after } = act, { notice, doc } = after;
  const [now, setNow] = useState(start), { step, open } = now, done = step !== 'before';
  /** 狭い画面で、知らせの帯をしまった */
  const [hidden, setHidden] = useState(false);
  /** 届いた物の札。1 回押したら消す */
  const [arrived, setArrived] = useState(from);
  /** 作り込みの画面で、つまみを動かした間の帯の文 */
  const [said, setSaid] = useState<string | null>(null);
  const well = useContext(Well), [size, setSize] = useState(() => guess(well, zoom)), { m, u } = size;
  const root = useRef<HTMLDivElement>(null), main = useRef<HTMLButtonElement>(null), opener = useRef<HTMLButtonElement>(null), live = useRef<HTMLParagraphElement>(null);
  const sayId = useId();
  const tel = done && !!notice && !hidden, w = size.w - (m ? 28 : tel ? 246 * u : 0);

  const $ = <E extends Element = HTMLElement>(q: string) => root.current!.querySelector<E>(q);
  const speak = (text: string) => { live.current!.textContent = ''; requestAnimationFrame(() => { if (live.current) live.current.textContent = text; }); };
  /** 狭い画面: 知らせの帯が結果の文にかぶらない所まで、白い面を下げる */
  const push = useCallback(() => {
    const el = root.current!, phone = el.querySelector<HTMLElement>('.phone');
    el.style.setProperty('--push', '0px');
    if (phone && well) { const box = scrollerOf(el); el.style.setProperty('--push', `${Math.max(0, Math.ceil(phone.offsetTop + phone.offsetHeight + 10 - (el.getBoundingClientRect().top - topOf(box) + box.scrollTop)))}px`); }
  }, [well]);

  // 幅が変わったら、動きをやめて最後の姿で組み直す
  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setSize((was) => {
      const next = { ...unit(well, zoom), w: el.clientWidth };
      if (Math.abs(next.w - was.w) < 1 && Math.abs(next.u - was.u) < 0.001 && next.m === was.m) return was;
      stop();
      el.classList.remove('was-on', 'spot');
      return next;
    });
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => { watch.disconnect(); stop(); };
  }, [well, zoom]);
  useLayoutEffect(push, [push, size]);

  // 前の業務から来たときと、履歴から戻ったとき: 届いた物を見せ、焦点を主ボタンへ移す
  const first = useRef({ start, from, onProgress, title: info.title, idle: act.idle });
  useEffect(() => {
    const { start, from, onProgress, title, idle } = first.current;
    onProgress(start, 0, false);
    if (!from && start === START) return;
    main.current!.focus({ preventScroll: true });
    speak(`${title}。${from ? `${from.job}から${from.what}が届いています` : idle}`);
    if (from) run(root.current!.querySelector('.l2'), [{ opacity: 0, transform: 'translateX(-24px)' }], { duration: 320, delay: 160, easing: OUT });
  }, []);

  /** 変わった所を見せる。前の値を少しの間だけ出し、ほかの行を沈める */
  const reveal = (n: number) => {
    const { classList } = root.current!;
    classList.add('was-on');
    if (!calm()) { classList.add('spot'); later(T.spot + n, () => classList.remove('spot')); }
    later(T.was + n, () => classList.remove('was-on'));
  };
  /** 狭い画面: 変わった行が見えていなければ、見える所まで送る量 */
  const seek = () => {
    const hit = $('.body .hit');
    if (!hit) return 0;
    const box = scrollerOf(hit), foot = topOf(box) + box.clientHeight, r = hit.getBoundingClientRect(), head = $('.head')!.getBoundingClientRect(), phone = $('.phone'), top = topOf(box) + (phone ? phone.offsetTop + phone.offsetHeight + 8 : parseFloat(getComputedStyle(root.current!).scrollMarginTop) + 12);
    const y = r.bottom > foot - 16 ? Math.min(r.bottom - foot + 24, head.top - top) : head.top < top ? head.top - top : 0;
    return Math.abs(y) > 4 ? y : 0;
  };
  /** 書類は、上の帯の下から 1 枚すべり出る。しまうときは同じ所へ戻る */
  const slip = (show: boolean) => {
    const far = m ? 'translateY(104%)' : 'translateY(-104%)', paper = $('.paper');
    if (show) run(paper, [{ transform: far }], { duration: T.paper, delay: m ? 0 : 60, easing: OUT });
    else run(paper, [{ transform: 'none', visibility: 'visible' }, { transform: far, visibility: 'visible' }], { duration: 220 });
  };
  /** スマホのボタンの外へ、輪が 2 回だけ広がる */
  const nudge = () => { for (const k of [0, 1]) run($('.halo'), [{ opacity: 0.9, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.07,1.34)' }], { duration: 900, delay: 1300 + k * 1100, easing: 'ease-out' }); };
  /** 文は、同じ場所で入れ替わる */
  const reword = (old: HTMLElement, lift: string) => {
    const line = $('.l1')!, cur = line.querySelector('.cur')!;
    if (!calm() && old.textContent !== cur.textContent) {
      old.className = 'old';
      old.setAttribute('aria-hidden', 'true');
      line.append(old);
      const off = extra(old);
      run(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'both' });
      later(130, off);
      run(cur, [{ opacity: 0 }], { duration: 180, delay: 60 });
    }
    if (lift !== getComputedStyle(line).transform) run(line, [{ transform: lift }], { duration: 260 });
  };

  const change = (step: Progress['step']) => {
    const el = root.current!, was: Snap = snap(el), old = $('.cur')!.cloneNode(true) as HTMLElement, lift = getComputedStyle($('.l1')!).transform, go = !done, back = step === 'before', next = { step, open: back || open };
    /** 相手の返事で、中身がもう一度変わる */
    const again = step === 'reply' && !!after.replied;
    stop();
    el.classList.remove('was-on', 'spot');
    if (go || again) el.classList.add('was-on');
    flushSync(() => { setNow(next); setHidden(false); setArrived(undefined); setSaid(null); });
    push();
    reword(old, lift);
    let wait = 0;
    if (go) {
      const wide = !!notice && !m, n = play(el, was, { wide, small: m, lead: notice && m ? 200 : 60 });
      wait = n + 120;
      reveal(n);
      run($('.next'), [{ opacity: 0, transform: 'translateX(-12px)' }], { duration: 260, delay: wait, easing: OUT });
      if (notice) {
        if (m) run($('.phone'), [{ transform: 'translateY(-110%)' }], { duration: 320, easing: OUT });
        else {
          run($('.phone'), [{ transform: `translateX(${264 * u}px)` }], { duration: T.shrink });
          run($('.msg'), [{ transform: 'translateY(-108%)' }], { duration: T.msg, delay: T.shrink, easing: OUT });
        }
        nudge();
      }
      if (doc) slip(true);
      speak(after.say + (notice ? `。${notice.to}のスマホに知らせが届きました` : doc ? `。${doc.title}ができました` : ''));
    } else if (back) {
      play(el, was, { wide: !!notice && !m, small: m, dur: T.back, mark: false });
      speak(`元に戻しました。${act.idle}`);
    } else {
      run($('.l2'), [{ opacity: 0, transform: 'translateX(56px)' }], { duration: 340, delay: 90, easing: OUT });
      run($('.yes'), [{ opacity: 0 }], { duration: 160 });
      const n = play(el, was, { small: m, mark: again, lead: 60 });
      if (again) reveal(n);
      speak(notice!.back);
    }
    onProgress(next, wait, go);
    if (m) {
      const y = go ? seek() : 0;
      shift(was);
      if (y) scrollerOf(el).scrollBy({ top: y, behavior: calm() ? 'auto' : 'smooth' });
    }
  };

  useImperativeHandle(grip, () => ({
    m, u, root: root.current!, fresh: !done && said === null && !arrived,
    reset() {
      if (!done && said === null && !arrived) return;
      stop();
      root.current!.classList.remove('was-on', 'spot');
      flushSync(() => { setNow(START); setArrived(undefined); setSaid(null); });
      push();
      onProgress(START, 0, false);
    },
    turn(to) { if (to !== done) change(to ? 'done' : 'before'); },
  }));

  const toggle = useCallback((open: boolean) => {
    const next: Progress = { step: 'done', open };
    flushSync(() => setNow(next));
    slip(open);
    onProgress(next, 0, false);
    if (!open) opener.current!.focus({ preventScroll: true });
    // slip は m だけを見る
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m, onProgress]);
  // 書類が開いている間の Esc は、書類だけをしまう（盤は閉じない）。出典の板の中の Esc は、板のもの。盤を閉じた後の Esc は、業種を出るためのもの
  const shown = done && !!doc && open;
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape' || (e.target as Element).closest?.('.dxm-sources') || !root.current!.closest('[data-open]')) return; e.preventDefault(); e.stopPropagation(); toggle(false); };
    addEventListener('keydown', onKey, true);
    return () => removeEventListener('keydown', onKey, true);
  }, [shown, toggle]);

  /** 狭い画面: 知らせの帯をしまう */
  const hide = () => {
    const end = () => { const was = snap(root.current!); flushSync(() => setHidden(true)); push(); shift(was); }, a = run($('.phone'), [{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 220, fill: 'both' });
    if (a) a.finished.then(end, () => { /* 途中で別の所を押した */ }); else end();
    main.current!.focus({ preventScroll: true });
  };

  const second = step === 'reply' ? <><Sign is="ok" /><span>{notice!.back}</span></> : arrived && !done ? <span>{arrived.job}から<b>「{arrived.what}」</b>が届いています</span> : null;
  return (
    <div className="res" ref={root} data-tel={tel || undefined}>
      <div className="ground" data-fs="地" />
      <div className="head">
        <div className={cls('tx', !!second && 'two')}>
          <p className="l1" id={sayId}><span className="cur">{flow(said ?? (done ? after.say : act.idle))}</span></p>
          <p className={cls('l2', step !== 'reply' && 'from')}>{second}</p>
        </div>
        <div className="bt" data-f="押す">
          {done && doc && <button ref={opener} type="button" className="un open" aria-expanded={open} onClick={() => toggle(!open)}><PaperIcon /><span>{open ? '書類をしまう' : '書類を開く'}</span></button>}
          {/* 2 回続けて押しても、1 回に数える */}
          <button ref={main} type="button" className={cls('main', done ? 'un' : 'go')} aria-describedby={sayId} onClick={(e) => { if (e.detail < 2) change(done ? 'before' : 'done'); }}>{done ? '元に戻す' : <>{notice ? <PhoneIcon /> : doc && <PaperIcon />}<span>{act.touch}</span></>}</button>
        </div>
      </div>
      {done && doc && <Paper doc={doc} open={open} onShut={() => toggle(false)} />}
      {tel && <Phone notice={notice!} answered={step === 'reply'} onAnswer={() => { if (step === 'done') change('reply'); }} onHide={hide} />}
      <div className="body"><Narrow.Provider value={m}><Body info={info} step={step} m={m} w={w} u={u} tel={tel} moved={said !== null} onSay={setSaid} /></Narrow.Provider></div>
      <div className="strip">
        {done ? <button type="button" className="next" onClick={onNext}><span>この後、<b>{act.next.job}</b>に<b>「{flow(act.next.what)}」</b>{'\u2060'}が届きます</span><i><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.2 3.6 10.6 8l-4.4 4.4" /></svg></i></button>
          : 'mock' in body && body.mock.kind === 'board' && <BoardKey b={body.mock.mock} a={body.mock.after.mock ?? body.mock.mock} />}
        <span className="fic" data-f="断り">{FICTION}</span>
      </div>
      <p className="sr" aria-live="polite" ref={live} />
    </div>
  );
}

interface BodyProps extends Size { info: ScreenInfo; step: Progress['step']; tel: boolean; moved: boolean; onSay(text: string): void }
function Body({ info: { body }, step, m, w, u, tel, moved, onSay }: BodyProps) {
  const d = step !== 'before';
  if ('built' in body) {
    const View = BUILT_VIEWS[body.built];
    return <View key={body.built} d={d} m={m} tel={tel && !m} moved={moved} onSay={onSay} />;
  }
  const { kind, mock, after, result } = body.mock, second = step === 'reply' && after.replied;
  // 種類と中身の組は Mock 型が守っている
  const View = KINDS[kind] as unknown as ComponentType<KindProps<MockKind>>;
  return <View b={(second && after.mock) || mock} a={(second || after.mock) ?? mock} d={d} m={m} w={w} u={u} sent={result === 'notify'} />;
}
