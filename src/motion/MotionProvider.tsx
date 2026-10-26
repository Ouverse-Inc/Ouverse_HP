import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import './motion.css';

export interface MotionState {
  /** OS の「視差効果を減らす」がオン。3D の場面の中の動き（組み上げなど）は付けるが、
      スクロール・マウスに連動する動きと文字の出現の動きは付けない */
  prefersStill: boolean;
}

const MotionContext = createContext<MotionState | null>(null);

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

function reduceQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(REDUCE_QUERY) : null;
}

/** html に動きのクラスを付ける。CSS はこのクラスを見て、文字の動きとマウスを乗せたときの動きを決める
    .motion: OS の「視差効果を減らす」がオフ  .prefers-still: オン。
    index.html の <head> の小さなスクリプトも同じ規則で最初のクラスを付けている（最初の描画の前に必要なため）。
    規則を変えるときは、両方を直す */
function applyClasses(prefersStill: boolean) {
  const root = document.documentElement;
  root.classList.toggle('motion', !prefersStill);
  root.classList.toggle('prefers-still', prefersStill);
}

/** アプリ全体で 1 つ。OS の「視差効果を減らす」の状態を配る（途中で設定を変えたときも合わせる） */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [prefersStill, setPrefersStill] = useState(() => !!reduceQuery()?.matches);

  useLayoutEffect(() => { applyClasses(prefersStill); }, [prefersStill]);

  useEffect(() => {
    const mq = reduceQuery();
    if (!mq) return;
    const onChange = () => setPrefersStill(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const value = useMemo<MotionState>(() => ({ prefersStill }), [prefersStill]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotion(): MotionState {
  const v = useContext(MotionContext);
  if (!v) throw new Error('useMotion は <MotionProvider> の中で使う');
  return v;
}
