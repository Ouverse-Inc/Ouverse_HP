import { Link } from 'react-router-dom';
import { Phrases } from '../legal/JpText';
import { Logo } from '../ui/Logo';
import { CONTACT_FORM_URL, CONTACT_PAGE_PATH, READS, SECTIONS } from './nav';
import './SiteFooter.css';

const [about, service, approach, company] = SECTIONS;

/** フッター（暗い面はここだけ）。リンク、/privacy、/security、/terms、コピーライト */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="ftr__top">
          <div className="ftr__brand">
            <Logo label="Ouverse" />
            <p>
              <span className="ftr__name">株式会社オウバース</span><br />
              <span className="wb">地域ビジネスの課題を</span><span className="wb">ITの力で解決し、</span><span className="wb">持続可能な成長を</span><span className="wb">実現する。</span>
            </p>
          </div>
          <nav className="ftr__nav" aria-label="フッターメニュー">
            <div className="ftr__col">
              <h2>サイト</h2>
              <ul>
                <li><Link to="/">トップページ</Link></li>
                {[about, service, approach].map((s) => <li key={s.id}><Link to={`/#${s.id}`}>{s.label}</Link></li>)}
              </ul>
            </div>
            <div className="ftr__col">
              <h2>会社</h2>
              <ul>
                <li><Link to={`/#${company.id}`}>{company.label}</Link></li>
                {[READS[1], READS[0]].map((r) => <li key={r.to}><Link to={r.to}><span><Phrases parts={r.parts} /></span></Link></li>)}
              </ul>
            </div>
            <div className="ftr__col">
              <h2>お問い合わせ</h2>
              <ul>
                <li><Link to={CONTACT_PAGE_PATH}>お問い合わせ</Link></li>
                <li><a href={CONTACT_FORM_URL} target="_blank" rel="noopener">フォームを開く<span className="sr-only">（新しいタブで開きます）</span></a></li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="ftr__bottom">
          <ul className="ftr__legal">
            <li><Link to="/privacy">プライバシーポリシー</Link></li>
            <li><Link to="/security">セキュリティポリシー</Link></li>
            <li><Link to="/terms">利用規約</Link></li>
          </ul>
          <p>© 2025 株式会社オウバース. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
