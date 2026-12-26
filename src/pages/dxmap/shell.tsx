/* ビルドのときに scripts/prerender-meta.mjs が読む。題字・業種の一覧・入口の絵を /dx-map の HTML に書き込み、JS と 3D を待たずに出す */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import poster from '../../assets/dxmap/sky.webp';
import { MotionProvider } from '../../motion/MotionProvider';
import { FONTS, SHELL_ID, WIDE } from './page';
import { SkyMap } from './SkyMap';

export const chunk = 'DxMapPage';
export const head = [
  `<link rel="preload" as="image" type="image/webp" href="${poster}" media="${WIDE}" fetchpriority="high" />`,
  `<link rel="preload" as="style" href="${FONTS.replace(/&/g, '&amp;')}" />`,
];
export const body = `<div id="${SHELL_ID}">${renderToStaticMarkup(
  <MotionProvider><StaticRouter location="/dx-map"><SkyMap onUnavailable={() => {}} /></StaticRouter></MotionProvider>,
)}</div>`;
