import type { ReactNode } from 'react';

/** 作り込みの画面が受け取るもの */
export interface BuiltProps {
  /** ボタンを押した後か */
  d: boolean;
  /** 狭い画面（縦に積む形）か */
  m: boolean;
  /** 右にスマホが並んで、中身の幅が狭いか */
  tel: boolean;
  /** 中のつまみを動かして、上の帯の文が替わっているか（入札の分析だけ） */
  moved: boolean;
  /** 上の帯の文を替える */
  onSay(text: string): void;
}

/** 中身の一番上の 1 行。名前と、添える文 */
export const Cap = ({ title, children }: { title: string; children: ReactNode }) => <div className="ccap"><h3>{title}</h3><p className="m">{children}</p></div>;
export const pct = (n: number) => `${n.toFixed(1).replace('-', '–')}%`;

const WEEKDAYS = '日月火水木金土';
const date = (month: number, d: number) => new Date(2027, month - 1, d);
/** 3/24（水）。画面の例は、どれも 2027 年 3 月。31 を超えた日は 4 月になる */
export const day = (month: number, d: number) => { const t = date(month, d); return `${t.getMonth() + 1}/${t.getDate()}（${WEEKDAYS[t.getDay()]}）`; };
export const weekday = (month: number, d: number) => WEEKDAYS[date(month, d).getDay()];
