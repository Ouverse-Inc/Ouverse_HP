import type { CSSProperties, ReactNode } from 'react';
import type { SceneKind } from '../../three/types';
import { Button } from '../../components/ui/LinkButton';
import { Tags } from '../../components/ui/Tags';
import { FigureFrame } from '../../components/ui/FigureFrame';
import { SectionHead } from '../../components/ui/SectionHead';
import { CONTACT_PATH } from '../../components/layout/nav';
import './Services.css';

interface Service {
  no: string;
  scene: SceneKind;
  caption: string;
  label: string;
  title: string;
  text: ReactNode;
  tags: string[];
}

const SERVICES: Service[] = [
  {
    no: '01', scene: 'data', caption: '棒グラフと予測の線',
    label: '棒グラフの立体。棒が順に伸び、金色の線が引かれ、いちばん高い棒の上に金色の球が乗る',
    title: 'AI・データ活用ソリューション',
    text: <>需要予測、画像認識による検品、チャットボットによる顧客対応など、貴社の課題に特化したAIモデルをオーダーメイドで開発。社内に眠るデータを分析し、<span className="q">「経験と勘」</span>に頼らない、データに基づいた経営判断をサポート<span className="nw">します。</span></>,
    tags: ['需要予測', '画像認識による検品', 'チャットボット', '電話の自動応答', 'データ分析'],
  },
  {
    no: '02', scene: 'flow', caption: '書類がデータに変わるコンベア',
    label: 'ベルトコンベアの立体。すりガラスの書類が青いゲートを通ると青い立方体に変わる。ベルトの下で金属の歯車が回る',
    title: '業務自動化・効率化支援',
    text: <>日々の入力作業を、RPAやデジタルツールを使って自動化します。人手不足の解消はもちろん、ヒューマンエラーの削減と、社員がクリエイティブな業務に集中できる環境作りを実現<span className="nw">します。</span></>,
    tags: ['入力作業の自動化', 'RPA・デジタルツール', 'ヒューマンエラーの削減'],
  },
  {
    no: '03', scene: 'path', caption: '階段と方位磁針',
    label: '階段の立体。金色の球が一段ずつ跳ねて上り、頂上で止まる。手前に方位磁針',
    title: '地方DX戦略コンサルティング',
    text: <><span className="q">「DXと言われてもピンとこない」</span>という段階からご相談ください。貴社の現状と課題を深くヒアリングし、無理のない導入計画を策定。さらに、現場を支える社内DX人材の育成や、AIを活用した新規事業開発・PoC（実証実験）の支援まで幅広く対応します。システムを入れて終わりではなく、定着し成果が出るまで伴走<span className="nw">します。</span></>,
    tags: ['ヒアリング', '導入計画', 'DX人材の育成', '新規事業・PoC', '定着まで伴走'],
  },
];

const delay = { '--d': '.1s' } as CSSProperties;

/** 02 サービス: 3 行。PC は左右交互に図版（FIG. 01〜03）と本文。3 行のあとに「まずは相談する」 */
export function Services() {
  return (
    <section className="sec services" id="service" aria-labelledby="service-title">
      <div className="wrap">
        <SectionHead
          no="02" ja="サービス" en="Services" titleId="service-title"
          title={<><span className="wb">AI開発から</span><span className="wb">組織づくりまで。</span></>}
          lead={<><span className="wb">ビジネスの成長フェーズに</span><span className="wb">合わせた、</span><span className="wb">最適なDX支援を</span><span className="wb">提供します。</span></>}
        />
        <div className="svc-list">
          {SERVICES.map((s) => (
            <article className="svc" id={`svc-${Number(s.no)}`} key={s.no} aria-labelledby={`svc-${Number(s.no)}-title`}>
              <FigureFrame className="svc__fig rv" scene={s.scene} no={s.no} caption={s.caption} label={s.label} still={`/stills/${s.scene}.webp`} />
              <div className="svc__body rv" style={delay}>
                <p className="svc__no" aria-hidden="true">{s.no}</p>
                <h3 className="svc__title" id={`svc-${Number(s.no)}-title`}>{s.title}</h3>
                <p className="svc__text long-text">{s.text}</p>
                <Tags items={s.tags} />
              </div>
            </article>
          ))}
        </div>
        <p className="svc-cta rv"><Button to={CONTACT_PATH}>まずは相談する</Button></p>
      </div>
    </section>
  );
}
