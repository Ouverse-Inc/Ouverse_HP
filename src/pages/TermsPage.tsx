import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { CONTACT_PAGE_PATH } from '../components/layout/nav';
import { Phrases } from '../components/legal/JpText';
import { PageHeader } from '../components/ui/PageHeader';
import '../components/legal/InfoSheet.css';

// 利用規約の枠。本文は法務の確認が済むまで載せない（「準備中」とお問い合わせへの案内だけ）。
// 本文が無いあいだは検索結果に載せない（noindex。sitemap.xml にも入れない）。

export default function TermsPage() {
  return (
    <>
      <SEO path="/terms" />
      <Helmet><meta name="robots" content="noindex" /></Helmet>
      <div className="info">
        <PageHeader ja="利用規約" title={<Phrases parts={['利用規約']} />} />
        <div className="wrap">
          <div className="info__sheet">
            <div className="info__notice">
              <p>準備中です。</p>
              <p>
                <span className="wb">お問い合わせは</span><span className="wb"><Link to={CONTACT_PAGE_PATH}>お問い合わせページ</Link>へ</span><span className="wb">お願いいたします。</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
