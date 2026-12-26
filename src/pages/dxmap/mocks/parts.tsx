import { Fragment, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { GoButton, ScreenFrame, jp, num, useSequence } from '../screens/ScreenFrame';
import type { Shown } from './change';
import { useGlide, useSlide } from './motion';
import type { Mark, MockKind, MockProps, Notice } from './types';
import './mocks.css';

/** 見せ場（読み取り・照らし合わせ・予測の線など）が、開いてから終わるまでのミリ秒 */
const OPENING = 950;

/** 画面の例の進み。after があれば、開いたときに見せ場（show 段）が動き、押すと turns が上から順に変わる。
    after が無ければ、押したときに見せ場が ms をかけて動く。もう一度押すと元に戻る */
export function useRun<K extends MockKind>({ after }: MockProps<K>, { show = 0, turns = [], ms = 1200 }: { show?: number; turns?: string[]; ms?: number }) {
  const live = !!after, count = Math.max(1, live ? turns.length + (after.notice ? 1 : 0) : show + turns.length);
  const opening = useSequence(show || 1, Math.round(OPENING / (show || 1)));
  const press = useSequence(count, live ? Math.min(190, Math.round(900 / count)) : Math.round(ms / count));
  const [on, setOn] = useState(false), [skipped, setSkipped] = useState(false);
  useLayoutEffect(() => {
    if (live) opening.run();
    // 開いたときに 1 度だけ動かす
  }, []);
  const done = on ? press.done : 0, changed = live ? done : Math.max(0, done - show);
  const shown = !live ? Math.min(show, done) : skipped ? show : Math.min(show, opening.done);
  const slide = useSlide(changed);
  return {
    live, on, shown, changed, ref: slide.ref,
    /** 見せ場が終わった */
    full: shown >= show && (live || on),
    /** 押した後の動きが終わった */
    end: on && done >= count,
    hit: (key: string) => { const at = turns.indexOf(key); return at >= 0 && at < changed; },
    /** 印の付いた所がある */
    marked: live && changed > 0 && turns.length > 0,
    toggle() {
      slide.mark();
      setSkipped(true);
      if (on) press.reset(); else press.run();
      setOn(!on);
    },
  };
}
export type Run = ReturnType<typeof useRun>;

interface FrameProps {
  kind: MockKind;
  screen: MockProps<MockKind>;
  run: Run;
  children: ReactNode;
  /** 帯の題。画面の題はすぐ上にあるので、くり返さず、中身から数えられることを出す */
  head: string;
  /** after の無い画面で、下の帯に出す文。押す前と、変化が終わった後 */
  before: string; result: string;
  /** after の無い画面で、終わった後の帯を注意の色にする */
  warn?: boolean;
}

/** ひな形の画面の枠。押すボタン・中身・下の帯。知らせが届く画面では、帯の右に相手のスマホの上の端を置く */
export function MockFrame({ kind, screen: { touch, idle, after }, run, head, before, result, warn, children }: FrameProps) {
  const alarm = run.end && warn && !after, notice = after?.notice;
  return (
    // 「左 / 右」の題だけは長くなるので、幅が足りないときに / の後で折り返す
    <ScreenFrame title={jp(head).replace('/\u00a0', '/ ')} action={<GoButton done={run.on} width={182} onClick={run.toggle}>{touch}</GoButton>}>
      <div ref={run.ref} className={`mk mk-${kind}`} data-live={run.live || undefined} data-on={(run.live ? run.shown > 0 : run.on) || undefined} data-end={run.full || undefined}>{children}</div>
      <div className="scr__result" data-on={(run.end && !alarm) || undefined} data-warn={alarm || undefined} data-phone={notice && ''}>
        <p role="status">{flow(run.end ? after?.say ?? result : idle ?? (after ? '' : before))}</p>
        {run.marked && <small aria-hidden="true"><i />変わった所</small>}
        {notice && <Phone {...notice} on={run.end} />}
      </div>
    </ScreenFrame>
  );
}

/** 相手のスマホの上の端。押すと、知らせが下から上がって届く */
const Phone = ({ to, text, on }: Notice & { on: boolean }) => (
  <div className="mk-phone">
    {!on && <small>{to}のスマホ</small>}
    <div data-on={on || undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a5.6 5.6 0 0 0-5.6 5.6c0 4.6-1.9 6-1.9 6h15s-1.9-1.4-1.9-6A5.6 5.6 0 0 0 12 4zM10.2 18.6a1.9 1.9 0 0 0 3.6 0" /></svg>
      <b>{to}</b><small>今</small>
      <p>{flow(text)}</p>
    </div>
  </div>
);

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

/** 行に付ける印: 変わった・新しい・上（下）の行が無くなった。行は、並びが替わると滑る */
export const rowMarks = ({ key, was, moved, hit, cut }: Shown<unknown>) => ({ 'data-slide': key, 'data-new': (hit && was === undefined) || undefined, 'data-moved': (hit && moved) || undefined, 'data-cut': cut });

/** 替わりうる文字。替わった後は、前の文字を線で消して残す。後ろに書き足しただけのときと、room（全角の字数）に入らないときは、読み上げにだけ残す */
export function Edit({ was, children: now, hit = true, room = 99 }: { was?: string; children: string; hit?: boolean; room?: number }) {
  if (!hit || was === undefined || was === now) return <>{now}</>;
  return (
    <span className="mk-edit">
      {!now.startsWith(was) && em(was) + em(now) <= room && <s aria-hidden="true">{was}</s>}<span>{now}</span><span className="sr-only">（前は{was}）</span>
    </span>
  );
}
/** 線で消す、前の数。負の数は、線がマイナスとつながって正の数に見えないように、マイナスの後を空ける */
export const Was = ({ children: n }: { children: number }) => <s>{n < 0 && <i>–</i>}{num(Math.abs(n))}</s>;
/** 回って替わる数。show は数の書き方 */
export function Roll({ children: to, show = num }: { children: number; show?(n: number): string }) {
  const [now] = useGlide([to]);
  return <>{show(now === to ? to : Number(now.toFixed(String(to).split('.')[1]?.length ?? 0)))}</>;
}

/** 文を、折り返してよい所で分ける。ひらがな・句読点の後で、語の境目だけ。Safari は word-break: auto-phrase が効かないので、自分で分ける */
const words = new Intl.Segmenter('ja', { granularity: 'word' });
function phrases(text: string) {
  const list = [...words.segment(text)], polite = (s?: string) => s === 'お' || s === 'ご';
  const cuts = list.filter(({ index, segment }, i) => i && /[ぁ-ん、。！？）」・]/.test(text[index - 1]) && !polite(list[i - 1].segment)
    && !/[〇一二三四五六七八九十百千数何\d]\s?か$/.test(text.slice(0, index)) // 「二か所」「3 か月」
    && (!/[ぁ-んー、。！？）」・\s]/.test(segment[0]) || (polite(segment) && /[^ぁ-ん]/.test(list[i + 1]?.segment[0] ?? '')))).map((s) => s.index);
  return [0, ...cuts].map((at, i) => text.slice(at, cuts[i]));
}
/** 折り返す文。数字と単位の間の空白では折り返さない（英文の空白はそのまま）。loose は、空白を項目の区切りに使うレシートなどの文で、数字の後のほかは空白で折り返す */
export const flow = (text: string, loose = false): ReactNode => phrases(text.replace(loose ? /(?<=\d) (?![A-Za-z(¥])/g : /(?<![A-Za-z.,!?'’]) | (?![A-Za-z(])/g, '\u00a0')).map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{p}</Fragment>);

/** 英数字で終わる語の後は、和文との間を空ける（「12/26 まで」「土曜まで」） */
export const then = (word: string, tail: string) => (/[!-~]$/.test(word) ? `${word} ${tail}` : word + tail);

/** CSS の変数を style に渡す */
export const vars = (v: Record<`--${string}`, string | number>) => v as CSSProperties;
/** 文字の幅の見当（全角 1、半角 .6） */
export const em = (text: string) => [...text].reduce((sum, c) => sum + (c.charCodeAt(0) < 0x2000 ? 0.6 : 1), 0);
/** 0〜100 の座標の点を結ぶ線 */
export const line = (points: { x: number; y: number }[]) => points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join('');
