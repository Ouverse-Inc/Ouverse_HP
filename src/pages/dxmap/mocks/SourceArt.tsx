import type { ReactNode } from 'react';
import type { MockData } from './types';

type Source = MockData['capture']['source'];
const WAVE = [3, 7, 12, 20, 14, 26, 34, 22, 30, 40, 28, 18, 32, 24, 12, 20, 36, 30, 16, 24, 38, 26, 14, 22, 30, 18, 10, 16, 8, 4];

/** 元の紙・写真・音声の絵。文字は上に重ねる（SourceArt の外） */
const ART: Record<Source, ReactNode> = {
  // 写るもの（領収書・計器など）は画面ごとに違うので、台とカメラの枠だけを描き、読み取る文を紙として枠の中に重ねる
  写真: (
    <svg viewBox="0 0 160 140" preserveAspectRatio="xMidYMid slice">
      <path className="mk-a1" d="M0 0h160v140H0z" /><path className="mk-a2" d="M0 48h160v92H0z" />
    </svg>
  ),
  音声: <svg viewBox="0 0 150 44" preserveAspectRatio="none">{WAVE.map((h, i) => <rect key={i} x={i * 5 + 1.4} y={22 - h / 2} width="2.2" height={h} />)}</svg>,
  手書き: <svg viewBox="0 0 24 24"><path d="m4 20 1.2-4.6L16.4 4.2a1.7 1.7 0 0 1 2.4 0l1 1a1.7 1.7 0 0 1 0 2.4L8.6 18.8zM14.6 6l3.4 3.4" /></svg>,
  FAX: <svg viewBox="0 0 24 24"><path d="M7 9V3h10v6M5 9h14a1 1 0 0 1 1 1v9H4v-9a1 1 0 0 1 1-1zM8 13h8v3H8z" /></svg>,
  メール: <svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3.4 5.6 12 13l8.6-7.4" /></svg>,
};
export const SourceArt = ({ source }: { source: Source }) => <span className="mk-capture__art" aria-hidden="true">{ART[source]}</span>;
