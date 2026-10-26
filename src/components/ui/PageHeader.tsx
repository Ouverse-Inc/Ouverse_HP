import type { CSSProperties, ReactNode } from 'react';
import { SectionLabel } from './SectionLabel';
import './PageHeader.css';

interface PageHeaderProps {
  /** 章のラベル（番号・日本語・小さな英語）。番号を付けないページは no を省く */
  no?: string;
  ja: string;
  en?: string;
  /** h1。ページに 1 つ。文節を <span className="wb"> で区切って渡す */
  title: ReactNode;
  /** リード文（既存の副題） */
  lead?: ReactNode;
  /** 右に置く小さな 3D（<StageView>）。規約のページ（/privacy、/security）では渡さない */
  aside?: ReactNode;
  /** h1 の id（section の aria-labelledby に使う） */
  titleId?: string;
}

/**
 * 下層ページの頭: 灰白の地、章のラベル、h1（--fs-page）、リード文。PC は右に小さな 3D を 1 つ置ける。
 * 固定ヘッダーの高さの分だけ上を空ける。
 */
export function PageHeader({ no, ja, en, title, lead, aside, titleId = 'page-title' }: PageHeaderProps) {
  return (
    <section className={`page-head${aside ? ' page-head--aside' : ''}`} aria-labelledby={titleId}>
      <div className="wrap page-head__in">
        <div className="page-head__copy">
          {no ? <SectionLabel className="rv" no={no} ja={ja} en={en} /> : <p className="page-head__kicker rv">{ja}</p>}
          <h1 className="page-head__title rv" id={titleId}>{title}</h1>
          {lead && <p className="page-head__lead lead rv" style={{ '--d': '.1s' } as CSSProperties}>{lead}</p>}
        </div>
        {aside && <div className="page-head__aside">{aside}</div>}
      </div>
    </section>
  );
}
