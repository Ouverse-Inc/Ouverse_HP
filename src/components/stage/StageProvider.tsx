import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotion } from '../../motion/MotionProvider';
import type { Stage } from '../../three/types';
import { loadStage } from './loadStage';
import { hasWebGL } from './webgl';
import './stage.css';

const StageContext = createContext<Stage | null>(null);

/** 3D が始まらないとき、静止画に切り替えるまでの時間 */
const FALLBACK_MS = 5000;

/**
 * ページで 1 つの 3D ステージ（WebGL の文脈は 1 つ）を作り、中の <StageView> に配る。
 * - WebGL を確かめてから three.js を dynamic import で読む（最初の JS に three.js を含めない）。
 * - unmount（ページを離れる・StrictMode の 2 回目・HMR）で dispose() し、WebGL の文脈を残さない。
 * - 「動きを再生／止める」の状態を setReducedMotion / setScrollLinked に渡す。
 *
 * html に付けるクラス: .gl（3D が動いている）/ .no-gl（使えない・始まらない → 静止画）/ .gl-lost（途中で文脈が失われた）
 */
export function StageProvider({ children }: { children: ReactNode }) {
  const { motion, prefersStill } = useMotion();
  const [stage, setStage] = useState<Stage | null>(null);
  // 作る時点の値（作ったあとは下の effect で渡す）
  const initial = useRef({ motion, prefersStill });

  useEffect(() => {
    const root = document.documentElement;
    if (!hasWebGL()) { root.classList.add('no-gl', 'no-webgl'); return; }
    let cancelled = false;
    let created: Stage | null = null;
    const timer = window.setTimeout(() => { if (!root.classList.contains('gl')) root.classList.add('no-gl'); }, FALLBACK_MS);

    loadStage()
      // three.js の読み込み（モジュールの評価）と、レンダラー・環境光の準備を、別のタスクに分ける（主スレッドを長く止めないように）
      .then((mod) => new Promise<typeof mod>((resolve) => window.setTimeout(() => resolve(mod), 0)))
      .then(({ createStage }) => {
        if (cancelled) return;
        const low = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
        const s = createStage({
          dprCap: low ? 1.5 : 1.75,
          reducedMotion: !initial.current.motion,
          low,
          // OS の「視差効果を減らす」がオンの人は、動きを再生しても、スクロール連動とマウス連動の動きは付けない
          scrollLinked: !initial.current.prefersStill,
          // 画素の細かいスマホ（dpr 3）では、ヒーローだけ本物のガラス
          heroTransmission: low && (window.devicePixelRatio || 1) >= 3,
          onContextLost: () => root.classList.add('gl-lost'),
        });
        if (!s) { root.classList.add('no-gl'); return; }
        created = s;
        // 金の環境光を焼くタスクが済んでから、シーンを足す（主スレッドを長く止めないように、処理を分ける）
        return s.prepared.then(() => {
          if (cancelled) return;
          root.classList.remove('no-gl');
          root.classList.add('gl');
          s.start();
          setStage(s);
        });
      })
      .catch(() => { if (!cancelled) root.classList.add('no-gl'); });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      created?.dispose();
      setStage(null);
      root.classList.remove('gl', 'gl-lost', 'no-gl');
    };
  }, []);

  useEffect(() => { stage?.setReducedMotion(!motion); }, [stage, motion]);
  useEffect(() => { stage?.setScrollLinked(!prefersStill); }, [stage, prefersStill]);

  return <StageContext.Provider value={stage}>{children}</StageContext.Provider>;
}

/** 3D ステージ。まだ読み込み中・使えないときは null */
export function useStage() {
  return useContext(StageContext);
}
