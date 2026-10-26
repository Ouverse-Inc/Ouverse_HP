import type { CSSProperties } from 'react';
import './SectionLabel.css';

interface SectionLabelProps {
  /** 番号（"01" など）。等幅・コバルト */
  no: string;
  /** 日本語（太字） */
  ja: string;
  /** 小さな英語（等幅・灰色）。章のラベルだけに付ける */
  en?: string;
  className?: string;
  style?: CSSProperties;
}

/** 章のラベル: 番号 → 短い罫線 → 日本語 → 小さな英語 */
export function SectionLabel({ no, ja, en, className, style }: SectionLabelProps) {
  return (
    <p className={`label${className ? ` ${className}` : ''}`} style={style}>
      <span className="label__no">{no}</span>
      <span className="label__ja">{ja}</span>
      {en && <span className="label__en">{en}</span>}
    </p>
  );
}

/** 小見出し（コバルトの点＋日本語）。企業理念・パートナー企業・読みものに使う */
export function DotTitle({ as: Tag = 'h3', id, children, className }: { as?: 'h2' | 'h3' | 'h4'; id?: string; children: string; className?: string }) {
  return <Tag id={id} className={`dot-title${className ? ` ${className}` : ''}`}>{children}</Tag>;
}
