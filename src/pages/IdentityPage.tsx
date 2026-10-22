import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { Contact } from '../components/sections/Contact';
import { StageProvider } from '../components/stage/StageProvider';
import { StageView } from '../components/stage/StageView';
import { Icon } from '../components/ui/Icon';
import { Logo } from '../components/ui/Logo';
import { MotionControl } from '../components/ui/MotionToggle';
import { PageHeader } from '../components/ui/PageHeader';
import { SectionHead } from '../components/ui/SectionHead';
import '../components/ui/FigureFrame.css';
import './IdentityPage.css';

const d = (s: string) => ({ '--d': s }) as CSSProperties;

/**
 * 企業理念・ビジョン（/identity）。
 * 章の順: ページの頭（地形を橋本市の上から見下ろす 3D）→ 01 私たちの考え（MVV）→ 02 描く未来 → ほかのページへ → 03 お問い合わせ。
 * 原稿は前のページ（src/components/IdentityPage.tsx）の文をそのまま使う。代表メッセージは載せない。
 */
export default function IdentityPage() {
  return (
    <StageProvider>
      <SEO path="/identity" />
      <PageHeader
        ja="読みもの"
        title={<><span className="wb">企業理念・</span><span className="wb">ビジョン</span></>}
        lead={<><span className="wb">私たちの考えと、</span><span className="wb">描く未来</span></>}
        aside={<HeadMap />}
      />
      <Mvv />
      <Future />
      <NextLinks />
      <Contact no="03" />
    </StageProvider>
  );
}

/**
 * ページの頭の 3D: 紀の川の谷を橋本市の上から見下ろす（スクロールでは動かさない）。
 * 地図の札（和歌山県橋本市）は 3D から印の位置を受け取る。枠の幅と札の幅は大きさが変わったときだけ測る。
 */
function HeadMap() {
  const pinRef = useRef<HTMLDivElement>(null);
  const size = useRef({ w: 0, tag: 0 });
  const written = useRef<{ x?: string; y?: string; on?: boolean; flip?: boolean }>({});

  useEffect(() => {
    const el = pinRef.current, host = el?.parentElement, tag = el?.querySelector<HTMLElement>('.idn-pin__tag');
    if (!el || !host || !tag) return;
    const measure = () => { size.current = { w: host.clientWidth, tag: tag.offsetWidth }; };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host); ro.observe(tag);
    return () => ro.disconnect();
  }, []);

  const onPin = useCallback((x: number, y: number, visible: boolean) => {
    const el = pinRef.current;
    if (!el) return;
    const { w, tag } = size.current;
    // 右に入りきらないときは、札を線の左側に出す。どちらにも入らないときは出さない
    const flip = x - 10 + tag > w - 12;
    const on = visible && w > 0 && (flip ? x + 10 - tag >= 12 : true);
    const c = written.current;
    const xs = x.toFixed(1), ys = y.toFixed(1);
    if (xs !== c.x) { c.x = xs; el.style.setProperty('--x', `${xs}px`); }
    if (ys !== c.y) { c.y = ys; el.style.setProperty('--y', `${ys}px`); }
    if (flip !== c.flip) { c.flip = flip; el.classList.toggle('is-flip', flip); }
    if (on !== c.on) { c.on = on; el.classList.toggle('is-on', on); }
  }, []);

  return (
    <div className="idn-head">
      <StageView
        scene="terrainTop"
        primary
        className="fig crop idn-map"
        still="/stills/terrain-top.webp"
        label="線と等高線で描いた山並みと川の谷を、上から見下ろした図。谷に沿って青い線が通り、和歌山県橋本市の位置に金色の印がある（地形はイメージ）"
        onPin={onPin}
      >
        <div className="idn-pin" ref={pinRef} aria-hidden="true">
          <span className="idn-pin__halo" />
          <span className="idn-pin__line" />
          <span className="idn-pin__tag"><b>和歌山県橋本市</b><span className="mono">34.32°N  135.60°E</span></span>
        </div>
      </StageView>
      <p className="idn-cap" aria-hidden="true"><span className="mono">FIG. 01</span>紀の川の谷（地形はイメージです）</p>
      {/* 「視差効果を減らす」の端末だけに出す（止まっている理由と、その人だけ再生する入口） */}
      <MotionControl />
    </div>
  );
}

/** 01 私たちの考え: ミッション・ビジョン・バリューを、英語の小さなラベル＋日本語の大きな文で組む */
function Mvv() {
  return (
    <section className="sec idn-mvv" aria-labelledby="mvv-title">
      <div className="wrap">
        <SectionHead
          no="01" ja="私たちの考え" en="MVV" titleId="mvv-title"
          title={<><span className="wb">私たちの使命・</span><span className="wb">目指す姿・</span><span className="wb">提供する価値</span></>}
        />
        <ol className="mvv">
          <li className="mvv__row rv">
            <p className="mvv__key mono">MISSION</p>
            <h3 className="mvv__title"><span className="wb">テクノロジーの体温で、</span><span className="wb"><em>地域ビジネスを沸騰させる。</em></span></h3>
            <p className="mvv__text long-text">冷たい効率化ではなく、働く人の情熱に火をつけるDXを。デジタルの力で地方企業のポテンシャルを最大化し、持続可能な成長基盤を構築<span className="nw">します。</span></p>
          </li>
          <li className="mvv__row rv">
            <p className="mvv__key mono">VISION</p>
            <h3 className="mvv__title"><span className="wb">場所の制約を超え、</span><span className="wb"><em>地方から『世界』へ。</em></span></h3>
            <p className="mvv__text long-text"><span className="q">「地方だから」</span>という言い訳は過去のものです。地理的なハンディキャップを技術で無効化し、どこにいても世界と渡り合えるビジネス環境を実装<span className="nw">します。</span></p>
          </li>
          <li className="mvv__row rv">
            <p className="mvv__key mono">VALUE</p>
            <h3 className="mvv__title"><span className="wb">私たちが</span><span className="wb">提供する価値</span></h3>
            <ul className="values">
              <li><span className="values__ja">技術力と人間力</span><span className="values__en mono">High-Tech × High-Touch</span></li>
              <li><span className="values__ja">納品後の伴走</span><span className="values__en mono">Beyond the System</span></li>
              <li className="values__ai"><span className="values__ja">AI高速開発と対話</span><span className="values__en mono">Speed &amp; Quality</span></li>
            </ul>
          </li>
        </ol>
      </div>
    </section>
  );
}

/** 円周上の 3 つの点（角度は度。-90 が真上、時計回り） */
const CYCLE = [
  { a: -90, label: '企業が育ち', delay: '8s' },
  { a: 30, label: '人が育ち', delay: '2s' },
  { a: 150, label: '街が元気になる', delay: '5s' },
];
/** 金の点が止まる位置（企業が育ち と 1 つ目の矢じりの間）。9 秒で 1 周するので、点に届く時刻は上の delay */
const DOT_A = -50;
const R = 30; // 円の半径（図の幅に対する %）
const pos = (a: number, r = R) => ({ x: 50 + r * Math.cos((a * Math.PI) / 180), y: 50 + r * Math.sin((a * Math.PI) / 180) });

/** 02 描く未来: 本文と、「企業が育ち、人が育ち、街が元気になる」の循環の図（CSS と SVG。外部の写真は使わない） */
function Future() {
  return (
    <section className="sec idn-future" aria-labelledby="future-title">
      <div className="wrap">
        <SectionHead
          no="02" ja="描く未来" en="Future" titleId="future-title"
          title={<><span className="wb">地域の『DXインフラ』に</span><span className="wb">なる。</span><br /><span className="wb">そして、</span><span className="wb">次世代の挑戦者たちへ。</span></>}
        />
        <div className="future">
          <div className="future__body rv">
            <p className="long-text">私たちのゴールは、受託開発だけではありません。目指すのは、地域企業が当たり前にデジタルを使いこなし自律成長する<span className="q">「DXのエコシステム」</span>を作る<span className="nw">ことです。</span></p>
            <p className="long-text">そのために教育事業にも力を入れます。地域の子どもたちにAIの楽しさを伝え、次世代のイノベーターを育てる。企業が育ち、人が育ち、街が元気になる。オウバースは、テクノロジーを通じて地域社会の<span className="q">「新しい循環」</span>を作る中心でありたいと考えて<span className="nw">います。</span></p>
          </div>
          <figure className="cycle fig crop rv" style={d('.1s')}>
            <div className="cycle__plate">
              <svg className="cycle__svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
                {/* 目盛り 12 個（ヒーローの台座と同じ数） */}
                {Array.from({ length: 12 }, (_, i) => {
                  const a = i * 30 - 90, p = pos(a, R + 5.2), q = pos(a, R + 7.4);
                  return <line key={i} className="cycle__tick" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
                })}
                <circle className="cycle__orbit" cx="50" cy="50" r={R} />
                {/* 時計回りの向きを示す矢じり（点と点の中ほど） */}
                {[-30, 90, 210].map((a) => {
                  const p = pos(a);
                  return <path key={a} className="cycle__arrow" d="M -1.6 -2.2 L 1.1 0 L -1.6 2.2" transform={`translate(${p.x} ${p.y}) rotate(${a + 90})`} />;
                })}
                <g className="cycle__spin">
                  <circle className="cycle__glow" cx={pos(DOT_A).x} cy={pos(DOT_A).y} r="3.4" />
                  <circle className="cycle__dot" cx={pos(DOT_A).x} cy={pos(DOT_A).y} r="1.5" />
                </g>
              </svg>
              <ol className="cycle__nodes">
                {CYCLE.map((n) => {
                  const p = pos(n.a);
                  return (
                    <li key={n.a} className={`cycle__node${n.a === -90 ? ' is-top' : ''}`} style={{ '--x': `${p.x}%`, '--y': `${p.y}%`, '--ping': n.delay } as CSSProperties}>
                      <i className="cycle__pt" aria-hidden="true" />
                      <span className="cycle__label">{n.label}</span>
                    </li>
                  );
                })}
              </ol>
              <div className="cycle__core glass" aria-hidden="true"><Logo className="cycle__logo" /></div>
            </div>
            <figcaption className="fig__cap"><span className="mono">FIG. 02</span>地域社会の新しい循環</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

/** ほかのページへの導線: /ai-future（既存の副題）とトップページ */
function NextLinks() {
  return (
    <nav className="idn-next" aria-label="ほかのページ">
      <div className="wrap">
        <ul className="idn-next__list">
          <li className="rv">
            <Link className="idn-next__link glass" to="/ai-future">
              <span className="idn-next__t"><span className="wb">地域産業の未来と</span><span className="wb">AIという選択肢</span></span>
              <span className="idn-next__d"><span className="wb q">「座して待つか、武器を取るか」</span><span className="wb">岐路に立つ地方企業の皆様へ</span></span>
              <span className="idn-next__ic" aria-hidden="true"><Icon name="arrow" /></span>
            </Link>
          </li>
          <li className="rv" style={d('.08s')}>
            <Link className="idn-next__link idn-next__link--single glass" to="/">
              <span className="idn-next__t">トップページに戻る</span>
              <span className="idn-next__ic" aria-hidden="true"><Icon name="arrow" /></span>
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
