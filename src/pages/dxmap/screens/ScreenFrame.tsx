import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMotion } from '../../../motion/MotionProvider';
import './screens.css';

/** 画面の例の枠。上の帯に、題・「架空のデータ」の断り・押すボタン */
export function ScreenFrame({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="scr">
      <div className="scr__bar">
        <b>{title}</b>
        <small>架空のデータによる画面の例</small>
        {action}
      </div>
      {children}
    </div>
  );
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

export const yen = (n: number) => `${n.toLocaleString('ja-JP')} 円`;
export const man = (n: number) => `${n.toLocaleString('ja-JP')} 万円`;
