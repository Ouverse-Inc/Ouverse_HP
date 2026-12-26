import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { calm } from '../result/motion';
import { Result, type ResultGrip, type ResultProps } from '../result/Result';
import type { Page } from './compose';
import { fly, type Ball, type Flight, type Route } from './flight';
import { makeLever, type Lever, type Side } from './lever';
import { loadPaper, paperKit, readAhead, type PaperKit } from './load';
import { first } from './once';

/** 盤を開いたときの見せ方。fly: 業務の球から紙が飛んでくる / paper: 紙から / screen: 画面から */
export type Opening = { by: 'fly'; route: Route; ball(): Ball | null } | { by: 'paper' | 'screen' };
export interface DuoGrip { show(side: Side, done?: () => void): void; /** 画面の主ボタンを押した後・押す前にする */ turn(done: boolean): void }
export interface DuoProps extends ResultProps { opening: Opening; /** 紙を置く層。盤の窓の外に置く（飛んでいる紙が切れないように） */ layer: HTMLElement | null; onSide(side: Side): void; grip: Ref<DuoGrip> }

/** 紙から見せるときと、紙が飛んでくるときに、紙の一式を待つ一番長い時間 */
const WAIT_MS = 700;
/** 初めての合図（狭い画面）。つまみが少し動いて戻る。端末ごとに 1 回だけ */
const NUDGED = 'dxm-nudged', NUDGE = { wait: 520, to: 0.18, ms: 450, hold: 160 };

/** いまの紙と、これからの画面。同じ場所に重ね、つまみの左を画面、右を紙にする。
    紙はいつもボタンを押す前の姿なので、紙へ動かし始めたら、画面も押す前に戻す */
export function Duo({ opening, layer, onSide, grip, ...result }: DuoProps) {
  const { info } = result;
  const [sheet, setSheet] = useState<{ kit: PaperKit; page: Page } | null>(null);
  const duo = useRef<HTMLDivElement>(null), screen = useRef<HTMLDivElement>(null), screenIn = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), paperIn = useRef<HTMLDivElement>(null), leverBox = useRef<HTMLDivElement>(null), knob = useRef<HTMLButtonElement>(null);
  const shade = useRef<HTMLElement>(null), gloss = useRef<HTMLElement>(null), plain = useRef<HTMLElement>(null), flown = useRef<HTMLDivElement>(null);
  /** 初めての合図を出すまでの待ち */
  const nudge = useRef(0);
  const home = useRef<ResultGrip>(null), lever = useRef<Lever | null>(null), flight = useRef<Flight | null>(null);
  /** 画面を測り直して、紙を書き直す必要がある */
  const stale = useRef(true), latest = useRef({ opening, onSide });
  useEffect(() => { latest.current = { opening, onSide }; });

  /** 画面を読んで、紙を書く。一式がまだ読めていなければ false */
  const write = useRef((): boolean => false);
  write.current = () => {
    const kit = paperKit(info), now = home.current;
    if (!kit || !now) return false;
    if (!stale.current) return true;
    now.reset();
    const { root, u, m } = now;
    stale.current = false;
    flushSync(() => setSheet({ kit, page: kit.compose(root, info, u, m) }));
    return true;
  };

  useLayoutEffect(() => {
    if (!layer) return;
    const stop = new AbortController(), { signal } = stop, box = duo.current!;
    const handle = lever.current = makeLever({ duo: box, screen: screen.current!, screenIn: screenIn.current!, paper: paper.current!, paperIn: paperIn.current!, lever: leverBox.current!, knob: knob.current! }, {
      signal,
      onSide: (to) => {
        screen.current!.inert = to === 'paper';
        paper.current!.inert = to === 'screen';
        latest.current.onSide(to);
      },
      onLeave: () => {
        if (!paperKit(info)) return false;
        home.current!.reset();
        return write.current();
      },
      paper: { ready: () => !!paperKit(info), load: () => loadPaper(info) },
    });
    /** 紙の層を、画面と同じ場所に合わせる */
    const place = () => {
      let x = 0, y = 0;
      for (let e: HTMLElement | null = box; e && e !== layer.parentElement; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; }
      Object.assign(layer.style, { left: `${x}px`, top: `${y}px`, width: `${box.offsetWidth}px`, height: `${box.offsetHeight}px` });
      handle.size();
    };
    place();
    let size = `${box.offsetWidth} ${box.offsetHeight}`;
    const watch = new ResizeObserver(() => {
      const now = `${box.offsetWidth} ${box.offsetHeight}`;
      if (now === size) return;
      size = now;
      place();
      stale.current = true;
      if (handle.p < 1) { flight.current?.end(); write.current(); }
    });
    // 画面の書体が後から届くと、字の場所が動く
    document.fonts.addEventListener('loadingdone', () => { stale.current = true; if (!flight.current && handle.p < 1) write.current(); }, { signal });
    watch.observe(box);

    const { opening } = latest.current;
    /** 紙だけの姿から始める */
    const lay = () => { if (!write.current()) return false; handle.put(0); return true; };
    const takeOff = ({ route, ball: where }: Extract<Opening, { by: 'fly' }>) => {
      const ball = where();
      if (!ball || !lay()) return;
      box.dataset.fly = layer.dataset.fly = '';
      const now = flight.current = fly(route, ball, {
        paper: flown.current!, shade: shade.current!, gloss: gloss.current!, plain: plain.current!,
        line: (ms) => { box.dataset.fly = 'line'; handle.go(1, ms); },
        done: () => { flight.current = null; delete box.dataset.fly; delete layer.dataset.fly; handle.halt(); handle.put(1); },
      });
      // 待たずに触ったら、残りを飛ばす。主ボタンの所を押したら、そのまま押したことにする
      addEventListener('pointerdown', (e) => {
        if (!flight.current) return;
        const { ready } = now, { x, y } = e;
        now.end();
        if (ready) document.elementsFromPoint(x, y).find((el): el is HTMLButtonElement => el.matches('.res .go'))?.click();
      }, { signal, capture: true });
      addEventListener('keydown', () => now.end(), { signal, capture: true });
      signal.addEventListener('abort', () => now.end());
    };
    const fromPaper = () => {
      if (!lay() || calm() || !home.current!.m || !first('localStorage', NUDGED)) return;
      nudge.current = window.setTimeout(() => handle.go(NUDGE.to, NUDGE.ms / NUDGE.to, () => { nudge.current = window.setTimeout(() => handle.go(0, NUDGE.ms / NUDGE.to), NUDGE.hold); }), NUDGE.wait);
      for (const type of ['pointerdown', 'keydown'] as const) addEventListener(type, () => { clearTimeout(nudge.current); }, { signal, capture: true });
    };
    const open = () => {
      const start = opening.by === 'paper' ? fromPaper : opening.by === 'fly' && !calm() ? () => takeOff(opening) : null;
      if (!start) return;
      if (paperKit(info)) { start(); return; }
      // 紙がまだなら、少しだけ待つ。間に合わなければ、画面から見せる
      box.dataset.wait = '';
      const late = window.setTimeout(() => { delete box.dataset.wait; }, WAIT_MS);
      const end = () => { clearTimeout(late); if (signal.aborted || !('wait' in box.dataset)) return; delete box.dataset.wait; start(); };
      loadPaper(info).then(end, end);
    };
    // 描き終えた直後（まだ見える前）に始める
    queueMicrotask(() => { if (!signal.aborted) open(); });
    // 先に読んで書いておくと、つまみに触れたときに待たない
    const idle = window.setTimeout(() => { readAhead([info]).then(() => { if (!signal.aborted && !flight.current && home.current!.fresh) write.current(); }); }, 1600);
    return () => { stop.abort(); watch.disconnect(); clearTimeout(nudge.current); clearTimeout(idle); lever.current = flight.current = null; };
  }, [layer, info]);

  useImperativeHandle(grip, () => ({
    show(to, done) {
      flight.current?.end();
      // 紙の用意を待っている間や、合図の前に選んだら、選んだ方のままにする
      delete duo.current!.dataset.wait;
      clearTimeout(nudge.current);
      lever.current!.go(to === 'screen' ? 1 : 0, undefined, done);
    },
    turn: (done) => home.current!.turn(done),
  }), []);

  const Sheet = sheet?.kit.Original, Pens = sheet?.kit.Pens;
  return (
    <div className="dxm-duo" ref={duo}>
      <div className="dxm-cut" ref={screen}><div ref={screenIn}><Result {...result} grip={home} /></div></div>
      <div className="dxm-lever" ref={leverBox}>
        <i />
        <button ref={knob} type="button" role="slider" aria-label="いまの紙と、これからの画面を見比べるつまみ" aria-orientation="horizontal" aria-valuemin={0} aria-valuemax={100} aria-valuenow={100}>
          <svg viewBox="0 0 28 60" aria-hidden="true"><path d="M4 0h10v60H4a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3z" fill="#a8741f" /><path d="M14 0h10a3 3 0 0 1 3 3v54a3 3 0 0 1-3 3H14z" fill="#dda53b" /><path d="M10 22v16M14 22v16M18 22v16" stroke="#5a3c0c" strokeWidth="1.4" strokeLinecap="round" /></svg>
        </button>
      </div>
      {layer && createPortal(
        <>
          <i className="dxm-shade" ref={shade} />
          <div className="dxm-cut dxm-cut--paper" ref={paper}><div ref={paperIn}><div className="dxm-flown" ref={flown}>
            {Pens && <Pens />}
            {Sheet && <Sheet info={info} page={sheet.page} />}
            <i className="dxm-gloss" ref={gloss} /><i className="dxm-plain" ref={plain} />
          </div></div></div>
        </>, layer)}
    </div>
  );
}
