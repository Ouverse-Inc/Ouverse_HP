import { createContext } from 'react';

/** 3D の惑星儀（SkyMap）を出す窓。これより狭いか低い窓と、WebGL の無い端末では、手のひらの版（pocket/）を出す */
export const ORRERY = '(min-width: 1240px) and (min-height: 700px)';
/** HTML に書き込んだ最初の絵（shell.tsx）。ページが描けたら消す */
export const SHELL_ID = 'dxm-shell';
/** 手のひらの版の中で、画面の例に使える幅の見当（px）。0 は惑星儀の版 */
export const Well = createContext(0);
/** 画面の例を送っている枠。横の形の手のひらの版では、右の面の中だけが送られる */
export const scrollerOf = (el: Element): Element => { const box = el.closest('.pk-scroll'); return box && getComputedStyle(box).overflowY !== 'visible' ? box : document.scrollingElement!; };
