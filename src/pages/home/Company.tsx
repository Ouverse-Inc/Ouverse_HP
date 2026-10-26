import type { CSSProperties } from 'react';
import { SectionHead } from '../../components/ui/SectionHead';
import { DotTitle } from '../../components/ui/SectionLabel';
import logoHachi from '../../assets/040e7adf9e0efdfcd5d1a19b3786819fae99b135.webp';
import logoTellgrit from '../../assets/8690af00519d1a06d76fbb38932ddba6a136f575.webp';
import logoTonaris from '../../assets/partner-tonaris.webp';
import './Company.css';

/** 04 会社概要: PC は左の段に表とパートナー、右の段に企業理念。スマホは 表 → 企業理念 → パートナー の順 */
export function Company() {
  return (
    <section className="sec company" id="company" aria-labelledby="company-title">
      <div className="wrap">
        <SectionHead
          no="04" ja="会社概要" en="Company" titleId="company-title"
          title={<><span className="wb">地域に根差したIT支援で、</span><br className="pc" /><span className="wb">ビジネスの持続的成長を</span><span className="wb">実現します。</span></>}
        />
        <div className="company__grid">
          <dl className="profile rv">
            <div><dt>会社名</dt><dd>株式会社オウバース</dd></div>
            <div><dt>設立</dt><dd>2025年7月</dd></div>
            <div><dt>代表取締役</dt><dd>岩月 優樹</dd></div>
            <div><dt>所在地</dt><dd>〒648-0073<br />和歌山県橋本市<span className="nw">市脇1丁目3-18</span></dd></div>
            <div><dt>資本金</dt><dd>1,000,000円</dd></div>
            <div><dt>事業内容</dt><dd><span className="wb">AI・データ活用</span><span className="wb">ソリューション開発、</span><span className="wb">業務自動化支援、</span><span className="wb">DX戦略コンサルティング</span></dd></div>
          </dl>
          <div className="philo glass rv" style={{ '--d': '.1s' } as CSSProperties}>
            <h3 className="philo__head">企業理念</h3>
            <div className="philo__body">
              <p className="long-text">私たち株式会社オウバースは、単なるシステム開発会社ではありません。私たちの使命は、テクノロジーという最強の武器を使って、地方企業のポテンシャルを最大限に引き出す<span className="nw">ことです。</span></p>
              <p className="long-text"><span className="q">「DX」</span>や<span className="q">「AI」</span>という言葉が飛び交う現代ですが、地方の現場では<span className="q">「何から始めればいいかわからない」「導入しても使いこなせない」</span>という声が後を絶ちません。最先端の技術と、現場の実情。この二つの間にある深い溝を埋めるのが、私たちの<span className="nw">役割です。</span></p>
              <p className="long-text">システムを導入して終わりではありません。それが現場に定着し、業務が変わり、利益が生まれ、そこで働く人々の表情が明るくなるまで。私たちは長期的なパートナーとして、泥臭く、かつスマートに伴走し続けます。場所の制約を超え、地方から世界へ通じるビジネスを共に創り上げる。それが、私たちの<span className="nw">約束です。</span></p>
            </div>
            <p className="philo__quote"><span className="wb">テクノロジーの力で</span><span className="wb">地域ビジネスを支え、</span><span className="wb">持続可能な成長を</span><span className="wb">実現します</span></p>
          </div>
          <div className="partners rv">
            <DotTitle className="partners__title">パートナー企業</DotTitle>
            <ul className="partners__list">
              <li className="partners__item glass"><img src={logoHachi} alt="HACHI" width={736} height={192} loading="lazy" /></li>
              <li className="partners__item glass"><img src={logoTellgrit} alt="TELLGRIT Marketing" width={742} height={228} loading="lazy" /></li>
              {/* トナリスのロゴは縦に積んだ形（ほぼ正方形）なので、横長の 2 社より高く出し、見た目の大きさ（面積）をそろえる（Company.css） */}
              <li className="partners__item partners__item--stack glass"><img src={logoTonaris} alt="株式会社トナリス" width={238} height={240} loading="lazy" /></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
