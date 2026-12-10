import { SNS_LEGAL, SNS_LEGAL_VALUES } from '../../legal/sns-values.js';
import { Phrases } from './JpText';
import { Mail } from './LegalParts';

// /terms と /sns-privacy の末尾（問い合わせ先と制定日）。2 ページで同じ値を出す。

/** 問い合わせ先。privacy を付けると、個人情報の責任者と、削除の依頼の窓口であることを足す（/sns-privacy） */
export function SnsContact({ privacy }: { privacy?: boolean }) {
  return (
    <>
      <div className="legal-sub">
        <h3 className="legal-sub__title"><Phrases parts={['本サービスを', '提供する会社']} /></h3>
        <div className="legal-art__p">
          <p>{SNS_LEGAL.providerName}</p>
          <p>住所: {SNS_LEGAL.providerAddress}</p>
          {privacy && <p>個人情報の取り扱いの責任者: {SNS_LEGAL.providerPrivacyOfficer}</p>}
        </div>
      </div>
      <div className="legal-sub">
        <h3 className="legal-sub__title"><Phrases parts={['本サービスを', '作って動かす会社', ...(privacy ? ['(問い合わせと', '削除の依頼の窓口)'] : ['(問い合わせの窓口)'])]} /></h3>
        <div className="legal-art__p">
          <p>株式会社オウバース</p>
          <p>住所: 〒648-0073 和歌山県橋本市<span className="nw">市脇1丁目3-18</span></p>
          <p>窓口: <Mail /></p>
        </div>
      </div>
    </>
  );
}

/** 制定日。公開する日が決まっていなければ印を出す */
export function SnsEnacted() {
  const date = SNS_LEGAL_VALUES.effectiveDate;
  if (!date) return <p className="legal__enacted">制定日: {SNS_LEGAL.effectiveDate}</p>;
  const [y, m, d] = date.split('-').map(Number);
  return <p className="legal__enacted"><time dateTime={date}>{`${y}年${m}月${d}日`}</time>制定</p>;
}
