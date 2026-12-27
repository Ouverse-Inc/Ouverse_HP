/* 業種の中身: 業務 17 個（流れ 5・芯 1・会計・業種共通 10）と、画面の例。業種に入るときに読む */

import { BUILT, type BuiltId } from './built';
import type { CaseScreen, CommonCases, IndustryCases, JobText, Overview, Source } from './cases/types';
import { INDUSTRIES } from './data';
import { ANY, COMMON_KEYS } from './find/keys';
import { FORMAL } from './formal';
import type { Stock } from './paper/stock';
import type { Act, MockKind } from './result/types';
import type { ScreenPanel } from './ScreenPanel';

export interface ScreenInfo {
  id: string;
  /** 番地（find/keys.ts）。専用に作った画面の鍵は id なので、built.ts の物には無く、読むときに付く */
  address: string;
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
export interface IndustryContent { /** 業種の番号。業種を選ばずに見つけた、業種共通の画面だけのときは -1 */ index: number; /** 正式な業種名。業種の段の見出しと、ページの題に使う */ name: string; jobs: readonly Job[]; /** 業種の全体の話。業種共通だけのときは無い */ overview?: Overview; /** 画面の例の盤と、業種の段の部品。業種に入るまで読まない */ Panel: typeof ScreenPanel; stage: typeof import('./industry') }

const COMMON = ['請求・入金', '支払', '勤怠', '給与', '人事・労務', '総務', '経営管理', '情報共有', '文書管理', 'セキュリティ'] as const;
/** どの業種でも同じ並び。3D の球とボタンの数は、この数で決まる */
export const JOB_KINDS: readonly Job['kind'][] = ['step', 'step', 'step', 'step', 'step', 'cost', 'core', ...COMMON.map(() => 'common' as const)];

const files = import.meta.glob<IndustryCases | CommonCases>('./cases/*.json', { import: 'default' });
const read = async <T extends IndustryCases | CommonCases>(id: string) => (await files[`./cases/${id}.json`]?.()) as T | undefined;

const overviews = import.meta.glob<Overview>('./overview/*.json', { import: 'default' });

/** 正式な業種名 */
export const formalName = (index: number) => FORMAL[INDUSTRIES[index].id] ?? INDUSTRIES[index].name;
/** 番地の頭になる名前 */
export const idOf = (index: number) => INDUSTRIES[index]?.id ?? ANY;
/** 中身のある業種。無い業種は、相談の案内を出す */
export const hasContent = (id: string) => `./cases/${id}.json` in files;

/** 1 回だけ読む。読めなかったら、次に使うときにもう一度読む */
function once<K, V>(read: (key: K) => Promise<V>) {
  const made = new Map<K, Promise<V>>();
  return (key: K) => {
    let value = made.get(key);
    if (!value) {
      made.set(key, value = read(key));
      value.catch(() => made.delete(key));
    }
    return value;
  };
}

/** 業務と画面の例のデータ。盤の部品は読まない（A4 の 1 枚と、順番に見せるときに使う） */
const loadJobs = once(async (index: number): Promise<Omit<IndustryContent, 'Panel' | 'stage'>> => {
  const id = idOf(index), [own, common, overview] = await Promise.all([index < 0 ? undefined : read<IndustryCases>(id), read<CommonCases>(ANY), overviews[`./overview/${id}.json`]?.()]);
  if (!common || (!own && index >= 0)) throw new Error(`no content: ${id}`);
  const fromCase = (s: CaseScreen): ScreenInfo => ({ id: s.id, address: `${id}.${common.screens.includes(s) ? COMMON_KEYS[s.job] : s.kind}`, title: s.title, trouble: s.trouble, change: s.change, users: s.users, sources: s.sources, model: s.kind, body: { mock: s }, act: s, paper: s.paper, stock: s.stock });
  const built = BUILT.flatMap((s) => { const act = own?.crafted?.find((c) => c.id === s.id); return act ? [{ ...s, address: `${id}.${s.id}`, act, paper: act.paper, stock: act.stock }] : []; });
  /** 専用に作った画面があれば先に出す。業種共通の業務は、専用の画面があればそれだけにする */
  const job = (kind: Job['kind'], { name, sub, pain }: JobText): Job => {
    const mine = built.filter((s) => s.job === name), all = kind === 'core' || kind === 'common' ? common.screens : own!.screens;
    const cases = kind === 'common' && mine.length ? [] : all.filter((s) => s.job === name);
    return { name, sub, kind, pain: pain ?? all.find((s) => s.job === name)?.pain, screens: [...mine, ...cases.map(fromCase)] };
  };
  return {
    index,
    overview,
    name: own ? formalName(index) : 'どの業種でも',
    jobs: [...(own ? [...own.flow.map((f) => job('step', f)), job('cost', own.core)] : []), job('core', { name: '会計', sub: '' }), ...COMMON.map((name) => job('common', { name, sub: '' }))],
  };
});
export const loadContent = once(async (index: number): Promise<IndustryContent> => {
  const [jobs, { ScreenPanel: Panel }, stage] = await Promise.all([loadJobs(index), import('./ScreenPanel'), import('./industry')]);
  return { ...jobs, Panel, stage };
});

/** お金の流れの役の名前 */
export const ROLE = { in: '収入の根拠', bill: '請求', unit: '経営で見る単位', pay: '支払', cost: '費用の根拠' };
/** 業種の全体の話が指す業務の番号 */
export const jobAt = (jobs: readonly Job[], name: string) => jobs.findIndex((j) => j.name === name);
export type Style = Overview['styles'][number];
/** 選んだ業態での業務の見え方 */
export interface Look { style?: Style; /** 業務の、その会社での呼び方 */ names: readonly string[]; /** 関わる業務。光の通る順。null はすべて */ lit: readonly number[] | null }
export function lookOf({ jobs, overview }: IndustryContent, no: number): Look {
  const style = overview?.styles[no - 1];
  return { style, names: jobs.map((j) => style?.words[j.name] ?? j.name), lit: style ? style.jobs.map((n) => jobAt(jobs, n)) : null };
}

/** 番地の指す画面 */
export interface Spot { job: number; screen: number }
export function findScreen(jobs: readonly Job[], address: string): Spot | null {
  const job = jobs.findIndex((j) => j.screens.some((s) => s.address === address));
  return job < 0 ? null : { job, screen: jobs[job].screens.findIndex((s) => s.address === address) };
}
/** 番地の頭の業種の番号。業種共通は -1 */
export const industryOf = (address: string) => INDUSTRIES.findIndex((d) => d.id === address.split('.')[0]);
/** 番地から画面 1 枚。無い番地は null */
export async function loadScreen(address: string): Promise<{ index: number; job: Job; info: ScreenInfo; overview?: Overview } | null> {
  const index = industryOf(address), { jobs, overview } = await loadJobs(index), at = findScreen(jobs, address);
  return at && { index, overview, job: jobs[at.job], info: jobs[at.job].screens[at.screen] };
}
/** 画面の例の「この後」に届く業務の番号 */
export const nextJob = (jobs: readonly Job[], { act }: ScreenInfo) => jobs.findIndex((d) => d.name === act.next.job && d.screens.length > 0);
