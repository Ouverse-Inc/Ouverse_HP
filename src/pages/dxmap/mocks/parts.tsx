import { useState, type CSSProperties, type ReactNode } from 'react';
import { ScreenFrame, jp, useSequence } from '../screens/ScreenFrame';
import type { Mark, MockKind } from './types';
import './mocks.css';

/** 押すと count 段の変化が total ミリ秒で順に起き、もう一度押すと元に戻る */
export function useRun(count: number, total = 1200) {
  const { done, run, reset } = useSequence(count, Math.round(total / count));
  const [on, setOn] = useState(false);
  return { on, done: on ? done : 0, end: on && done >= count, toggle() { if (on) reset(); else run(); setOn(!on); } };
}

interface FrameProps {
  kind: MockKind; title: string; touch: string; run: ReturnType<typeof useRun>; children: ReactNode;
  /** 下の帯の文。押す前と、変化が終わった後 */
  before: string; after: string;
  /** 終わった後の帯を注意の色にする */
  warn?: boolean;
}

/** ひな形の画面の枠。押すボタン・中身・下の帯 */
export function MockFrame({ kind, title, touch, run, before, after, warn, children }: FrameProps) {
  return (
    <ScreenFrame title={title} action={<button type="button" data-on={run.on || undefined} onClick={run.toggle}>{run.on ? '元に戻す' : touch}</button>}>
      <div className={`mk mk-${kind}`} data-on={run.on || undefined} data-end={run.end || undefined}>{children}</div>
      <p className="scr__result" role="status" data-on={(run.end && !warn) || undefined} data-warn={(run.end && warn) || undefined}>{jp(run.end ? after : before)}</p>
    </ScreenFrame>
  );
}

export type Tone = 'ok' | 'now' | 'plan' | 'warn' | 'bad';
const SHAPES: Record<Tone, ReactNode> = {
  ok: <><circle cx="8" cy="8" r="7.5" fill="currentColor" /><path d="m4.6 8.3 2.3 2.3 4.5-5" /></>,
  now: <><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" /><path d="M8 3.6a4.4 4.4 0 0 1 0 8.8z" fill="currentColor" stroke="none" /></>,
  plan: <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" />,
  warn: <><path d="M8 1 15.6 14.6H.4z" fill="currentColor" stroke="currentColor" strokeWidth=".8" strokeLinejoin="round" /><path d="M8 5.6v4M8 11.9v.5" /></>,
  bad: <><circle cx="8" cy="8" r="7.5" fill="currentColor" /><path d="m5.3 5.3 5.4 5.4m0-5.4-5.4 5.4" /></>,
};
/** 状態の印。色が無くても形で分かる */
export const Sign = ({ is }: { is: Tone }) => <svg className="mk-sign" data-tone={is} viewBox="0 0 16 16" aria-hidden="true">{SHAPES[is]}</svg>;
export const Tag = ({ is, children }: { is: Tone; children: ReactNode }) => <span className="mk-tag" data-tone={is}><Sign is={is} />{children}</span>;

export const MARKS: Record<Mark, { is: Tone; label: string }> = {
  done: { is: 'ok', label: '済み' }, now: { is: 'now', label: '進行中' }, plan: { is: 'plan', label: '予定' }, warn: { is: 'warn', label: '注意' },
};

/** 長い文の中のカタカナの語が、狭い幅で途中から折れないようにする */
export const flow = (text: string) => jp(text).replace(/[ァ-ヶー]{2,}/g, (word) => [...word].join('\u2060'));

/** CSS の変数を style に渡す */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
export const num = (n: number) => n.toLocaleString('ja-JP');
/** 文字の幅の見当（全角 1、半角 .6） */
export const em = (text: string) => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 0x2000 ? 0.6 : 1), 0);
/** 0〜100 の座標の点を結ぶ線 */
export const line = (points: { x: number; y: number }[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
