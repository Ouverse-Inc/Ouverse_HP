import { useMotion } from '../../motion/MotionProvider';
import './MotionToggle.css';

/**
 * 「動きを再生／止める」。ヒーローとフッターの 2 か所に置き、同じ状態（MotionProvider）を読み書きする。
 * 「視差効果を減らす」の端末で止まっているときは「3Dの動きを再生」。3D が無いページ・端末では CSS で隠す。
 */
export function MotionToggle({ className }: { className?: string }) {
  const { motion, prefersStill, toggle } = useMotion();
  const label = motion ? '動きを止める' : prefersStill ? '3Dの動きを再生' : '動きを再生';
  return (
    <button className={`motion-btn${className ? ` ${className}` : ''}`} type="button" onClick={toggle}>
      <span className="motion-btn__ic" aria-hidden="true" />
      <span className="motion-btn__label">{label}</span>
    </button>
  );
}

/**
 * 下層ページの頭の 3D の下に置く「3Dの動きを再生」と、止まっている理由の説明。
 * OS の「視差効果を減らす」がオンの端末だけに出す（CSS の .motion-ctl）。/ai-future と /identity で同じ形にする
 */
export function MotionControl() {
  return (
    <div className="motion-ctl">
      <MotionToggle />
      <p className="motion-ctl__note">この端末の設定に合わせて、動きを止めています</p>
    </div>
  );
}
