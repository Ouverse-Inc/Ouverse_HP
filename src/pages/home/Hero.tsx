import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useMotion } from '../../motion/MotionProvider';
import { StageView } from '../../components/stage/StageView';
import { Button } from '../../components/ui/LinkButton';
import { MotionToggle } from '../../components/ui/MotionToggle';
import { CONTACT_PATH } from '../../components/layout/nav';
import { Phrases } from '../../components/legal/JpText';
import './Hero.css';

const d = (s: string) => ({ '--d': s }) as CSSProperties;

/** サービスの目次。名前は 02 サービスの題と同じ（parts は折り返してよい所で分けたもの。つなげると題と同じ） */
const INDEX = [
  { to: '/#svc-1', no: '01', parts: ['AI・データ活用', 'ソリューション'] },
  { to: '/#svc-2', no: '02', parts: ['業務自動化・', '効率化支援'] },
  { to: '/#svc-3', no: '03', parts: ['地方DX戦略', 'コンサルティング'] },
];

/**
 * ヒーロー: 左に見出し、右に「組み上がる仕組み」の 3D。PC では立体をページより遅く流す（0.2 倍）。
 * DOM の順は「見出し・ボタン・目次 → 3D（と「3Dの動きを再生」）」。Tab と読み上げを h1 から始めるため。
 * PC は立体が absolute なので見た目は変わらない。959px 以下は CSS（order: -1）で立体を見出しの上に出す。
 */
export function Hero() {
  const { motion, prefersStill } = useMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [parts, setParts] = useState({ n: 12, total: 12, done: false });

  const onParts = useCallback((n: number, total: number) => setParts({ n, total, done: n === total }), []);

  // 立体をページより遅く流す（PC・動きあり・「視差効果を減らす」でないときだけ）
  useEffect(() => {
    const stage = stageRef.current, sec = sectionRef.current;
    if (!stage || !sec) return;
    const wide = window.matchMedia('(min-width: 960px)');
    let heroH = sec.offsetHeight;
    const clear = () => { stage.style.transform = ''; stage.style.removeProperty('--py'); };
    const onScroll = () => {
      if (motion && !prefersStill && wide.matches) {
        const py = Math.min(window.scrollY, heroH) * 0.2;
        stage.style.transform = py > 0 ? `translate3d(0, ${py.toFixed(1)}px, 0)` : '';
        stage.style.setProperty('--py', `${py.toFixed(1)}px`);
      } else if (stage.style.transform) clear();
    };
    const onResize = () => { heroH = sec.offsetHeight; onScroll(); };
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onResize);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onResize); clear(); };
  }, [motion, prefersStill]);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title" ref={sectionRef}>
      <div className="wrap hero__in">
        <div className="hero__copy">
          <h1 className="hero__title" id="hero-title">
            <span className="ln"><span style={d('.14s')}>その「現場」に、</span></span>
            <span className="ln"><span style={d('.26s')}>AIという新たな戦力を</span></span>
          </h1>
          <p className="hero__lead" data-intro style={d('.5s')}>
            <span className="wb">地域ビジネスの課題を</span><span className="wb">ITの力で解決し、</span><br />
            <span className="wb">持続可能な成長を</span><span className="wb">実現する。</span>
          </p>
          <div className="hero__actions" data-intro style={d('.62s')}>
            <Button to={CONTACT_PATH}>まずは相談する</Button>
            <Button to="/ai-future" variant="glass">AIという選択肢を知る</Button>
          </div>
          <nav className="hero__index" data-intro style={d('.74s')} aria-label="サービス一覧">
            {INDEX.map((x) => <Link key={x.to} to={x.to}><span className="mono">{x.no}</span><span><Phrases parts={x.parts} /></span></Link>)}
          </nav>
        </div>
      </div>
      <StageView
        scene="hero"
        primary
        track={sectionRef}
        hostRef={stageRef}
        className={`hero__stage${parts.done ? ' is-complete' : ''}`}
        still="/stills/hero.webp"
        labelOn="canvas"
        label="紺・コバルト・白の部品とガラスの立方体が台の上に積み上がり、いちばん上に金色の球が乗った3Dの立体"
        onParts={onParts}
      >
        <div className="hero__meta">
          <p className="assembly" aria-hidden="true">
            <span>{parts.done ? '完成' : '組み上げ'}</span>
            <span className="assembly__bar"><i style={{ '--p': (parts.n / parts.total).toFixed(3) } as CSSProperties} /></span>
            <span className="mono"><span>{String(parts.n).padStart(2, '0')}</span>{` / ${parts.total}`}</span>
          </p>
          <MotionToggle />
          <p className="motion-note">この端末の設定に合わせて、動きを止めています</p>
        </div>
      </StageView>
    </section>
  );
}
