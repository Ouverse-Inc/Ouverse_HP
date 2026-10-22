import type { CSSProperties, ReactNode } from 'react';
import { SectionLabel } from './SectionLabel';
import './SectionHead.css';

interface SectionHeadProps {
  no: string;
  ja: string;
  en: string;
  /** h2 の id（section の aria-labelledby に使う） */
  titleId: string;
  /** 見出し。文節を <span className="wb"> で区切って渡す */
  title: ReactNode;
  /** リード文。PC では 4 段目の縦線から 40px 内側に置く */
  lead?: ReactNode;
}

/**
 * 章の見出しの行: ラベル → 見出し（1〜3 段）→ リード文（4〜6 段）。
 * PC（960px 以上）は背景の 6 段の縦線にそろえる。リード文が無いときは見出しを全幅にする。
 */
export function SectionHead({ no, ja, en, titleId, title, lead }: SectionHeadProps) {
  return (
    <div className="sec-head">
      <SectionLabel className="rv" no={no} ja={ja} en={en} />
      <h2 className={`h2 rv${lead ? '' : ' sec-head__wide'}`} id={titleId}>{title}</h2>
      {lead && <p className="lead rv" style={{ '--d': '.1s' } as CSSProperties}>{lead}</p>}
    </div>
  );
}
