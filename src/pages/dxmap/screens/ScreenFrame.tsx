import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotion } from '../../../motion/MotionProvider';
import { WIDE } from '../page';
import './screens.css';

interface FrameProps {
  title: string;
  /** 題の右に添える文（予定日・件数・合計など） */
  meta?: ReactNode;
  /** 帯の右端に置く、押すボタン */
  action?: ReactNode;
  children: ReactNode;
}

/** 盤にはさむ紙。上の帯に、題・添える文・「架空のデータ」の断り・押すボタン */
export function ScreenFrame({ title, meta, action, children }: FrameProps) {
  return (
    <div className="scr">
      <div className="scr__bar">
        <h3>{title}</h3>
        {meta && <p className="scr__meta">{meta}</p>}
        <small className="scr__note">架空のデータによる画面の例</small>
        {action}
      </div>
      {children}
    </div>
  );
}

/** 画面の主なボタン。押した後は、金の塗りから金の輪に替わる。width は 1440×810 のときの幅で、前後で変えない */
export function GoButton({ done, undo = '元に戻す', width, disabled, onClick, children }: { done?: boolean; undo?: string; width: number; disabled?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <button type="button" className="scr-go" data-on={done || undefined} disabled={disabled} style={{ minWidth: `calc(var(--u) * ${width})` }} onClick={onClick}>
      {done ? undo : children}
    </button>
  );
}

/** 3D の版と同じ横長の盤で出すか。狭い幅では縦に積む形にする（CSS の 900px と同じ境目） */
export function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const mq = window.matchMedia(WIDE), onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

/** 1 件ずつ順に進む動き。count 件が終わるまで done が増える。「視差効果を減らす」の端末では一度に終わる */
export function useSequence(count: number, interval = 260) {
  const { prefersStill } = useMotion();
  const [done, setDone] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearInterval(timer.current), []);
  return {
    done,
    run() {
      clearInterval(timer.current);
      if (prefersStill) { setDone(count); return; }
      let n = 0;
      setDone(0);
      timer.current = window.setInterval(() => { setDone(++n); if (n >= count) clearInterval(timer.current); }, interval);
    },
    reset() { clearInterval(timer.current); setDone(0); },
  };
}

/** 数字と単位の間の空白で折り返さないようにする（「1／枚ずつ」を防ぐ） */
export const jp = (text: string) => text.replace(/ /g, '\u00a0');

/** 3 桁ごとの区切り。負の数の「–」は、数字と同じ書体に入っている記号 */
export const num = (n: number) => n.toLocaleString('ja-JP').replace('-', '–');
export const pct = (n: number) => `${n.toFixed(1).replace('-', '–')}%`;
export const yen = (n: number) => `${num(n)} 円`;

const WEEKDAYS = '日月火水木金土';
/** 3/24（水）。画面の例は、どれも 2027 年 3 月 */
export const day = (month: number, date: number) => { const d = new Date(2027, month - 1, date); return `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[d.getDay()]}）`; };
export const weekday = (month: number, date: number) => WEEKDAYS[new Date(2027, month - 1, date).getDay()];
