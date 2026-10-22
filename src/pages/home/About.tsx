import { useCallback, useEffect, useRef } from 'react';
import { StageView } from '../../components/stage/StageView';
import { ArrowLink } from '../../components/ui/LinkButton';
import { SectionLabel } from '../../components/ui/SectionLabel';
import './About.css';

interface Box { l: number; r: number; t: number; b: number }
interface PinGeo { secTop: number; secH: number; stageH: number; stageW: number; tagW: number; tagH: number; tagB: number; headerH: number; boxes: Box[] }

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * 01 私たちについて: 昼の谷（地形）の上に、大きな文と本文。
 * 地図の札（和歌山県橋本市）は 3D から毎フレーム位置を受け取る。
 * 札の大きさと文章の位置はリサイズ・フォントの読み込みのときだけ測り、毎フレーム DOM を読まない。
 * 札が文章（959px 以下は白い面）に重なるとき・画面の上下にはみ出すときは出さない。
 */
export function About() {
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const geo = useRef<PinGeo | null>(null);
  const pin = useRef({ x: -999, y: -999, on3d: false });
  const written = useRef<{ x?: string; y?: string; flip?: boolean; on?: boolean }>({});

  const measure = useCallback(() => {
    const sec = sectionRef.current, content = contentRef.current, el = pinRef.current;
    const stage = el?.parentElement;
    const tag = el?.querySelector<HTMLElement>('.pin__tag');
    if (!sec || !content || !el || !stage || !tag) return null;
    const sy = window.scrollY, r = sec.getBoundingClientRect();
    const narrow = window.matchMedia('(max-width: 959px)').matches;
    // PC は文字の要素そのもの、959px 以下は白い面
    const sel = narrow ? '.about__block' : '.about__block .label, .about__block .statement .wb, .about__body p, .about__more a';
    return (geo.current = {
      secTop: r.top + sy, secH: r.height, stageH: stage.offsetHeight, stageW: stage.clientWidth,
      tagW: tag.offsetWidth, tagH: tag.offsetHeight, tagB: parseFloat(getComputedStyle(tag).bottom) || 58,
      headerH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76,
      boxes: [...content.querySelectorAll<HTMLElement>(sel)].map((b) => { const q = b.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top + sy, b: q.bottom + sy }; }),
    });
  }, []);

  const place = useCallback(() => {
    const el = pinRef.current;
    const g = geo.current || measure();
    if (!el || !g) return;
    const { x: px, y: py, on3d } = pin.current;
    const sy = window.scrollY;
    // 地形の canvas は章の中で sticky。今の上端を、測っておいた値から計算する
    const stageTop = Math.min(Math.max(g.secTop - sy, 0), g.secTop + g.secH - g.stageH - sy);
    const x = clamp(px, 12, g.stageW - 12);
    // 右に入りきらないときは札を線の左側に出す
    const flip = x + g.tagW - 10 > g.stageW - 12;
    const tagL = flip ? x + 10 - g.tagW : x - 10;
    let on = on3d && px > 0 && px < g.stageW && tagL >= 8;
    if (on) {
      const l = tagL, r = tagL + g.tagW, t = stageTop + py - g.tagB - g.tagH, b = stageTop + py + 6, pad = 18;
      if (t < g.headerH + 8 || b > window.innerHeight - 8) on = false;
      else on = !g.boxes.some((q) => l < q.r + pad && r > q.l - pad && t < q.b - sy + pad && b > q.t - sy - pad);
    }
    const w = written.current;
    const xs = x.toFixed(1), ys = py.toFixed(1);
    if (xs !== w.x) { w.x = xs; el.style.setProperty('--x', `${xs}px`); }
    if (ys !== w.y) { w.y = ys; el.style.setProperty('--y', `${ys}px`); }
    if (flip !== w.flip) { w.flip = flip; el.classList.toggle('is-flip', flip); }
    if (on !== w.on) { w.on = on; el.classList.toggle('is-on', on); }
  }, [measure]);

  const onPin = useCallback((x: number, y: number, visible: boolean) => {
    pin.current = { x, y, on3d: visible };
    place();
  }, [place]);

  useEffect(() => {
    const remeasure = () => { geo.current = null; if (pin.current.x > -999) place(); };
    // 「視差効果を減らす」のときは地形を描き直さないので、スクロールのたびに札の出し入れだけを決め直す
    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (pin.current.x > -999) place(); }); };
    const ro = new ResizeObserver(remeasure);
    if (contentRef.current) ro.observe(contentRef.current);
    addEventListener('resize', remeasure);
    addEventListener('scroll', onScroll, { passive: true });
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) remeasure(); });
    return () => { alive = false; ro.disconnect(); removeEventListener('resize', remeasure); removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [place]);

  return (
    <section className="about" id="about" aria-labelledby="about-title" ref={sectionRef}>
      <StageView
        scene="terrain"
        track={sectionRef}
        cap={1.25}
        className="about__stage"
        still="/stills/terrain.webp"
        label="細い線と点で描いた山並みと川の谷。谷に沿って青と金の光が流れ、和歌山県橋本市の位置に印がある（地形はイメージ）"
        onPin={onPin}
      >
        <div className="about__veil" aria-hidden="true" />
        <div className="pin" ref={pinRef} aria-hidden="true">
          <span className="pin__line" />
          <span className="pin__tag"><b>和歌山県橋本市</b><span className="mono">34.32°N  135.60°E</span></span>
        </div>
        <p className="about__cap" aria-hidden="true">紀の川の谷<br /><span className="mono">地形はイメージです</span></p>
      </StageView>
      <div className="wrap about__content" ref={contentRef}>
        <div className="about__block rv">
          <SectionLabel no="01" ja="私たちについて" en="About" />
          <h2 className="statement rv" id="about-title">
            <span className="wb">「DX」や「AI」という</span><span className="wb">言葉が飛び交う中で、</span><br className="pc" />
            <span className="wb">本当に地方の現場が</span><span className="wb">必要としているのは、</span><br className="pc" />
            <span className="wb">難解な理論ではなく、</span><br className="pc" />
            <em className="wb">明日の業務を助ける</em><span className="wb"><em>具体的な解決策</em>です。</span>
          </h2>
        </div>
        <div className="about__block rv">
          <div className="about__body">
            <p className="long-text">私たちは、地域ごとの特性や現場の声を深く理解し、それぞれの企業に最適な形のIT技術をオーダーメイドで提供<span className="nw">します。</span></p>
            <p className="long-text">地方の活性化は、一社の成功から始まります。貴社の課題に誰よりも真剣に向き合い、共に汗をかきながら、テクノロジーによる変革を成し遂げるパートナーでありたいと考えて<span className="nw">います。</span></p>
          </div>
          <p className="about__more"><ArrowLink to="/identity">企業理念・ビジョンを見る</ArrowLink></p>
        </div>
        <p className="about__cap about__cap--flow" aria-hidden="true">紀の川の谷（地形はイメージです）</p>
      </div>
    </section>
  );
}
