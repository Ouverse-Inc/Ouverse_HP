/* 業種の中身: 業務 17 個（流れ 5・芯 1・会計・業種共通 10）と、画面の例。業種に入るときに読む */

import { BUILT, type BuiltId } from './built';
import type { CaseScreen, CommonCases, IndustryCases, JobText, Overview, Source } from './cases/types';
import { INDUSTRIES } from './data';
import type { Stock } from './paper/stock';
import type { Act, MockKind } from './result/types';
import type { ScreenPanel } from './ScreenPanel';

export interface ScreenInfo {
  id: string;
  title: string;
  /** 折り返してよい所で分けた文（つなげると 1 文） */
  trouble: readonly string[];
  change: readonly string[];
  users: string;
  /** 専用に作った画面（建設の 6 つ）だけが持つ */
  offer?: { /** 開発実績あり */ built: boolean; /** 初期の費用。monthly が無いときは、これだけを出す */ price: string; /** 月額（税別） */ monthly?: string; period?: string; /** 先方の名前が出ないことを確かめた、実際のデモ */ demo?: string };
  sources?: readonly Source[];
  /** 業務の球に入れる模型 */
  model: MockKind | 'site' | 'sales' | 'cost' | 'billing';
  body: { built: BuiltId } | { mock: CaseScreen };
  /** 押す前と後の文・ボタン・結果 */
  act: Act;
  /** いま使っている紙の名前と、その見た目（paper/stock.ts） */
  paper: string;
  stock: Stock;
}
/** 画面の例の進み具合。step: 押す前 / 押した後 / 相手の返事が来た後。open: できた書類を開いているか */
export interface Progress { step: 'before' | 'done' | 'reply'; open: boolean }
/** 前の業務から届いたもの */
export interface Arrival { job: string; what: string }

export interface Job extends JobText {
  /** step: 流れ / cost: 芯の業務 / core: 会計 / common: 業種共通 */
  kind: 'step' | 'cost' | 'core' | 'common';
  /** 開く画面。2 つ以上あるときは切り替えられる。空なら相談の案内を出す */
  screens: readonly ScreenInfo[];
}
/** 業種 1 つ分。jobs の順に、画面を開いたときの左の並びになる */
export interface IndustryContent { index: number; /** 正式な業種名。業種の段の見出しと、ページの題に使う */ name: string; jobs: readonly Job[]; /** 業種の全体の話。まだ無い業種もある */ overview?: Overview; /** 画面の例の盤。業種に入るまで読まない */ Panel: typeof ScreenPanel }

const COMMON = ['請求・入金', '支払', '勤怠', '給与', '人事・労務', '総務', '経営管理', '情報共有', '文書管理', 'セキュリティ'] as const;
/** どの業種でも同じ並び。3D の球とボタンの数は、この数で決まる */
export const JOB_KINDS: readonly Job['kind'][] = ['step', 'step', 'step', 'step', 'step', 'cost', 'core', ...COMMON.map(() => 'common' as const)];

const files = import.meta.glob<IndustryCases | CommonCases>('./cases/*.json', { import: 'default' });
const read = async <T extends IndustryCases | CommonCases>(id: string) => (await files[`./cases/${id}.json`]?.()) as T | undefined;

const overviews = import.meta.glob<Overview>('./overview/*.json', { import: 'default' });

const fromCase = (s: CaseScreen): ScreenInfo => ({ id: s.id, title: s.title, trouble: s.trouble, change: s.change, users: s.users, sources: s.sources, model: s.kind, body: { mock: s }, act: s, paper: s.paper, stock: s.stock });

/** 中身のある業種。無い業種は、相談の案内を出す */
export const hasContent = (id: string) => `./cases/${id}.json` in files;

const made = new Map<string, Promise<IndustryContent>>();
export function loadContent(id: string, index: number): Promise<IndustryContent> {
  let content = made.get(id);
  if (!content) {
    content = compose(id, index);
    made.set(id, content);
    content.catch(() => made.delete(id));
  }
  return content;
}

async function compose(id: string, index: number): Promise<IndustryContent> {
  const [own, common, overview, { ScreenPanel: Panel }] = await Promise.all([read<IndustryCases>(id), read<CommonCases>('common'), overviews[`./overview/${id}.json`]?.(), import('./ScreenPanel')]);
  if (!own) throw new Error(`no content: ${id}`);
  const built = BUILT.flatMap((s) => { const act = own.crafted?.find((c) => c.id === s.id); return act ? [{ ...s, act, paper: act.paper, stock: act.stock }] : []; });
  /** 専用に作った画面があれば先に出す。業種共通の業務は、専用の画面があればそれだけにする */
  const job = (kind: Job['kind'], { name, sub }: JobText): Job => {
    const mine = built.filter((s) => s.job === name), shared = kind === 'core' || kind === 'common' ? common : own;
    const cases = kind === 'common' && mine.length ? [] : (shared?.screens ?? []).filter((s) => s.job === name).map(fromCase);
    return { name, sub, kind, screens: [...mine, ...cases] };
  };
  return {
    index,
    overview,
    Panel,
    name: own.name ?? INDUSTRIES[index].name,
    jobs: [...own.flow.map((f) => job('step', f)), job('cost', own.core), job('core', { name: '会計', sub: '' }), ...COMMON.map((name) => job('common', { name, sub: '' }))],
  };
}
/** 画面の例の「この後」に届く業務の番号 */
export const nextJob = (jobs: readonly Job[], { act }: ScreenInfo) => jobs.findIndex((d) => d.name === act.next.job && d.screens.length > 0);
