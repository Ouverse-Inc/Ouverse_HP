import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type MutableRefObject, type ReactNode, type RefObject } from 'react';
import type { SceneApi, SceneKind } from '../../three/types';
import { useStage } from './StageProvider';

export interface StageViewProps {
  /** シーンの名前（src/three/scenes/index.ts） */
  scene: SceneKind;
  /** 読み上げ用の説明（図の中身をそのまま書く） */
  label: string;
  /** 説明を付ける場所。中にボタンなどを置くときは 'canvas'（role="img" の中に操作部品を入れないため） */
  labelOn?: 'host' | 'canvas';
  /** WebGL が使えないときの静止画（public/ の URL。例 /stills/hero.webp） */
  still: string;
  className?: string;
  style?: CSSProperties;
  /** 進み具合（スクロール）を測る要素。ヒーローは章、地形は #about を渡す */
  track?: RefObject<HTMLElement | null>;
  /** devicePixelRatio の上限（地形は 1.25） */
  cap?: number;
  /** ページの主役（ヒーロー）。最初に作り、組み上がるまでほかのシーンを作らない */
  primary?: boolean;
  onParts?: SceneApi['onParts'];
  onPin?: SceneApi['onPin'];
  /** 外から領域の要素を触るとき（ヒーローの視差など） */
  hostRef?: MutableRefObject<HTMLDivElement | null>;
  /** 領域の上に重ねるもの（図のキャプション、地図の札など） */
  children?: ReactNode;
}

/**
 * 3D の領域。<StageProvider> の中で使う。
 * 中身は <canvas>（3D を写す）と .fallback（WebGL が無いときの静止画）。
 * ステージが用意できたら add() し、unmount で remove() する（StrictMode・HMR で二重に足されない）。
 */
export function StageView({ scene, label, labelOn = 'host', still, className, style, track, cap, primary = false, onParts, onPin, hostRef, children }: StageViewProps) {
  const stage = useStage();
  const ref = useRef<HTMLDivElement | null>(null);
  const setRef = useCallback((el: HTMLDivElement | null) => {
    ref.current = el;
    if (hostRef) hostRef.current = el;
  }, [hostRef]);

  // コールバックは最新のものを呼ぶ（変わっても add し直さない）
  const cb = useRef({ onParts, onPin });
  useLayoutEffect(() => { cb.current = { onParts, onPin }; });

  useEffect(() => {
    const host = ref.current;
    if (!stage || !host) return;
    const api: SceneApi = {
      onParts: (n, total) => cb.current.onParts?.(n, total),
      onPin: (x, y, visible) => cb.current.onPin?.(x, y, visible),
    };
    const view = stage.add(host, scene, api, { eager: primary, prewarm: primary, primary, cap, track: track?.current ?? null });
    return () => { if (view) stage.remove(view); };
  }, [stage, scene, primary, cap, track]);

  const hostLabel = labelOn === 'host' ? { role: 'img', 'aria-label': label } : {};
  const canvasLabel = labelOn === 'canvas' ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <div ref={setRef} className={`stage${className ? ` ${className}` : ''}`} style={{ ...style, '--still': `url(${still})` } as CSSProperties} {...hostLabel}>
      <canvas {...canvasLabel} />
      <div className="fallback" aria-hidden="true" />
      {children}
    </div>
  );
}
