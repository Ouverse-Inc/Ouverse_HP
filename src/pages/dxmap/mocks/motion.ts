/* 押す前から後へ、目で追えるように動かす。「視差効果を減らす」の端末では、どれも最後の形にすぐ替わる */

import { useLayoutEffect, useRef, useState } from 'react';
import { useMotion } from '../../../motion/MotionProvider';

/** 数を、前の値から今の値へ、終わりに向けてゆっくり滑らせる。数の個数が違うときは、すぐ替える */
export function useGlide(to: readonly number[], ms = 650): readonly number[] {
  const { prefersStill } = useMotion();
  const [now, setNow] = useState(to), shown = useRef(to), goal = to.join();
  useLayoutEffect(() => {
    const from = shown.current;
    if (from.join() === goal) return;
    const put = (list: readonly number[]) => { shown.current = list; setNow(list); };
    if (prefersStill || from.length !== to.length) { put(to); return; }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(t) {
      const k = Math.min(1, Math.max(0, (t - start) / ms)), ease = 1 - (1 - k) ** 3;
      put(k < 1 ? to.map((v, i) => from[i] + (v - from[i]) * ease) : to);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
    // to は毎回新しい配列なので、中身（goal）で見る
  }, [goal, prefersStill, ms]);
  return now;
}

interface Spot { el: HTMLElement; x: number; y: number }

/** 並びや行の数が替わったとき、[data-slide]（行）と [data-hop]（別の行へも移る棒）を、元の所から今の所へ滑らせる。
    step が変わるたびに見比べる。mark は、押す直前の場所を覚える */
export function useSlide(step: number) {
  const { prefersStill } = useMotion();
  const ref = useRef<HTMLDivElement>(null), spots = useRef(new Map<string, Spot>()), last = useRef(step);
  /** 滑っている途中でも、着く先の場所を返す（offset は transform を含まない）。行の高さが変わっても揺れないよう、真ん中で測る */
  const measure = () => new Map([...ref.current!.querySelectorAll<HTMLElement>('[data-slide], [data-hop]')].map((el): [string, Spot] => {
    let x = 0, y = el.offsetHeight / 2;
    for (let e: Element | null = el; e instanceof HTMLElement && e !== ref.current; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    return [(el.dataset.slide ?? el.dataset.hop)!, { el, x, y }];
  }));
  useLayoutEffect(() => {
    const was = spots.current, now = spots.current = measure();
    // 段が進んでいないとき（開いた直後に書体が替わって高さが変わったときなど）は、滑らせない
    const same = last.current === step;
    last.current = step;
    if (prefersStill || same) return;
    now.forEach(({ el, x, y }, key) => {
      const from = was.get(key);
      // 同じ行の中で動く棒は、CSS の left が動かす
      if (!from || (el === from.el && el.dataset.hop !== undefined)) return;
      const dx = el === from.el ? 0 : from.x - x, dy = from.y - y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const at = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      // 順番が替わった行は、すれ違う行の上に、透けない地で重ねる（文字どうしを重ねない）。残りは遠くから来るものほど上
      const over = el.dataset.moved !== undefined, zIndex = 2 + Math.round(Math.abs(dy)) + (over ? 1000 : 0), ground = over ? { backgroundColor: 'var(--mk-on-soft)' } : {};
      el.animate([{ transform: `translate(${at.e + dx}px, ${at.f + dy}px)`, zIndex, ...ground }, { transform: 'none', zIndex, ...ground }], { duration: 560, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    });
  }, [step, prefersStill]);
  return { ref, mark() { spots.current = measure(); } };
}
