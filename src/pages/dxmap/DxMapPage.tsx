import { useEffect, useLayoutEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import SEO from '../../components/SEO';
import { hasWebGL } from '../../components/stage/webgl';
import { ListMap } from './ListMap';
import { FONTS, SHELL_ID, WIDE } from './page';
import { SkyMap } from './SkyMap';
import './theme.css';
import './DxMap.css';


/** 中小企業 DX マップ。広い画面では 3D の惑星儀、スマホと WebGL の使えない端末では一覧の版を出す */
export default function DxMapPage() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const [no3d, setNo3d] = useState(() => !hasWebGL());
  useEffect(() => {
    const mq = window.matchMedia(WIDE), onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useLayoutEffect(() => { document.getElementById(SHELL_ID)?.remove(); }, []);
  return (
    <>
      <SEO path="/dx-map" />
      <Helmet><link rel="stylesheet" href={FONTS} /></Helmet>
      {wide && !no3d ? <SkyMap onUnavailable={() => setNo3d(true)} /> : <ListMap />}
    </>
  );
}
