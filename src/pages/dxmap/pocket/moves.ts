/* 手のひらの版の動き。曲線は 3 つだけで、値は設計（stage5-mobile/VALUES.md の 5 節）と同じ */
import type { Form } from './form';

export const EASE = 'cubic-bezier(.32, 0, .1, 1)', SOFT = 'cubic-bezier(.2, .7, .2, 1)', OUT = 'cubic-bezier(.4, 0, .2, 1)';
type Box = Pick<DOMRect, 'left' | 'top' | 'height'>;

/** 前の場所から、今の場所へ移す */
export function flip(el: Element, from: Box, duration: number) {
  const to = el.getBoundingClientRect();
  if (!to.height) return;
  el.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration, easing: EASE });
}
/** 下から少し上がって出る */
export const rise = (el: Element | null | undefined, delay: number, y = 8, duration = 300) => el?.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration, delay, easing: SOFT, fill: 'backwards' });
export const fade = (el: Element | null | undefined, delay: number, duration: number) => el?.animate([{ opacity: 0 }, { opacity: 1 }], { duration, delay, fill: 'backwards' });

/** 業種の段が出る動き。k: 長さの倍率（2 回目からは短くする） */
export function unfold(box: HTMLElement, form: Form, k: number) {
  const one = (q: string) => box.querySelector(q), all = (q: string) => [...box.querySelectorAll(q)], grow = (q: string, duration: number, delay: number) => one(q)?.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: duration * k, delay: delay * k, easing: EASE, fill: 'backwards' });
  for (const el of all('.pk-crumb, .pk-head > .dxm-tag')) rise(el, 260 * k, 0);
  rise(one('.pk-ask'), 560 * k);
  grow('.pk-rail', 760, 420);
  if (form !== 'tall') { rise(one('.pk-tee'), 520 * k, 0); grow('.pk-mast', 420, 620); }
  for (const el of all('.pk-types, .pk-jobs h2')) rise(el, 400 * k, 0);
  all('.pk-flow li, .pk-common li').slice(0, 10).forEach((row, i) => {
    const at = (430 + i * 62) * k;
    row.querySelector('.pk-ball')!.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.62 }, { transform: 'none' }], { duration: 420, delay: at, easing: SOFT, fill: 'backwards' });
    rise(row.querySelector('.pk-row__text'), at + 70, 5);
    rise(row.querySelector('.pk-next'), at + 120, 0);
  });
}

/** 押した球の所から広がる（閉じるときは球へ縮む）丸。拡大だけで動かす。box: 広がる面 / from: 押した球 */
export function iris(root: HTMLElement, box: DOMRect, from: DOMRect | null, duration: number, open: boolean) {
  const inside = (v: number, max: number) => Math.min(max, Math.max(0, v)), x = inside(from ? from.left + from.width / 2 - box.left : box.width / 2, box.width), y = inside(from ? from.top + from.height / 2 - box.top : box.height / 2, box.height);
  const r = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 20, frame = document.createElement('div'), disc = document.createElement('i');
  frame.className = 'pk-iris';
  frame.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
  disc.style.cssText = `left:${x}px;top:${y}px`;
  frame.append(disc);
  root.append(frame);
  const big = `scale(${r / 60})`, small = 'scale(.42)';
  const a = disc.animate(open ? [{ transform: small }, { transform: big }] : [{ transform: big, opacity: 1 }, { transform: small, opacity: 1, offset: 0.88 }, { transform: small, opacity: 0 }], { duration, easing: open ? EASE : OUT, fill: 'forwards' });
  const off = () => frame.remove();
  if (!open) a.finished.then(off, off);
  return off;
}

/** キーボードで動かしている人にだけ、移した先の枠を見せる */
let keyed = false;
if (typeof document !== 'undefined') {
  addEventListener('keydown', () => { keyed = true; }, true);
  addEventListener('pointerdown', () => { keyed = false; }, true);
}
export const focusOn = (el: HTMLElement | null | undefined) => el?.focus({ preventScroll: true, focusVisible: keyed } as FocusOptions);
/** 球を押して段が替わると、指を離した後の click が、そこに出たばかりの部品に当たる。その 1 回だけ捨てる */
export function swallow() {
  const stop = (e: Event) => { e.preventDefault(); e.stopImmediatePropagation(); off(); }, off = () => { clearTimeout(timer); removeEventListener('click', stop, true); }, timer = setTimeout(off, 400);
  addEventListener('click', stop, true);
}
