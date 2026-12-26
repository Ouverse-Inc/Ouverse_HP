import type { ReactNode } from 'react';

/** 同じ・済み = チェック / 違う・期日すぎ = 三角 / 今日まで・確かめ中 = 時計。色だけに頼らず、必ず言葉を添えて使う */
const SHAPES = {
  ok: <path d="M2.5 7.4 5.7 10.5 11.5 3.7" strokeWidth="1.7" />,
  ng: <><path d="M7 1.2 13.4 12.6H.6z" fill="currentColor" stroke="none" /><path d="M7 5v3.7M7 10v1.1" stroke="#fff" strokeWidth="1.5" strokeLinecap="butt" /></>,
  wait: <><circle cx="7" cy="7" r="5.4" strokeWidth="1.7" /><path d="M7 4v3.2l2.2 1.4" strokeWidth="1.5" /></>,
};
export const Mark = ({ is }: { is: keyof typeof SHAPES }) => <svg className="scr-mark" data-is={is} viewBox="0 0 14 14" aria-hidden="true">{SHAPES[is]}</svg>;
/** 印と言葉 */
export const State = ({ is, tone, children }: { is?: keyof typeof SHAPES; tone?: 'warn' | 'now'; children: ReactNode }) => <span className="scr-state" data-tone={tone}>{is && <Mark is={is} />}{children}</span>;

const SKY = {
  sun: <><circle cx="8" cy="8" r="3.1" /><path d="M8 1.6v1.7M8 12.7v1.7M1.6 8h1.7M12.7 8h1.7M3.5 3.5l1.2 1.2M11.3 11.3l1.2 1.2M12.5 3.5l-1.2 1.2M4.7 11.3l-1.2 1.2" /></>,
  cloud: <path d="M4.6 12.2a2.7 2.7 0 0 1-.2-5.4 3.9 3.9 0 0 1 7.4-.3 2.9 2.9 0 0 1 .1 5.7z" />,
  rain: <path d="M2 8.4a6 6 0 0 1 12 0zM8 8.4v4a1.5 1.5 0 0 1-3 0M8 1.4v1" />,
};
export type Weather = keyof typeof SKY;
export const Sky = ({ is }: { is: Weather }) => <svg className="scr-sky" data-is={is} viewBox="0 0 16 16" aria-hidden="true">{SKY[is]}</svg>;
