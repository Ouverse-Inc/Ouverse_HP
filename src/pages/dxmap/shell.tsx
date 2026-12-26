/* ビルドのときに scripts/prerender-meta.mjs が読む。題字・業種の一覧・入口の絵を /dx-map の HTML に書き込み、JS と 3D を待たずに出す */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import archivo from '../../assets/dxmap/fonts/ov-archivo.woff2';
import medium from '../../assets/dxmap/fonts/ov-sans-jp-500-core.woff2';
import regular from '../../assets/dxmap/fonts/ov-sans-jp-400-core.woff2';
import plate from '../../assets/dxmap/pocket/stage.webp';
import poster from '../../assets/dxmap/sky.webp';
import { MotionProvider } from '../../motion/MotionProvider';
import { ORRERY, SHELL_ID } from './page';
import { heroOf } from './pocket/art';
import { formOf } from './pocket/form';
import { FIRST, Pocket } from './pocket/Pocket';
import { SkyMap } from './SkyMap';
import { useMapState } from './useMapState';

const Orrery = () => <SkyMap map={useMapState(() => false)} onUnavailable={() => {}} />, Palm = () => <Pocket map={useMapState(() => true)} />;
const draw = (Page: () => JSX.Element) => renderToStaticMarkup(<MotionProvider><StaticRouter location="/dx-map"><Page /></StaticRouter></MotionProvider>);
const image = (href: string) => `<link rel="preload" as="image" type="image/webp" href="${href}" fetchpriority="high" />`;
/** 惑星儀の版を出す端末か。hasWebGL は、使えないと分かったときに html へ no-webgl を付ける */
const wide = `matchMedia('${ORRERY}').matches&&!document.documentElement.classList.contains('no-webgl')`;

/** どちらの版でも読む部品 */
export const chunk = 'DxMapPage';
export const head = [archivo, medium, regular].map((f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin />`);
/** 版ごとの部品と絵。窓の大きさを見て、使う方だけを読む */
export const either = { test: wide, yes: { chunk: 'SkyMap', head: [image(poster)] }, no: { chunk: 'Pocket', head: [image(plate), image(heroOf(FIRST))] } };

/** 使わない方と、A4 の 1 枚（?sheet）を消す。業種の住所や履歴から着いた人には、入口の字を見せない */
const choose = `{const s=document.getElementById('${SHELL_ID}'),w=${wide},p=s.lastElementChild;if(new URLSearchParams(location.search).has('sheet'))s.remove();else if(w)p.remove();else{s.firstElementChild.remove();const m=p.firstElementChild;m.dataset.form=(${formOf.toString()})(innerWidth,innerHeight);if(location.hash||history.state?.dxm?.depth)m.dataset.wait=''}}`;
export const body = `<div id="${SHELL_ID}"><div>${draw(Orrery)}</div><div>${draw(Palm)}</div></div><script>${choose}</script>`;
