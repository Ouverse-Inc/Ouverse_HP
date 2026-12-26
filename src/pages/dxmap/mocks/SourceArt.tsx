import type { ReactNode } from 'react';
import type { MockData } from './types';

type Source = MockData['capture']['source'];
const WAVE = [3, 7, 12, 20, 14, 26, 34, 22, 30, 40, 28, 18, 32, 24, 12, 20, 36, 30, 16, 24, 38, 26, 14, 22, 30, 18, 10, 16, 8, 4];

/** 元の紙・写真・音声の絵。文字は上に重ねる（SourceArt の外） */
const ART: Record<Source, ReactNode> = {
  // どの業種でも使えるように、台の上の箱と、カメラの枠だけにする
  写真: (
    <svg viewBox="0 0 160 140" preserveAspectRatio="xMidYMid slice">
      <path className="mk-a1" d="M0 0h160v140H0z" /><path className="mk-a2" d="M0 66h160v74H0z" />
      <path className="mk-a3" d="M46 30l34-9 34 9-34 10z" /><path className="mk-a4" d="M46 30l34 10v38L46 66z" /><path className="mk-a5" d="M114 30 80 40v38l34-12z" /><path className="mk-a3" d="m60 34 34-9 7 2-34 9v11l-7-2z" />
      <path className="mk-a6" d="M26 24V14h12M122 14h12v10M134 74v10h-12M38 84H26V74" />
    </svg>
  ),
  音声: <svg viewBox="0 0 150 44" preserveAspectRatio="none">{WAVE.map((h, i) => <rect key={i} x={i * 5 + 1.4} y={22 - h / 2} width="2.2" height={h} />)}</svg>,
  手書き: <svg viewBox="0 0 24 24"><path d="m4 20 1.2-4.6L16.4 4.2a1.7 1.7 0 0 1 2.4 0l1 1a1.7 1.7 0 0 1 0 2.4L8.6 18.8zM14.6 6l3.4 3.4" /></svg>,
  FAX: <svg viewBox="0 0 24 24"><path d="M7 9V3h10v6M5 9h14a1 1 0 0 1 1 1v9H4v-9a1 1 0 0 1 1-1zM8 13h8v3H8z" /></svg>,
  メール: <svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3.4 5.6 12 13l8.6-7.4" /></svg>,
};
export const SourceArt = ({ source }: { source: Source }) => <span className="mk-capture__art" aria-hidden="true">{ART[source]}</span>;
