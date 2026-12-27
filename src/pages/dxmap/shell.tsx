/* ビルドのときに scripts/prerender-meta.mjs が読む。題字・業種の一覧・読み込みの盤を /dx-map の HTML に書き込み、JS と 3D を待たずに出す。
   業種や画面のリンクで来た人には、入口の代わりに、着く先の見出し（番号と業種の名前・「うちもこれ」）と「戻る」を出す */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import archivo from '../../assets/dxmap/fonts/ov-archivo.woff2';
import regular from '../../assets/dxmap/fonts/ov-sans-jp-400-core.woff2';
import medium from '../../assets/dxmap/fonts/ov-sans-jp-500-core.woff2';
import heads from '../../assets/dxmap/fonts/ov-sans-jp-600-heads.woff2';
import title from '../../assets/dxmap/fonts/ov-sans-jp-600-title.woff2';
import logo from '../../assets/logo-mask.webp';
import balls from '../../assets/dxmap/pocket/balls.webp';
import { MotionProvider } from '../../motion/MotionProvider';
import { CLOSE, EYES, eyeOf, zoomOf } from '../../three/dxmap/gate';
import { ORBITS, PLACES, STRETCH, standing } from '../../three/dxmap/placement';
import { formalName } from './content';
import { FIRST, INDUSTRIES, PER_GROUP } from './data';
import { boxOf, engrave, raiseDial, sheetOf } from './dial';
import { ANY } from './find/keys';
import { openGate, type Gate, type Sized } from './gate';
import { industryModels } from './loadEngine';
import { ORRERY, SHELL_ID, boundOf, seatOf } from './page';
import { heroOf, modelOf } from './pocket/art';
import { formOf } from './pocket/form';
import { Pocket } from './pocket/Pocket';
import { SkyMap } from './SkyMap';
import { useMapState } from './useMapState';

const Orrery = () => <SkyMap map={useMapState(() => false)} onUnavailable={() => {}} />, Palm = () => <Pocket map={useMapState(() => true)} />;
const draw = (Page: () => JSX.Element) => renderToStaticMarkup(<MotionProvider><StaticRouter location="/dx-map"><Page /></StaticRouter></MotionProvider>);

/** 惑星儀の版の模型。大きく見える球から順に [小さい球の模型, 大きい球の模型, 拡大 1 での直径]。HTML には、それぞれの量（KB）を足して書く。どちらを読むかは、engine.ts の fitBalls と同じに決める */
const see = eyeOf(EYES.orrery), seats = INDUSTRIES.map(({ id }, i) => {
  const { angle, radius } = PLACES[id], orbit = ORBITS[Math.floor(i / PER_GROUP)], z = Math.sin(angle) * orbit, { depth, zoom } = see(Math.cos(angle) * orbit * STRETCH, standing(radius), z), { model, fine } = industryModels(id);
  return [model, fine, Number(((2 * radius * zoom) / depth).toFixed(4))] as const;
}).sort((a, b) => b[2] - a[2]);

/** ビルドした部品。entry: ページの JS / orrery・palm: 版ごとの CSS（共用の物から順に）と JS */
export interface Built { entry: string; orrery: Side; palm: Side; /** ほかのページの書体の CSS */ fonts: string }
interface Side { css: readonly string[]; js: readonly string[]; /** 3D の JS */ solid: readonly Sized[]; /** 3D のほかの JS の量（KB） */ size: number }
/** 部品の元のファイル。shared: どちらの版でも読む / 版ごとに [ページ, 3D] */
export const sources = { shared: ['src/main.tsx', 'src/pages/dxmap/DxMapPage.tsx'], orrery: ['src/pages/dxmap/SkyMap.tsx', 'src/three/dxmap/engine.ts'], palm: ['src/pages/dxmap/pocket/Pocket.tsx', 'src/three/dxmap/pocket/sky.ts'] };

declare global { interface Window { /** 惑星儀の版を出す端末か。hasWebGL は、使えないと分かったときに html へ no-webgl を付ける */ dxmWide?: boolean } }

/** <head> の始めで動く。門番を起こし、使う版の CSS だけを書き込む（media を付けた <link> は、使わない版も読まれる） */
function wake(query: string, orrery: readonly string[], palm: readonly string[], [heads, regular, logo]: readonly [string, string, string], ids: readonly string[], any: string, bind: typeof boundOf, open: typeof openGate, raise: typeof raiseDial, draw: typeof engrave, box: typeof boxOf, sheets: readonly [ReturnType<typeof sheetOf>, ReturnType<typeof sheetOf>], sizes: readonly [number, number]) {
  const wide = window.dxmWide = matchMedia(query).matches && !document.documentElement.classList.contains('no-webgl');
  if (!new URLSearchParams(location.search).has('sheet')) window.dxmGate = open(!wide, 0, bind(ids, any), (calm) => raise(draw, box, sheets[wide ? 0 : 1], calm), sizes[wide ? 0 : 1]);
  // 書体と logo は、最初に見せる字に要る物だけを先に読む（gate.ts の type と同じ組）
  const bound = window.dxmGate?.bound, font = (href: string) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="${href}">`;
  document.write((bound ? font(heads) : `<link rel="preload" as="image" type="image/webp" crossorigin href="${logo}">` + font(regular)) + (wide ? orrery : palm).map((href) => `<link rel="stylesheet" crossorigin href="${href}">`).join(''));
}

/** 最初の画面のすぐ後で動く。使わない版と、A4 の 1 枚（?sheet）を消し、字の書体がそろったら JS、その後に模型を読み始める。
    細い回線では、同時に読むと字も JS も遅れる */
function start(id: string, form: typeof formOf, zoom: typeof zoomOf, close: number, seats: readonly (readonly [string, number, string, number, number])[], near: readonly Sized[], logo: string, built: Built, seat: typeof seatOf, names: readonly (readonly [short: string, formal: string, dev?: boolean])[], empty: string) {
  const shell = document.getElementById(id)!, wide = window.dxmWide, gate: Gate | undefined = window.dxmGate, orrery = shell.firstElementChild as HTMLElement, palm = shell.lastElementChild as HTMLElement, bound = gate?.bound, late = !!bound || new URLSearchParams(location.search).has('go');
  const add = (tag: 'link' | 'script', set: Record<string, string>) => new Promise<boolean>((done) => { const el = document.createElement(tag); for (const k in set) el.setAttribute(k, set[k]); el.onload = () => done(true); el.onerror = () => done(false); document.head.append(el); });
  /** ページの部品が届かない。盤をやめ、書き込んだ絵と一覧を残す */
  const give = () => { if (shell.isConnected) gate?.fail(); };
  const fonts = () => { void add('link', { rel: 'stylesheet', href: built.fonts }); };
  let begun = false;
  const begin = () => {
    if (begun) return;
    begun = true;
    const { js, solid } = wide ? built.orrery : built.palm, ring = gate?.enter === 'ring', needed = ring && !('GestureEvent' in window) || gate?.enter === 'flat' || (!wide && bound) ? js : [...js, ...solid.map(([href]) => href)];
    void add('script', { type: 'module', crossorigin: '', src: built.entry }).then((ok) => { if (!ok) give(); });
    const read = Promise.all(needed.map((href) => add('link', { rel: 'modulepreload', crossorigin: '', href }).then((ok) => { if (!ok && js.includes(href)) give(); })).concat(ring ? gate!.code(solid) as Promise<void> : []));
    if (!gate) { fonts(); return; }
    // 業種や画面へ直に来た人には、その業種の物だけを読む
    const k = zoom(innerWidth, innerHeight);
    if (gate.enter === 'ring' || gate.enter === 'quiet') gate.plan(wide ? seats.map(([small, light, fine, full, size]): Sized => (size * k >= close ? [fine, full] : [small, light])) : late ? [] : near, read, wide ? seats.map(([small, light]): Sized => [small, light]) : undefined);
  };
  if (!gate) { shell.remove(); begin(); return; }
  // 業種の見出しの書体も、入口から業種に入る前に読んでおく
  gate.rest = () => { fonts(); document.fonts.load('600 16px "OV Sans JP"', '農業').catch(() => {}); };
  void gate.cut.then(give);
  (wide ? palm : orrery).remove();
  const main = (wide ? orrery : palm).firstElementChild as HTMLElement, all = (q: string) => main.querySelectorAll<HTMLElement>(q), shape = form(innerWidth, innerHeight), place = bound && !wide ? seat(bound, shape === 'wide') : null, view = bound ? bound.list ?? bound.at : 'sky';
  if (!wide) main.dataset.form = shape;
  // 着く先の見出しのうち、要る 1 つだけを残す
  for (const el of all('[data-for]')) if (!el.dataset.for!.split(' ').includes(wide || !bound ? view : el.matches('.pk-back') ? bound.key : place!.head)) el.remove();
  if (!bound) all('.pk-bar')[0]?.removeAttribute('data-deep');
  else {
    main.dataset.view = view;
    if (place) {
      main.dataset.at = place.at;
      if (place.at === 'industry') { main.dataset.wait = ''; all('.pk-near')[0].style.backgroundImage = `url(${empty})`; }
      if (place.at !== 'list' || shape !== 'wide') for (const el of all('.pk-top, .pk-all')) el.remove();
    }
    if (bound.index >= 0) {
      const [short, formal, dev] = names[bound.index], name = bound.at === 'screen' && !(place?.at === 'industry') ? short : formal;
      for (const el of all('.dxm-name > span:first-child')) el.textContent = name;
      if (!dev) for (const el of all(':is(.dxm-name, .pk-head) > .dxm-tag')) el.remove();
      for (const el of all('.pk-head h1 b')) el.textContent = String(bound.index + 1).padStart(2, '0');
      // 中黒の後だけで折り返す（pocket/parts.tsx の Name と同じ形）
      for (const el of all('.pk-head h1 > span, .pk-job small')) el.innerHTML = name.replace(/・(?=.)/g, '・</span><wbr><span>').replace(/^|$/g, (_, at: number) => (at ? '</span>' : '<span>'));
      all('.dxm-scale button')[bound.index]?.setAttribute('aria-current', 'true');
    }
  }
  // 使わない物を消してから見せる（先に見せると、使わない絵まで読み始める）
  main.parentElement!.hidden = false;
  // 一覧は、JS が来る前から押せる。React が始まったら、押した業種へ入る（SkyMap.tsx と Pocket.tsx）
  shell.addEventListener('click', (e) => {
    const at = (e.target as Element).closest('button'), rows = [...shell.querySelectorAll('.dxm-rail button, .pk-orb')], i = at ? rows.indexOf(at) : -1;
    if (at?.classList.contains('pk-line')) shell.querySelector('.pk-all')!.scrollIntoView({ behavior: document.documentElement.classList.contains('prefers-still') ? 'auto' : 'smooth' });
    // 着く前に戻る。画面の例からは業種へ、ほかからは入口へ
    if (at?.matches('.pk-back, .dxm-back')) { history.replaceState(null, '', bound?.key === 'screen' && !wide ? location.href : location.pathname); location.reload(); }
    if (i < 0) return;
    gate.pick = i;
    for (const row of rows) row.toggleAttribute('data-hot', row === at);
  });
  void gate.type(logo).then(begin);
  setTimeout(begin, 700);
}

const call = (f: (...args: never[]) => unknown, ...args: unknown[]) => `(${f.toString()})(${args.map((a) => (typeof a === 'function' ? `(${a.toString()})` : JSON.stringify(a))).join()})`;
/** <head> の始めに入れる書体と、スクリプト */
export const early = (built: Built) => ({ html: [title, archivo, medium].filter((f) => !f.startsWith('data:')).map((f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin />`).join('\n    '), script: call(wake, ORRERY, built.orrery.css, built.palm.css, [heads, regular, logo], INDUSTRIES.map((d) => d.id), ANY, boundOf, openGate, raiseDial, engrave, boxOf, [sheetOf('orrery'), sheetOf('palm', FIRST)], [built.orrery.size, built.palm.size]) });
/** 最初の画面と、そのすぐ後のスクリプト。weigh: ビルドした物の量（KB） */
export const body = (built: Built, weigh: (url: string) => number) => ({ html: `<div id="${SHELL_ID}"><div hidden>${draw(Orrery)}</div><div hidden>${draw(Palm)}</div></div>`, script: call(start, SHELL_ID, formOf, zoomOf, CLOSE, seats.map(([small, fine, size]) => [small, weigh(small), fine, weigh(fine), size]), [...[0, 1, -1].map((d) => modelOf(FIRST + d)), balls].map((url) => [url, weigh(url)]), logo, built, seatOf, INDUSTRIES.map((d, i) => [d.name, formalName(i), d.dev]), heroOf(-1)) });
