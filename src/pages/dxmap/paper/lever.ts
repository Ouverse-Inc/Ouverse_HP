/* つまみ。左が画面、右が紙。p は 0（全部が紙）〜1（全部が画面）。動かすのは transform だけで、紙と画面は 1 回描いた絵のまま。
   紙が書けるまで、p は 1 から離れない（紙の側が空のまま見えることが無い）。読んでいる間に動かした先は覚えておき、届いたらそこまで動かす */
import { calm } from '../result/motion';

export type Side = 'paper' | 'screen';
export interface LeverParts { duo: HTMLElement; /** 画面の窓と、その中身 */ screen: HTMLElement; screenIn: HTMLElement; /** 紙の窓と、その中身 */ paper: HTMLElement; paperIn: HTMLElement; lever: HTMLElement; knob: HTMLButtonElement }
export interface Lever { put(p: number): void; /** ms は端から端までの時間。wait: 動き出すまで待つ時間 */ go(to: number, ms?: number, done?: () => void, wait?: number): void; size(): void; halt(): void; readonly p: number }

/** 手を押す・「今｜これから」を押す / 離した後に近い側へ寄る */
const SLIDE = 620, SETTLE = 420, LEAST = 160;
/** つかんでいる間に紙が届いたとき、手の所まで追いつく */
const CATCH = 260;
/** 指で拭くときの付いてくる倍率と、進んだ側へ寄せる境 */
const WIPE = 1.15, PASS = 0.18;
/** 紙の外へ出る枠の幅（1440×810 の px） */
const FRAME = 16;

interface LeverUse {
  /** 半分を越えた */
  onSide(side: Side): void;
  /** 画面だけの所から離れる直前。紙を書く。まだ書けなければ false（離れない） */
  onLeave(): boolean;
  paper: { ready(): boolean; load(): Promise<unknown> };
  signal: AbortSignal;
}
export function makeLever({ duo, screen, screenIn, paper, paperIn, lever, knob }: LeverParts, { onSide, onLeave, paper: sheet, signal }: LeverUse): Lever {
  let p = 1, width = 1, margin = FRAME, frame = FRAME, ratio = 1, raf = 0, side: Side | null = null, goal = 1, /** 手が動いている間に、goal を追いかけている */ chasing = false;
  /** 紙を読んでいる間に、動かそうとした先 */
  let asked: { to: number; ms: number; done?: () => void } | null = null;
  const unit = (v: number) => Math.min(1, Math.max(0, v)), px = (v: number) => Math.round(v * ratio) / ratio, listen = { signal };
  function put(to: number) {
    p = p >= 1 && to < 1 && !onLeave() ? 1 : unit(to);
    const x = px(p * width), rest = p >= 1;
    // 画面だけのときは窓を外す。スマホの知らせと書類が、窓の外へ出られる
    duo.toggleAttribute('data-split', !rest);
    screen.style.transform = rest ? '' : `translate3d(${x - width}px,0,0)`;
    screenIn.style.transform = rest ? '' : `translate3d(${width - x}px,0,0)`;
    // 紙の窓は、紙の外へ出る枠（留め具・背）の分だけ広い。つまみが端を離れたら、窓の左端をつまみの下へ寄せる
    const e = p <= 0 ? 0 : px(margin - frame + x + frame * Math.min(1, x / (frame * 2.5)));
    paper.style.transform = `translate3d(${e}px,0,0)`;
    paperIn.style.transform = `translate3d(${-e}px,0,0)`;
    paper.toggleAttribute('data-off', rest);
    lever.style.transform = `translate3d(${x}px,0,0)`;
    if (p <= 0 || rest) lever.dataset.end = rest ? 'r' : 'l'; else delete lever.dataset.end;
    const n = Math.round(p * 100), now: Side = p > 0.5 ? 'screen' : 'paper';
    knob.setAttribute('aria-valuenow', String(n));
    knob.setAttribute('aria-valuetext', n >= 100 ? '画面だけ' : n <= 0 ? '紙だけ' : `左から${n}%が画面、残りが紙`);
    if (now !== side) { side = now; onSide(now); }
  }
  function halt() {
    cancelAnimationFrame(raf);
    chasing = false;
    ask(null);
  }
  function ask(next: typeof asked) {
    const first = !asked && next;
    asked = next;
    knob.toggleAttribute('data-busy', !!next);
    if (!first) return;
    sheet.load().then(() => {
      if (signal.aborted || !asked) return;
      const { to, ms, done } = asked;
      go(to, ms, done);
    }, () => {
      if (signal.aborted || !asked) return;
      // 読めなければ、つかんでいた手も離したことにして、画面のままにする
      drag = wipe = null;
      delete duo.dataset.drag;
      halt();
    });
  }
  /** 手に付いてくる */
  function follow(to: number) {
    goal = unit(to);
    if (asked) asked.to = goal;
    else if (p >= 1 && goal < 1 && !sheet.ready()) ask({ to: goal, ms: CATCH });
    else if (!chasing) put(goal);
  }
  function go(to: number, ms = SLIDE, done?: () => void, wait = 0) {
    halt();
    if (p >= 1 && to < 1 && !sheet.ready()) { ask({ to, ms, done }); return; }
    goal = to;
    if (calm() || Math.abs(to - p) < 0.001) { put(to); done?.(); return; }
    chasing = !!(drag ?? wipe?.on);
    const from = p, time = Math.max(LEAST, ms * Math.abs(to - from)), start = performance.now() + wait;
    const step = (t: number) => {
      if (t < start) { raf = requestAnimationFrame(step); return; }
      const k = Math.min(1, (t - start) / time), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2;
      put(from + (goal - from) * e);
      if (k < 1) { raf = requestAnimationFrame(step); return; }
      chasing = false;
      done?.();
    };
    raf = requestAnimationFrame(step);
  }
  signal.addEventListener('abort', halt);

  /* つかんで動かす。離すと近い側へ。押すだけなら反対の端へ */
  let drag: { id: number; off: number; from: number; left: number; moved: number } | null = null;
  knob.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    halt();
    knob.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    const { left } = duo.getBoundingClientRect();
    drag = { id: e.pointerId, off: e.clientX - left - p * width, from: e.clientX, left, moved: 0 };
    knob.setPointerCapture(e.pointerId);
    duo.dataset.drag = '';
  }, listen);
  knob.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.from));
    if (drag.moved >= 3) follow((e.clientX - drag.left - drag.off) / width);
  }, listen);
  const drop = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    const { moved } = drag;
    drag = null;
    delete duo.dataset.drag;
    if (moved < 3) go(p > 0.5 ? 0 : 1); else go(goal > 0.5 ? 1 : 0, SETTLE);
  };
  knob.addEventListener('pointerup', drop, listen);
  knob.addEventListener('pointercancel', drop, listen);
  knob.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.02 : 0.1, at = asked?.to ?? p, to = { ArrowRight: at + step, ArrowUp: at + step, ArrowLeft: at - step, ArrowDown: at - step, Home: 0, End: 1, PageUp: at + 0.25, PageDown: at - 0.25, Enter: p > 0.5 ? 0 : 1, ' ': p > 0.5 ? 0 : 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    const aim = unit(Math.round(to * 1000) / 1000);
    go(aim, Math.abs(aim - p) > 0.3 ? SLIDE : 900);
  }, listen);

  /* 指で、紙の上を横に拭く。縦に動かしたときは、ページの送り */
  let wipe: { id: number; x: number; y: number; p: number; on: boolean } | null = null;
  duo.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' && !(e.target as Element).closest('button, a, input')) wipe = { id: e.pointerId, x: e.clientX, y: e.clientY, p, on: false }; }, listen);
  duo.addEventListener('pointermove', (e) => {
    if (e.pointerId !== wipe?.id) return;
    const dx = e.clientX - wipe.x, dy = e.clientY - wipe.y;
    if (!wipe.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { wipe = null; return; }
      if (Math.abs(dx) < 10) return;
      wipe.on = true;
      wipe.p = p; // 指を置いた後に、つまみが自分で動いていることがある
      halt();
      duo.setPointerCapture(e.pointerId);
    }
    follow(wipe.p + (dx / width) * WIPE);
  }, listen);
  const lift = (e: PointerEvent) => {
    if (e.pointerId !== wipe?.id) return;
    const { on, p: from } = wipe, d = goal - from;
    wipe = null;
    if (on) go(Math.abs(d) > PASS ? (d > 0 ? 1 : 0) : p > 0.5 ? 1 : 0, SETTLE);
  };
  duo.addEventListener('pointerup', lift, listen);
  duo.addEventListener('pointercancel', lift, listen);

  return {
    put, go, halt,
    size() {
      width = duo.clientWidth;
      ratio = devicePixelRatio || 1;
      margin = -paper.offsetLeft;
      frame = Math.min(margin, FRAME * (parseFloat(getComputedStyle(knob).width) / 48 || 1));
      put(p);
    },
    get p() { return p; },
  };
}
