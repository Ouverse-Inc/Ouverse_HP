import { StageView } from '../stage/StageView';
import { Button } from '../ui/LinkButton';
import { SectionLabel } from '../ui/SectionLabel';
import { CONTACT_FORM_URL } from '../layout/nav';
import './Contact.css';

/**
 * お問い合わせの面: 白い面に薄い方眼。左に見出しと Google フォームのボタン、右に浮かぶ立体。
 * トップの 05 章。下層ページの最後にも同じ面を置く（<StageProvider> の中で使う。番号は no で変える）。
 */
export function Contact({ no = '05' }: { no?: string }) {
  return (
    <section className="sec contact" id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div className="contact__panel rv">
          <div className="contact__copy">
            <SectionLabel no={no} ja="お問い合わせ" en="Contact" />
            <h2 className="contact__title" id="contact-title">
              <span className="wb">「DXと言われても</span><span className="wb">ピンとこない」</span><br className="pc" />
              <span className="wb">という段階から</span><span className="wb">ご相談ください。</span>
            </h2>
            <p>
              <span className="wb">ご相談やお見積もりなど、</span><span className="wb">お気軽にお問い合わせください。</span><br className="pc" />
              <span className="wb">専門スタッフが丁寧に</span><span className="wb">対応いたします。</span>
            </p>
            <div className="contact__actions">
              <Button href={CONTACT_FORM_URL}>お問い合わせフォームへ</Button>
              <span className="contact__note">Googleフォームが開きます</span>
            </div>
          </div>
          <StageView scene="contact" className="contact__stage" still="/stills/contact.webp" label="金色の球、ガラスの輪、紺の立方体などがゆっくり浮かぶ3Dの立体" />
        </div>
      </div>
    </section>
  );
}
