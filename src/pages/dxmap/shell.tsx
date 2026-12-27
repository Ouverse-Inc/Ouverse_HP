/* ビルドのときに scripts/prerender-meta.mjs が読む。題字・業種の一覧・読み込みの輪を /dx-map の HTML に書き込み、JS と 3D を待たずに出す */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import archivo from '../../assets/dxmap/fonts/ov-archivo.woff2';
import regular from '../../assets/dxmap/fonts/ov-sans-jp-400-core.woff2';
import medium from '../../assets/dxmap/fonts/ov-sans-jp-500-core.woff2';
import title from '../../assets/dxmap/fonts/ov-sans-jp-600-title.woff2';
import logo from '../../assets/logo-mask.webp';
import balls from '../../assets/dxmap/pocket/balls.webp';
import { MotionProvider } from '../../motion/MotionProvider';
import { CLOSE, EYES, eyeOf, zoomOf } from '../../three/dxmap/gate';
import { ORBITS, PLACES, STRETCH, standing } from '../../three/dxmap/placement';
import { INDUSTRIES, PER_GROUP } from './data';
import { openGate, type Gate } from './gate';
import { industryModels } from './loadEngine';
import { ORRERY, SHELL_ID } from './page';
import { modelOf } from './pocket/art';
import { formOf } from './pocket/form';
import { FIRST, Pocket } from './pocket/Pocket';
import { SkyMap } from './SkyMap';
import { useMapState } from './useMapState';

const Orrery = () => <SkyMap map={useMapState(() => false)} onUnavailable={() => {}} />, Palm = () => <Pocket map={useMapState(() => true)} />;
const draw = (Page: () => JSX.Element) => renderToStaticMarkup(<MotionProvider><StaticRouter location="/dx-map"><Page /></StaticRouter></MotionProvider>);

/** 惑星儀の版の模型。大きく見える球から順に [小さい球の模型, 大きい球の模型, 拡大 1 での直径]。どちらを読むかは、engine.ts の fitBalls と同じに決める */
const see = eyeOf(EYES.orrery), seats = INDUSTRIES.map(({ id }, i) => {
  const { angle, radius } = PLACES[id], orbit = ORBITS[Math.floor(i / PER_GROUP)], z = Math.sin(angle) * orbit, { depth, zoom } = see(Math.cos(angle) * orbit * STRETCH, standing(radius), z), { model, fine } = industryModels(id);
  return [model, fine, Number(((2 * radius * zoom) / depth).toFixed(4))] as const;
}).sort((a, b) => b[2] - a[2]);

/** ビルドした部品。entry: ページの JS / orrery・palm: 版ごとの CSS（共用の物から順に）と JS */
export interface Built { entry: string; orrery: Side; palm: Side; /** ほかのページの書体の CSS */ fonts: string }
interface Side { css: readonly string[]; js: readonly string[]; /** 3D の JS */ solid: readonly string[] }
/** 部品の元のファイル。shared: どちらの版でも読む / 版ごとに [ページ, 3D] */
export const sources = { shared: ['src/main.tsx', 'src/pages/dxmap/DxMapPage.tsx'], orrery: ['src/pages/dxmap/SkyMap.tsx', 'src/three/dxmap/engine.ts'], palm: ['src/pages/dxmap/pocket/Pocket.tsx', 'src/three/dxmap/pocket/sky.ts'] };

declare global { interface Window { /** 惑星儀の版を出す端末か。hasWebGL は、使えないと分かったときに html へ no-webgl を付ける */ dxmWide?: boolean } }

/** <head> の始めで動く。門番を起こし、使う版の CSS だけを書き込む（media を付けた <link> は、使わない版も読まれる） */
function wake(query: string, orrery: readonly string[], palm: readonly string[], open: typeof openGate) {
  const wide = window.dxmWide = matchMedia(query).matches && !document.documentElement.classList.contains('no-webgl');
  if (!new URLSearchParams(location.search).has('sheet')) window.dxmGate = open(!wide, 0);
  document.write((wide ? orrery : palm).map((href) => `<link rel="stylesheet" crossorigin href="${href}">`).join(''));
}

/** 最初の画面のすぐ後で動く。使わない版と、A4 の 1 枚（?sheet）を消し、字の書体がそろったら JS、その後に模型を読み始める。
    細い回線では、同時に読むと字も JS も遅れる */
function start(id: string, form: typeof formOf, zoom: typeof zoomOf, close: number, seats: readonly (readonly [string, string, number])[], near: readonly string[], logo: string, built: Built) {
  const shell = document.getElementById(id)!, wide = window.dxmWide, gate: Gate | undefined = window.dxmGate, orrery = shell.firstElementChild as HTMLElement, palm = shell.lastElementChild as HTMLElement, late = gate?.enter === 'link' || !!(history.state as { dxm?: { depth?: number } } | null)?.dxm?.depth || new URLSearchParams(location.search).has('go');
  const add = (tag: 'link' | 'script', set: Record<string, string>) => new Promise((done) => { const el = document.createElement(tag); for (const k in set) el.setAttribute(k, set[k]); el.onload = el.onerror = done; document.head.append(el); });
  const fonts = () => { void add('link', { rel: 'stylesheet', href: built.fonts }); };
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    const { js, solid } = wide ? built.orrery : built.palm, needed = gate?.enter === 'flat' ? js : [...js, ...solid];
    void add('script', { type: 'module', crossorigin: '', src: built.entry });
    const read = Promise.all(needed.map((href) => add('link', { rel: 'modulepreload', crossorigin: '', href })));
    if (!gate) { fonts(); return; }
    // 業種や画面へ直に来た人には、その業種の物だけを読む
    const k = zoom(innerWidth, innerHeight);
    if (gate.enter === 'ring' || gate.enter === 'quiet') gate.plan(wide ? seats.map(([small, fine, size]) => (size * k >= close ? fine : small)) : late ? [] : near, read, wide ? seats.map(([small]) => small) : undefined);
  };
  if (!gate) { shell.remove(); begin(); return; }
  gate.rest = fonts;
  orrery.hidden = palm.hidden = false;
  // 業種の住所や履歴から着いた人には、入口の字を見せない
  if (wide) { palm.remove(); if (gate.enter === 'link') (orrery.firstElementChild as HTMLElement).dataset.view = 'wait'; } else { orrery.remove(); const main = palm.firstElementChild as HTMLElement; main.dataset.form = form(innerWidth, innerHeight); if (late) main.dataset.wait = ''; }
  // 一覧は、JS が来る前から押せる。React が始まったら、押した業種へ入る（SkyMap.tsx と Pocket.tsx）
  shell.addEventListener('click', (e) => {
    const at = (e.target as Element).closest('button'), rows = [...shell.querySelectorAll('.dxm-rail button, .pk-orb')], i = at ? rows.indexOf(at) : -1;
    if (at?.classList.contains('pk-line')) shell.querySelector('.pk-all')!.scrollIntoView({ behavior: document.documentElement.classList.contains('prefers-still') ? 'auto' : 'smooth' });
    if (i < 0) return;
    gate.pick = i;
    for (const row of rows) row.toggleAttribute('data-hot', row === at);
  });
  void gate.type(logo).then(begin);
  setTimeout(begin, 700);
}

const call = (f: (...args: never[]) => unknown, ...args: unknown[]) => `(${f.toString()})(${args.map((a) => (typeof a === 'function' ? `(${a.toString()})` : JSON.stringify(a))).join()})`;
/** <head> の始めに入れる書体と、スクリプト */
export const early = (built: Built) => ({ html: [title, archivo, medium, regular].filter((f) => !f.startsWith('data:')).map((f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin />`).concat(`<link rel="preload" as="image" type="image/webp" href="${logo}" crossorigin />`).join('\n    '), script: call(wake, ORRERY, built.orrery.css, built.palm.css, openGate) });
/** 最初の画面と、そのすぐ後のスクリプト */
export const body = (built: Built) => ({ html: `<div id="${SHELL_ID}"><div hidden>${draw(Orrery)}</div><div hidden>${draw(Palm)}</div></div>`, script: call(start, SHELL_ID, formOf, zoomOf, CLOSE, seats, [...[0, 1, -1].map((d) => modelOf(FIRST + d)), balls], logo, built) });
