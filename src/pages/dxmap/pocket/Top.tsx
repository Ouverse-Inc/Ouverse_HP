import { memo, useEffect, useImperativeHandle, useLayoutEffect, useRef, type MutableRefObject, type PointerEvent as PointerEventOf, type Ref, type RefObject } from 'react';
import type { Sky } from '../../../three/dxmap/pocket/sky';
import { GROUPS, INDUSTRIES, PER_GROUP, numberOf } from '../data';
import { prefetchIndustry } from '../useMapState';
import { DEV, Legend, Tag, spoken } from '../Mark';
import { swallow } from './moves';
import { Ball, Icon, Name } from './parts';
import { wrap } from './useSky';

const N = INDUSTRIES.length, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** 横へこれだけ動いたら、回す指とみなす（px）。放した速さは、直近のこの長さ（ms）で測る */
const SLOP = 7, RECENT = 90;

export interface TopProps {
  shown: number;
  /** 見えていない段では、触れないようにする */
  hidden: boolean; /** 一覧の行に触れたら、球を手前へ回す（横の形） */ hover: boolean;
  sky: RefObject<Sky | null>; stage: RefObject<HTMLElement>; near: RefObject<HTMLElement>; at: MutableRefObject<number>; dial: Ref<DialHandle>; enter: Ref<HTMLButtonElement>;
  /** i 番を手前へ */ onTurn(i: number): void;
  /** i 番に入る */ onEnter(i: number): void;
  onFind(): void;
}

/** 入口。題・手前の業種の名前とボタン・目盛り・24 業種の一覧 */
export function Top({ shown, hidden, hover, sky, stage, near, at, dial, enter, onTurn, onEnter, onFind }: TopProps) {
  const top = useRef<HTMLElement>(null), list = useRef<HTMLElement>(null), latest = useRef({ onTurn, onEnter });
  latest.current = { onTurn, onEnter };

  /* 指で回す。横に動いたときだけ受け取り、縦はページの送りに任せる（touch-action: pan-y） */
  const drag = useRef<{ id: number; x: number; y: number; on: boolean; path: [time: number, x: number][] } | null>(null);
  const spot = (e: { clientX: number; clientY: number }): [number, number] => { const r = stage.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onDown = (e: PointerEventOf) => {
    if (e.button || (e.target as Element).closest('a, button, .pk-dial, .pk-ttl')) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, path: [[e.timeStamp, e.clientX]] };
    if (sky.current?.hit(...spot(e)) === at.current) { sky.current.press(true); prefetchIndustry(at.current)?.catch(() => { /* 押したときにもう一度読む */ }); }
  };
  const onMove = (e: PointerEventOf) => {
    const d = drag.current, x = e.clientX;
    if (!d || e.pointerId !== d.id) return;
    if (!d.on) {
      if (Math.abs(x - d.x) < SLOP || Math.abs(x - d.x) < Math.abs(e.clientY - d.y)) return;
      d.on = true;
      d.x = x;
      top.current!.setPointerCapture(e.pointerId);
      sky.current?.press(false);
      sky.current?.grab();
      return;
    }
    d.path.push([e.timeStamp, x]);
    if (d.path.length > 8) d.path.shift();
    sky.current?.drag(x - d.x);
  };
  const onUp = (e: PointerEventOf) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    drag.current = null;
    sky.current?.press(false);
    if (d.on) {
      const from = d.path.find(([t]) => e.timeStamp - t < RECENT), speed = from && e.type === 'pointerup' && e.timeStamp > from[0] ? ((e.clientX - from[1]) / (e.timeStamp - from[0])) * 1000 : 0;
      if (!sky.current) { onTurn(at.current - Math.sign(e.clientX - d.x)); return; }
      sky.current.release(speed);
      at.current = sky.current.target;
      return;
    }
    if (e.type !== 'pointerup') return;
    const p = spot(e), b = near.current!.getBoundingClientRect(), i = sky.current ? sky.current.hit(...p) : b.left < e.clientX && b.right > e.clientX && b.top < e.clientY && b.bottom > e.clientY ? at.current : -1;
    if (i === at.current) { swallow(); onEnter(i); } else if (i >= 0) onTurn(i); else sky.current?.ripple(...p);
  };
  // 一覧の行に触れると、少し待って球を手前へ
  useEffect(() => {
    const box = list.current!;
    if (!hover) return;
    let timer = 0;
    const over = (e: PointerEvent) => { const row = (e.target as Element).closest<HTMLElement>('.pk-orb'); clearTimeout(timer); if (row && e.pointerType === 'mouse') timer = window.setTimeout(() => latest.current.onTurn(Number(row.dataset.i)), 90); };
    box.addEventListener('pointerover', over);
    return () => { clearTimeout(timer); box.removeEventListener('pointerover', over); };
  }, [hover]);

  return (
    <>
      <section className="pk-top" aria-label="業種を選ぶ" ref={top} hidden={hidden} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className="pk-ttl"><h1>中小企業<i>DX</i>マップ</h1><p>業種を選ぶと、<wbr />業務ごとの<wbr />画面の例が<wbr />見られます</p></div>
        <div className="pk-air" />
        <div className="pk-who">
          <button type="button" className="pk-step" data-to="back" aria-label="前の業種" onClick={() => onTurn(at.current - 1)}><Icon is="back" /></button>
          <div aria-live="polite"><b>{numberOf(shown)}</b><h2>{INDUSTRIES[shown].name}</h2></div>
          <button type="button" className="pk-step" data-to="next" aria-label="次の業種" onClick={() => onTurn(at.current + 1)}><Icon is="next" /></button>
        </div>
        <div className="pk-act">
          <button type="button" className="pk-gold" ref={enter} onClick={() => onEnter(at.current)}
            onPointerDown={() => { prefetchIndustry(at.current)?.catch(() => { /* 押したときにもう一度読む */ }); sky.current?.press(true); setTimeout(() => sky.current?.press(false), 160); }}>この業種の業務を見る</button>
          <button type="button" className="pk-line" onClick={() => { list.current!.scrollIntoView({ behavior: document.documentElement.classList.contains('prefers-still') ? 'auto' : 'smooth' }); list.current!.focus({ preventScroll: true }); }}><Icon is="list" />業種一覧</button>
        </div>
        <Dial shown={shown} handle={dial} sky={sky} at={at} onTurn={onTurn} onEnter={onEnter} />
      </section>
      <section className="pk-all" tabIndex={-1} aria-labelledby="pk-all" ref={list} hidden={hidden}>
        <h2 id="pk-all">24業種の一覧</h2>
        <Legend />
        <button type="button" className="pk-seek" onClick={onFind}><Icon is="find" />困りごと・業種・業務で探す</button>
        <Rows shown={shown} latest={latest} />
      </section>
    </>
  );
}
const Rows = memo(function Rows({ shown, latest }: { shown: number; latest: MutableRefObject<Pick<TopProps, 'onEnter'>> }) {
  return GROUPS.map((g, k) => (
    <section key={g} className="pk-grp">
      <h3>{g}</h3>
      <ul>{INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => {
        const i = k * PER_GROUP + j;
        return <li key={d.id}><button type="button" className="pk-orb" data-i={i} aria-label={spoken(numberOf(i), i)} aria-current={i === shown || undefined} onPointerDown={() => { prefetchIndustry(i)?.catch(() => { /* 押したときにもう一度読む */ }); }} onClick={() => latest.current.onEnter(i)}><Ball industry={i} /><span><b>{numberOf(i)}</b><span><Name>{d.name}</Name></span></span></button></li>;
      })}</ul>
    </section>
  ));
});

export interface DialHandle { /** 針を、手前に来ている番号（小数）へ */ put(position: number): void }
/** 24 目の目盛り。なぞると、離れた業種へ回る */
function Dial({ shown, handle, sky, at, onTurn, onEnter }: Pick<TopProps, 'shown' | 'sky' | 'at' | 'onTurn' | 'onEnter'> & { handle: Ref<DialHandle> }) {
  const box = useRef<HTMLDivElement>(null), needle = useRef<HTMLElement>(null), name = useRef<HTMLSpanElement>(null), tag = useRef<HTMLElement>(null), last = useRef(shown), held = useRef(false);
  const put = (p: number) => {
    last.current = p;
    const v = ((p % N) + N) % N, wide = box.current!.offsetWidth, x = ((Math.min(v, N - 0.51) + 0.5) / N) * wide, label = name.current!, g = GROUPS[Math.floor((Math.round(v) % N) / PER_GROUP)];
    if (!wide) return;
    if (label.textContent !== g) label.textContent = g;
    needle.current!.style.transform = `translateX(${x}px)`;
    // 右の端に札が出ている間は、その左に収める
    const room = wide - label.offsetWidth - (INDUSTRIES[Math.round(v) % N].dev ? tag.current!.offsetWidth + 6 : 0);
    label.style.transform = `translateX(${clamp(x - label.offsetWidth / 2, 0, Math.max(0, room))}px)`;
  };
  useImperativeHandle(handle, () => ({ put }), []);
  useLayoutEffect(() => { const o = new ResizeObserver(() => put(last.current)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const read = (e: PointerEventOf) => { const r = box.current!.getBoundingClientRect(); return clamp(((e.clientX - r.left) / r.width) * N - 0.5, 0, N - 1); };
  const scrub = (v: number) => { if (sky.current) sky.current.scrub(v); else if (Math.round(v) !== at.current) onTurn(Math.round(v)); };
  const off = (e: PointerEventOf) => { if (!held.current) return; held.current = false; const i = Math.round(read(e)); at.current = i; if (sky.current) sky.current.scrubEnd(i); else onTurn(i); };
  return (
    <div className="pk-dial" role="slider" tabIndex={0} aria-label="業種を回して選ぶ" aria-valuemin={1} aria-valuemax={N} aria-valuenow={shown + 1} aria-valuetext={`${shown + 1}番 ${INDUSTRIES[shown].name}${INDUSTRIES[shown].dev ? ` ${DEV}` : ''}`} ref={box}
      onPointerDown={(e) => { if (e.button) return; held.current = true; box.current!.setPointerCapture(e.pointerId); scrub(read(e)); }} onPointerMove={(e) => { if (held.current) scrub(read(e)); }} onPointerUp={off} onPointerCancel={off}
      onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: PER_GROUP, PageDown: -PER_GROUP }[e.key];
        if (step) onTurn(at.current + step); else if (e.key === 'Home') onTurn(0); else if (e.key === 'End') onTurn(N - 1); else if (e.key === 'Enter' || e.key === ' ') onEnter(at.current); else return;
        e.preventDefault();
      }}>
      <span ref={name}>{GROUPS[Math.floor(shown / PER_GROUP)]}</span>
      <i className="pk-dial__tag" ref={tag} aria-hidden="true"><Tag off={!INDUSTRIES[shown].dev} /></i>
      <div>{INDUSTRIES.map((d, i) => <i key={d.id} data-first={i % PER_GROUP === 0 || undefined} />)}</div>
      <u ref={needle} style={{ transform: `translateX(calc((min(100vw - 40px, 460px)) * ${(wrap(shown) + 0.5) / N}))` }} />
    </div>
  );
}
