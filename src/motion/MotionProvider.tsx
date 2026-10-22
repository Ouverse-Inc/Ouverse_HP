import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { readStoredMotion, reduceQuery, resolveMotion, storeMotion } from './motionPrefs';
import { revealVisibleNow } from './useReveal';
import './motion.css';

export interface MotionState {
  /** 動いている（3D のループを回し、文字の出現の動きを付ける） */
  motion: boolean;
  /** OS の「視差効果を減らす」がオン。この人が再生しても、スクロール・マウスに連動する動きは付けない */
  prefersStill: boolean;
  /** 「動きを再生／止める」を切り替える */
  toggle(): void;
}

const MotionContext = createContext<MotionState | null>(null);

function initial() {
  const prefersStill = !!reduceQuery()?.matches;
  return { prefersStill, motion: resolveMotion(prefersStill, readStoredMotion()) };
}

/** html に動きのクラスを付ける。CSS はこのクラスを見て、文字の動き・ボタンの形・3D の代替表示を決める
    .motion / .still: 動かすか  .prefers-still: OS の「視差効果を減らす」  .replay: ボタンで再生し直した */
function applyClasses(motion: boolean, prefersStill: boolean) {
  const root = document.documentElement;
  root.classList.toggle('motion', motion);
  root.classList.toggle('still', !motion);
  root.classList.toggle('prefers-still', prefersStill);
}

/** アプリ全体で 1 つ。ヒーローとフッターの「動きを再生／止める」は、この状態を読み書きする */
export function MotionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  const current = useRef(state);
  useLayoutEffect(() => {
    current.current = state;
    applyClasses(state.motion, state.prefersStill);
  }, [state]);

  // OS の設定を途中で変えたときも合わせる
  useEffect(() => {
    const mq = reduceQuery();
    if (!mq) return;
    const onChange = () => {
      const prefersStill = mq.matches;
      setState({ prefersStill, motion: resolveMotion(prefersStill, readStoredMotion()) });
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const toggle = useCallback(() => {
    const cur = current.current;
    const motion = !cur.motion;
    if (motion) {
      // 動きを再生しても、画面に見えている文章は隠さない（.replay: ヒーローの見出しも動かし直さない）
      document.documentElement.classList.add('replay');
      revealVisibleNow();
    }
    // クラスはこの場で付け替える（文章を表示済みにしたのと同じフレームで切り替えるため）
    applyClasses(motion, cur.prefersStill);
    storeMotion(motion);
    setState({ ...cur, motion });
  }, []);

  const value = useMemo<MotionState>(() => ({ ...state, toggle }), [state, toggle]);
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotion(): MotionState {
  const v = useContext(MotionContext);
  if (!v) throw new Error('useMotion は <MotionProvider> の中で使う');
  return v;
}
