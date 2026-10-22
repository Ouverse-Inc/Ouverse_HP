import type { CSSProperties, ReactNode } from 'react';
import type { SceneKind } from '../../three/types';
import { StageView } from '../../components/stage/StageView';
import { SectionHead } from '../../components/ui/SectionHead';
import { Chip } from '../../components/ui/Tags';
import './Approach.css';

interface Card {
  no: string;
  scene: SceneKind;
  label: string;
  chip: string;
  title: string;
  text: ReactNode;
}

const CARDS: Card[] = [
  {
    no: '01', scene: 'chat', chip: 'AIチャットボット', title: '顧客対応の自動化',
    label: '吹き出しの立体。青い吹き出しの中で金色の点が順に跳ねる',
    text: <>夜間や休日も、AIなら即座に応答可能。<span className="q">「電話がつながらない」</span>による機会損失をゼロにします。定型対応を全て自動化し、スタッフは人にしかできない業務に集中で<span className="nw">きます。</span></>,
  },
  {
    no: '02', scene: 'training', chip: 'AIセミナー', title: 'DX人材育成支援',
    label: '研修の立体。グラフを映したボードの前に、白い円柱が2列に並ぶ',
    text: <>ツールを入れるだけではDXは完成しません。社員一人ひとりがAIを<span className="q">「部下」</span>のように使いこなせるようトレーニング。社内から自発的に変革が生まれる、自走する組織づくりを支援<span className="nw">します。</span></>,
  },
  {
    no: '03', scene: 'web', chip: 'Web', title: 'Webサイト制作・運用',
    label: 'ブラウザ画面の立体。画面の部品が手前から順にはまる',
    text: <>生成AIを活用した<span className="q">「バイブコーディング」</span>により、圧倒的なスピードでWebサイトを構築。短縮した時間はヒアリングに充て、お客様の想いを深く反映させます。制作して終わりではなく、長期的な運用パートナーとして、ビジネスの成長に合わせた改善・更新まで伴走<span className="nw">します。</span></>,
  },
];

/** 03 取り組み: カード 3 枚。上に小さな 3D、右下に「図はイメージです」 */
export function Approach() {
  return (
    <section className="sec approach" id="approach" aria-labelledby="approach-title">
      <div className="wrap">
        <SectionHead
          no="03" ja="取り組み" en="Approach" titleId="approach-title"
          title={<><span className="wb">地域の課題に、</span><span className="wb">テクノロジーで応える。</span></>}
          lead={<><span className="wb">地域の課題を、</span><span className="wb">どのようにテクノロジーで</span><span className="wb">解決するのか</span><span className="wb">一部をご紹介します。</span></>}
        />
        <div className="cards">
          {CARDS.map((c, i) => (
            <article className="card rv" key={c.no} style={i ? ({ '--d': `.${i}s` } as CSSProperties) : undefined} aria-labelledby={`ap-${i + 1}-title`}>
              <StageView scene={c.scene} className="card__stage" still={`/stills/${c.scene}.webp`} label={c.label}>
                <span className="card__note" aria-hidden="true">図はイメージです</span>
              </StageView>
              <div className="card__body">
                <p className="card__meta"><span className="mono">{c.no}</span><Chip>{c.chip}</Chip></p>
                <h3 className="card__title" id={`ap-${i + 1}-title`}>{c.title}</h3>
                <p className="card__text long-text">{c.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
