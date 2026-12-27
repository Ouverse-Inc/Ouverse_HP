import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import SEO from '../../components/SEO';
import { hasWebGL } from '../../components/stage/webgl';
import { claimGate } from './gate';
import { ORRERY } from './page';
import { arrival, useMapState } from './useMapState';
import './theme.css';
import './base.css';

/** 惑星儀の版を出せるか */
const orrery = () => window.matchMedia(ORRERY).matches && hasWebGL();
const loadSky = () => import('./SkyMap'), loadPocket = () => import('./pocket/Pocket');
const SkyMap = lazy(() => loadSky().then((m) => ({ default: m.SkyMap }))), Pocket = lazy(() => loadPocket().then((m) => ({ default: m.Pocket })));
const Sheet = lazy(() => import('./go/Sheet'));
const isSheet = (search: string) => new URLSearchParams(search).has('sheet');
// 描き始めるのを待たずに、使う方の部品を読み始める
if (typeof window !== 'undefined' && !isSheet(location.search)) void (orrery() ? loadSky() : loadPocket()).catch(() => { /* 描くときにもう一度読む */ });

/** 中小企業 DX マップ。?sheet が付いていれば、選んだ画面の A4 の 1 枚を出す */
export default function DxMapPage() {
  const sheet = isSheet(useLocation().search);
  return (
    <>
      <SEO path="/dx-map" />
      {sheet ? <Suspense><Sheet /></Suspense> : <MapView />}
    </>
  );
}
/** 広い画面では 3D の惑星儀、スマホ・タブレット・低い窓と WebGL の使えない端末では手のひらの版を出す */
function MapView() {
  const [wide, setWide] = useState(orrery), pocket = useRef(!wide), map = useMapState(useCallback(() => pocket.current, []));
  /** 惑星儀の途中で 3D が落ちた */
  const [lost, setLost] = useState(false), sky = wide && !lost;
  useLayoutEffect(() => { pocket.current = !sky; });
  useEffect(() => {
    const mq = window.matchMedia(ORRERY), onChange = () => setWide(orrery());
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  // 描く前に決める（読み込みの輪を出すかどうかで、最初の 1 枚が変わる）
  const gate = useMemo(() => claimGate(!sky, arrival()), [sky]);
  useEffect(() => () => { const { rest } = gate; gate.rest = undefined; gate.leave(); rest?.(); }, [gate]);
  return <Suspense>{sky ? <SkyMap map={map} gate={gate} onUnavailable={() => setLost(true)} /> : <Pocket map={map} gate={gate} />}</Suspense>;
}
