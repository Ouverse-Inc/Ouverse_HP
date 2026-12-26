/* ビルドのときに scripts/prerender-meta.mjs が読む。題字・業種の一覧・入口の絵を /dx-map の HTML に書き込み、JS と 3D を待たずに出す */
import { renderToStaticMarkup } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import archivo from '../../assets/dxmap/fonts/ov-archivo.woff2';
import medium from '../../assets/dxmap/fonts/ov-sans-jp-500-core.woff2';
import regular from '../../assets/dxmap/fonts/ov-sans-jp-400-core.woff2';
import poster from '../../assets/dxmap/sky.webp';
import { MotionProvider } from '../../motion/MotionProvider';
import { SHELL_ID, WIDE } from './page';
import { SkyMap } from './SkyMap';
import { useMapState } from './useMapState';

const First = () => <SkyMap map={useMapState(() => false)} onUnavailable={() => {}} />;

export const chunk = 'DxMapPage';
export const head = [
  `<link rel="preload" as="image" type="image/webp" href="${poster}" media="${WIDE}" fetchpriority="high" />`,
  ...[archivo, medium, regular].map((f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin />`),
];
export const body = `<div id="${SHELL_ID}">${renderToStaticMarkup(
  <MotionProvider><StaticRouter location="/dx-map"><First /></StaticRouter></MotionProvider>,
)}</div>${/* A4 の 1 枚（?sheet）では、入口の絵を見せない */ `<script>new URLSearchParams(location.search).has('sheet')&&document.getElementById('${SHELL_ID}').remove()</script>`}`;
