import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import SEO from '../../components/SEO';
import { hasWebGL } from '../../components/stage/webgl';
import { ListMap } from './ListMap';
import { SkyMap } from './SkyMap';
import './theme.css';
import './DxMap.css';

/** 書体。このページだけで読む（ほかのページの読み込みは変えない）: 和文 IBM Plex Sans JP、数字と英字 Archivo（横に広い形） */
const FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@125,500&family=IBM+Plex+Sans+JP:wght@400;500;600&display=swap';
const WIDE = '(min-width: 901px)';

/** 中小企業 DX マップ。広い画面では 3D の惑星儀、スマホと WebGL の使えない端末では一覧の版を出す */
export default function DxMapPage() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const [no3d, setNo3d] = useState(() => !hasWebGL());
  useEffect(() => {
    const mq = window.matchMedia(WIDE), onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return (
    <>
      <SEO path="/dx-map" />
      <Helmet><link rel="stylesheet" href={FONTS} /></Helmet>
      {wide && !no3d ? <SkyMap onUnavailable={() => setNo3d(true)} /> : <ListMap />}
    </>
  );
}
