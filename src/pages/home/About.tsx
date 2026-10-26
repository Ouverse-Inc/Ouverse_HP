import { useRef } from 'react';
import { StageView } from '../../components/stage/StageView';
import { ArrowLink } from '../../components/ui/LinkButton';
import { SectionLabel } from '../../components/ui/SectionLabel';
import './About.css';

/**
 * 01 私たちについて: 昼の谷（地形）の上に、大きな文と本文。
 * 地形の canvas は章の中で sticky。スクロールに合わせてカメラが谷を進む（「視差効果を減らす」の端末では固定）。
 */
export function About() {
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section className="about" id="about" aria-labelledby="about-title" ref={sectionRef}>
      <StageView
        scene="terrain"
        track={sectionRef}
        cap={1.25}
        className="about__stage"
        still="/stills/terrain.webp"
        label="細い線と点で描いた山並みと川の谷。谷に沿って青と金の光が流れ、和歌山県橋本市の位置に印がある（地形はイメージ）"
      >
        <div className="about__veil" aria-hidden="true" />
        <p className="about__cap" aria-hidden="true">紀の川の谷<br /><span className="mono">地形はイメージです</span></p>
      </StageView>
      <div className="wrap about__content">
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
