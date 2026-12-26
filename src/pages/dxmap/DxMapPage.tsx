import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SEO from '../../components/SEO';
import { hasWebGL } from '../../components/stage/webgl';
import { ListMap } from './ListMap';
import { SHELL_ID, WIDE, covered } from './page';
import { SkyMap } from './SkyMap';
import { useMapState } from './useMapState';
import './theme.css';
import './DxMap.css';
import './panel.css';

const Sheet = lazy(() => import('./go/Sheet'));

/** 中小企業 DX マップ。?sheet が付いていれば、選んだ画面の A4 の 1 枚を出す */
export default function DxMapPage() {
  const sheet = new URLSearchParams(useLocation().search).has('sheet');
  useLayoutEffect(() => { document.getElementById(SHELL_ID)?.remove(); }, []);
  return (
    <>
      <SEO path="/dx-map" />
      {sheet ? <Suspense><Sheet /></Suspense> : <MapView />}
    </>
  );
}
/** 広い画面では 3D の惑星儀、スマホと WebGL の使えない端末では一覧の版を出す */
function MapView() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const [no3d, setNo3d] = useState(() => !hasWebGL());
  const alone = useRef(false), map = useMapState(useCallback(() => alone.current || covered(), []));
  useLayoutEffect(() => { alone.current = !wide || no3d; });
  useEffect(() => {
    const mq = window.matchMedia(WIDE), onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide && !no3d ? <SkyMap map={map} onUnavailable={() => setNo3d(true)} /> : <ListMap map={map} />;
}
