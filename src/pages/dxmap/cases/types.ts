/* 業種ごとの中身（./<業種 id>.json）の型。design-proposals/_tools/dxmap-cases.mjs が、調べた事例のデータから作る。
   取り組んだ会社の名前と効果の数字は、この段で落とす（公開のリポジトリにも画面にも出さない） */

import type { BuiltId } from '../built';
import type { Stock } from '../paper/stock';
import type { Act, Mock } from '../result/types';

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
  /** 業種共通の画面だけが持つ。業種の画面は、業務の pain を使う */
  pain?: string;
  /** 困りごとの札。8 種類から 1〜3 枚 */
  pains?: string[];
  /** いま何に書いているか。「今 ◯◯」のボタンの字 */
  paper: string;
  /** その紙の見た目 */
  stock: Stock;
  /** 守る決まりと、その出典 */
  rule?: { text: string; source: string; url: string };
  sources: Source[];
};

export interface JobText { name: string; sub: string; /** いま一番多い困りごと。14 字まで */ pain?: string }

export interface IndustryCases {
  id: string;
  /** 正式な業種名。無ければ data.ts の短い名前を使う */
  name?: string;
  flow: JobText[]; core: JobText; screens: CaseScreen[];
  /** 専用に作った画面（built.ts）の、押す前と後の文と結果 */
  crafted?: (Act & { id: BuiltId; job: string; title: string; paper: string; stock: Stock })[];
}
/** 業種の全体の話（../overview/<業種 id>.json）。job は業務の名前、screen と first は画面の id */
export interface Overview {
  id: string;
  purpose: string;
  /** 業態。path は流れの言葉。jobs は関わる業務（光の通る順）。words は、その業態での業務の言い方。first は最初に見せる画面 */
  styles: { name: string; path: string[]; jobs: string[]; words: Record<string, string>; first: string }[];
  /** 打合せの問い（折り返してよい所で分けてある。つなげると 1 文）と、答えになる画面。go は入口の文。無ければ「{画面の題}を見る」 */
  ask: { text: string[]; job: string; screen: string; go?: string };
  /** 効いたかを何で見るか */
  measure: { name: string; how: string; job: string }[];
  /** お金の流れ。収入（in → bill）と費用（cost → pay）が、経営で見る単位（unit）に集まる */
  money: Record<'in' | 'bill' | 'unit' | 'pay' | 'cost', { text: string; job: string }>;
  links: string[];
  ai: { text: string; job: string; screen?: string };
  also?: { when: string; to: string };
  terms?: { label: string; url: string };
}
export interface CommonCases { id: 'common'; screens: CaseScreen[] }
