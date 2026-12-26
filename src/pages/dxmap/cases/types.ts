/* 業種ごとの中身（./<業種 id>.json）の型。design-proposals/_tools/dxmap-cases.mjs が、調べた事例のデータから作る。
   取り組んだ会社の名前と効果の数字は、この段で落とす（公開のリポジトリにも画面にも出さない） */

import type { Mock } from '../mocks/types';

/** 参考にした公開事例。title は、取り組んだ会社の名前と効果の数字を除いた資料の名前 */
export interface Source { title: string; publisher: string; url: string }

export type CaseScreen = Mock & {
  id: string;
  /** flow か core の name と同じ文字 */
  job: string;
  title: string;
  /** 折り返してよい所で分けた文（つなげると 1 文） */
  trouble: string[];
  change: string[];
  users: string;
  /** 押すボタンの文字 */
  touch: string;
  sources: Source[];
};

export interface JobText { name: string; sub: string }

export interface IndustryCases { id: string; /** 正式な業種名。無ければ data.ts の短い名前を使う */ name?: string; flow: JobText[]; core: JobText; screens: CaseScreen[] }
export interface CommonCases { id: 'common'; screens: CaseScreen[] }
