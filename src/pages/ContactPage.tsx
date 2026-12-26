import { Suspense, lazy } from 'react';
import { useLocation } from 'react-router-dom';
import SEO from '../components/SEO';
import { CONTACT_EMAIL } from '../components/layout/nav';
import { Phrases } from '../components/legal/JpText';
import { PageHeader } from '../components/ui/PageHeader';
import '../components/legal/InfoSheet.css';

// 問い合わせのページ。ハッシュの無い URL（/contact）が要る外部サービスの審査（Support URL）にも使う。
// 載せるのは会社名・所在地（都道府県まで）・メールアドレスだけ。フォームは置かない（2026-12-06 依頼主の確認）。

/** DX マップの画面の例を見て来たとき（?go=…）だけ読む。見ていた画面と、メールの下書き */
const Consult = lazy(() => import('./dxmap/go/Consult'));

export default function ContactPage() {
  const fromMap = new URLSearchParams(useLocation().search).has('go');
  return (
    <>
      <SEO path="/contact" />
      <div className="info">
        <PageHeader
          ja="お問い合わせ"
          title={<Phrases parts={['お問い合わせ']} />}
          lead={<Phrases parts={['ご相談やお見積もりなど、', '下記のメールアドレスまで', 'お気軽に', 'お問い合わせください。']} />}
        />
        <div className="wrap">
          {fromMap && <Suspense><Consult /></Suspense>}
          <div className="info__sheet">
            <dl className="info-list">
              <div>
                <dt>会社名</dt>
                <dd>株式会社オウバース</dd>
              </div>
              <div>
                <dt>所在地</dt>
                <dd>和歌山県</dd>
              </div>
              <div>
                <dt>メール</dt>
                <dd><a className="info__mail" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </>
  );
}
