import type { CSSProperties, ReactNode } from 'react';
import type { SceneKind } from '../../three/types';
import { StageView } from '../../components/stage/StageView';
import { SectionHead } from '../../components/ui/SectionHead';
import { DotTitle } from '../../components/ui/SectionLabel';
import { Chip } from '../../components/ui/Tags';
import { GroupHead, WorkPanel, type WorkData } from './Work';
import kaoariPc from '../../assets/works/kaoari-pc.webp';
import kaoariSp from '../../assets/works/kaoari-sp.webp';
import gyurikiyaPc from '../../assets/works/gyurikiya-hp-pc.webp';
import gyurikiyaSp from '../../assets/works/gyurikiya-store-sp.webp';
import './Approach.css';

/* 実績。事実は依頼主の資料と公開ページのとおり（数字・お客様の声・成果・料金は書かない） */

/**
 * カオアリのサービスサイトのドメイン。リンク・ブラウザ枠の URL の欄・図の説明は、ここから作る。
 * 本番のドメインが kaoari.* に変わったら、ここを直して画面（src/assets/works/kaoari-*.webp）を撮り直す（README「トップの章の中身」）
 */
const KAOARI_HOST = 'hp-auto.vercel.app';

/** 自社プロダクト: カオアリ。画面は料金の一文を外して撮った */
const KAOARI: WorkData = {
  id: 'kaoari',
  kind: 'サブスク型ホームページ制作',
  title: 'カオアリ',
  catchCopy: <><span className="wb">ネット上に、</span><span className="wb">会社の顔を。</span></>,
  lead: <><span className="wb">地元の会社・お店のための</span><span className="wb">ホームページを、</span><span className="wb">プロ製テンプレート × AIで。</span></>,
  facts: [
    { k: 'しくみ', v: <>業種を選んで情報を入力すると、AIが文章を作り、プロ製のテンプレートで会社のホームページが<span className="nw">できます。</span></> },
    { k: 'デザイン', v: <>テンプレートで品質を固定し、AIは文章だけを<span className="nw">作ります。</span></> },
    { k: '公開・更新', v: <>ドメインの取得・公開・更新は、運営が代行<span className="nw">します。</span></> },
  ],
  links: [{ href: `https://${KAOARI_HOST}/`, label: 'サービスサイトを見る' }],
  pc: { src: kaoariPc, width: 1440, height: 900, url: KAOARI_HOST, alt: 'カオアリのサービスサイトのトップ画面（PC）。「ネット上に、会社の顔を。」の見出しと会員登録のボタン、右にホームページの画面を模した図' },
  sp: { src: kaoariSp, width: 420, height: 909, bar: '#FFFFFF', alt: 'カオアリのサービスサイトのトップ画面（スマートフォン）。ホームページの画面を模した図の下に「ネット上に、会社の顔を。」の見出し' },
  caption: [{ url: KAOARI_HOST, text: 'サービスサイト（PC・スマホ）' }],
};

/** 共創プロジェクト: 牛力屋のコーポレートサイト（https://gyurikiya.com）とオンラインストア（https://shop.gyurikiya.com） */
const GYURIKIYA: WorkData = {
  id: 'gyurikiya',
  kind: '和歌山市の焼肉・精肉店',
  title: '牛力屋 EC・HP',
  lead: <><span className="wb">「牛力屋」の</span><span className="wb">ホームページと</span><span className="wb">オンラインストアを</span><span className="wb">つくりました。</span><br /><span className="wb">ご自宅用や贈答用のお肉を、</span><span className="wb">ストアから</span><span className="wb">お取り寄せできます。</span></>,
  facts: [
    { k: 'お店', v: <>鹿児島産の希少ブランド牛<span className="q">「黒乙女55」</span>をはじめ、独自ルートで厳選した黒毛和牛を提供。焼肉店に精肉店を併設して<span className="nw">います。</span></> },
    { k: '目的', v: <>実店舗の商圏の限界を超え、新たな収益源を得るために、自社のオンラインストアを<span className="nw">構築。</span></> },
    { k: '運用', v: <>ホームページとオンラインストアを、同じドメインのもとで運用<span className="nw">しています。</span></> },
    { k: '技術', v: <>Shopifyを土台にしたヘッドレスEC（買い物の仕組みと画面を分けてつくる方式）。画面はNext.jsで構築して<span className="nw">います。</span></> },
  ],
  links: [
    { href: 'https://gyurikiya.com', label: 'HPを見る' },
    { href: 'https://shop.gyurikiya.com', label: 'オンラインストアを見る' },
  ],
  pc: { src: gyurikiyaPc, width: 1440, height: 900, url: 'gyurikiya.com', alt: '牛力屋のホームページのトップ画面（PC）。暗い店内の写真に、白い「肉の匠 牛力屋」のロゴ' },
  sp: { src: gyurikiyaSp, width: 420, height: 909, bar: '#F5F2EC', alt: '牛力屋オンラインストアのトップ画面（スマートフォン）。精肉の売り場の写真に「ご家庭でも、牛力屋の味を。」の見出しと「商品を見る」のボタン' },
  caption: [
    { url: 'gyurikiya.com', text: 'ホームページ（PC）' },
    { url: 'shop.gyurikiya.com', text: 'オンラインストア（スマホ）' },
  ],
};

interface Card {
  no: string;
  scene: SceneKind;
  label: string;
  chip: string;
  title: string;
  text: ReactNode;
}

/** 支援の取り組み（共創プロジェクトの中）: カード 3 枚。上に小さな 3D */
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

/**
 * 03 取り組み: 2 つのまとまり。
 * 自社プロダクト（カオアリ）→ 共創プロジェクト（牛力屋 EC・HP、その下に支援の取り組みのカード 3 枚）。
 * 実績は PC とスマホの画面を枠に入れた大きな面。カードは上に小さな 3D
 */
export function Approach() {
  return (
    <section className="sec approach" id="approach" aria-labelledby="approach-title">
      <div className="wrap">
        <SectionHead
          no="03" ja="取り組み" en="Approach" titleId="approach-title"
          title={<><span className="wb">地域の課題に、</span><span className="wb">テクノロジーで応える。</span></>}
          lead={<><span className="wb">地域の課題を、</span><span className="wb">どのようにテクノロジーで</span><span className="wb">解決するのか</span><span className="wb">一部をご紹介します。</span></>}
        />
        <div className="ap-group">
          <GroupHead id="ap-product-title" ja="自社プロダクト" en="Product" note="自社で開発・運営するサービス" />
          <WorkPanel work={KAOARI} />
        </div>
        <div className="ap-group">
          <GroupHead id="ap-cocreation-title" ja="共創プロジェクト" en="Co-creation" note="お客様と一緒につくるプロジェクト" />
          <WorkPanel work={GYURIKIYA} flip />
          <div className="ap-support">
            <DotTitle as="h4" id="ap-support-title" className="ap-support__title rv">支援の取り組み</DotTitle>
            <div className="cards">
              {CARDS.map((c, i) => (
                <article className="card rv" key={c.no} style={i ? ({ '--d': `.${i}s` } as CSSProperties) : undefined} aria-labelledby={`ap-${i + 1}-title`}>
                  <StageView scene={c.scene} className="card__stage" still={`/stills/${c.scene}.webp`} label={c.label} />
                  <div className="card__body">
                    <p className="card__meta"><span className="mono">{c.no}</span><Chip>{c.chip}</Chip></p>
                    <h5 className="card__title" id={`ap-${i + 1}-title`}>{c.title}</h5>
                    <p className="card__text long-text">{c.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
