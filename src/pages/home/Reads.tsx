import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon';
import { DotTitle } from '../../components/ui/SectionLabel';
import './Reads.css';

/** 読みもの: /ai-future と /identity の行リンク（題・既存の副題・丸い矢印） */
export function Reads() {
  return (
    <section className="reads" aria-labelledby="reads-title">
      <div className="wrap reads__in rv">
        <DotTitle as="h2" id="reads-title" className="reads__title">読みもの</DotTitle>
        <ul className="reads__list">
          <li>
            <Link to="/ai-future">
              <span className="reads__t"><span className="wb">地域産業の未来と</span><span className="wb">AIという選択肢</span></span>
              <span className="reads__d"><span className="wb q">「座して待つか、武器を取るか」</span><span className="wb">岐路に立つ地方企業の皆様へ</span></span>
              <span className="reads__ic" aria-hidden="true"><Icon name="arrow" /></span>
            </Link>
          </li>
          <li>
            <Link to="/identity">
              <span className="reads__t">企業理念・ビジョン</span>
              <span className="reads__d"><span className="wb">私たちの使命・</span><span className="wb">目指す姿・</span><span className="wb">提供する価値</span></span>
              <span className="reads__ic" aria-hidden="true"><Icon name="arrow" /></span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
