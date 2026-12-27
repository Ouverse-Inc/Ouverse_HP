import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { findScreen, formalName, hasContent, idOf, industryOf, loadContent, nextJob, type Arrival, type IndustryContent, type Progress } from './content';
import { INDUSTRIES } from './data';
import { ANY } from './find/keys';
import type { List } from './find/Lists';
import { boundOf, type Bound } from './page';
import type { MockKind } from './result/types';

/** 開いている画面の例 */
export interface ScreenView {
  at: 'screen'; content: IndustryContent; job: number;
  /** 業務の中の何番目の画面か */
  screen: number;
  /** 開いた回。替わるたびに、画面の例を最初から始める */
  visit: number;
  /** 前の業務から届いたもの */
  from?: Arrival;
  /** 履歴から戻ってきたときの、前の続き */
  start?: Progress;
}
export type View = { at: 'sky' } | { at: 'industry'; content: IndustryContent } | ScreenView;

/** 画面の無い業務を押したときの案内。key が変わるたびに出し直す */
export interface Notice { key: number; what: 'industry' | 'job'; name: string }

/** 3D の台。job は、開いている画面の業務（-1 は業種の段）。null は入口。
    左に一覧（list）を出している間は、一覧から別の業種の画面を開いても、台は動かさない */
export type Scene = { content: IndustryContent; job: number } | null;
interface Place { view: View; /** 左の列に出している一覧。無ければ、入口の業種の一覧か、業務の並び */ list: List | null; scene: Scene }
/** 業種の段の見方 */
interface Look { /** 業種ごとの、最後に選んだ業態（1 から。0 はすべての業務）。画面を開いても、ほかの業種を見ても残る */ styles: Readonly<Record<number, number>>; /** お金の流れに並び替えている */ money: boolean; /** 「目的と測り方」を開いている */ about: boolean }
/** 今いる場所。Esc と「閉じる」「全業種に戻る」は 1 つずつ戻る */
export interface MapState extends Place, Look { /** 直に着く行き先。中身を読み終えて着くか、読めないと分かるまで、入口の代わりに見出しだけを出しておく */ bound: Bound | null; /** 「ほかの業種で見る」を開く前の場所 */ home: Place | null; /** 選んだ画面を順番に見せている */ showing: boolean; notice: Notice | null; visits: number }

/** 履歴の場所 1 つ分 */
type Spot = Place & Pick<MapState, 'home'>;
type Target = Pick<ScreenView, 'content' | 'job' | 'screen' | 'from' | 'start'>;
type Action =
  /** style: 住所から来たときの業態 */
  | { type: 'enter'; content: IndustryContent; style?: number }
  | { type: 'closed'; name: string }
  /** screen: 画面の id。無ければ 1 つ目 */
  | { type: 'job'; index: number; screen?: string }
  /** 同じ業態をもう一度選ぶと、すべての業務に戻る */
  | { type: 'style'; no: number }
  | { type: 'money' }
  | { type: 'about'; on: boolean }
  | { type: 'screen'; index: number }
  /** 画面を開く。list: 開いた後も出しておく一覧 */
  | { type: 'open'; to: Target; list: List['at'] | null }
  /** 履歴の「戻る」「進む」と読み直しで、前にいた所へ。style: 読み直したときの業態 */
  | { type: 'restore'; spot: Spot; style?: number }
  /** 順番に見せる */
  | { type: 'present' }
  /** covered: 画面が一覧を隠すので、並べて出さない。一覧を見るときは画面を閉じる */
  | { type: 'list'; list: List; covered: boolean }
  | { type: 'back'; covered: boolean }
  | { type: 'sky' }
  | { type: 'hush' };

const SKY: Place = { view: { at: 'sky' }, list: null, scene: null };
const sceneOf = (view: View): Scene => (view.at === 'sky' ? null : { content: view.content, job: view.at === 'screen' ? view.job : -1 });
const notify = (s: MapState, what: Notice['what'], name: string): MapState => ({ ...s, bound: null, notice: { key: (s.notice?.key ?? 0) + 1, what, name } });
const at = (s: MapState, place: Place): MapState => ({ ...s, ...place, bound: null, notice: null, about: false, money: s.money && s.scene?.content === place.scene?.content, showing: false });
function show(s: MapState, to: Target, list: List | null): MapState {
  const visits = s.visits + 1, view: ScreenView = { at: 'screen', ...to, visit: visits };
  return { ...at(s, { view, list, scene: list ? s.scene : sceneOf(view) }), home: list?.at === 'same' ? s.home : null, visits };
}

function reduce(s: MapState, a: Action): MapState {
  const { view, list, scene } = s;
  switch (a.type) {
    case 'enter': {
      const view: View = { at: 'industry', content: a.content };
      return { ...at(s, { view, list: null, scene: sceneOf(view) }), home: null, money: false, styles: a.style ? { ...s.styles, [a.content.index]: a.style } : s.styles };
    }
    case 'style':
      return scene ? { ...s, styles: { ...s.styles, [scene.content.index]: s.styles[scene.content.index] === a.no ? 0 : a.no } } : s;
    case 'money':
      return view.at === 'industry' ? { ...s, money: !s.money } : s;
    case 'about':
      return s.about === a.on || (a.on && view.at !== 'industry') ? s : { ...s, about: a.on };
    case 'closed':
      return notify(s, 'industry', a.name);
    case 'job': {
      if (view.at === 'sky') return s;
      const { content } = view, job = content.jobs[a.index];
      if (!job.screens.length) return notify(s, 'job', job.name);
      // 開いている業務の押し直しでは、始めに戻さない
      return view.at === 'screen' && view.job === a.index ? { ...s, notice: null } : show(s, { content, job: a.index, screen: Math.max(0, job.screens.findIndex((x) => x.id === a.screen)) }, null);
    }
    case 'screen':
      return view.at === 'screen' && view.screen !== a.index ? show(s, { content: view.content, job: view.job, screen: a.index }, list) : s;
    case 'open':
      // 業種共通だけの中身には台が無いので、一覧と一緒にしか開かない
      return show(s, a.to, list && a.list === list.at ? list : a.to.content.index < 0 ? { at: 'find', text: '' } : null);
    case 'restore': {
      const { view, list, scene, home } = a.spot, no = scene?.content.index ?? -1, back = view.at === 'screen' ? show(s, view, list) : at(s, a.spot);
      return { ...back, scene, home, styles: a.style && !(no in s.styles) ? { ...s.styles, [no]: a.style } : s.styles };
    }
    case 'present':
      return { ...s, showing: true };
    case 'list': {
      const next = a.list;
      if (next.at === 'same') return list?.at === 'same' ? s : { ...at(s, a.covered ? { ...SKY, list: next } : { view, list: next, scene }), home: { view, list, scene } };
      // 言葉を打ち替える間と、「うちもこれ」を見る間は、開いている画面を残す
      const keep = !a.covered && view.at === 'screen' && (next.at === 'mine' || list?.at === 'find');
      return { ...at(s, keep ? { view, list: next, scene } : { ...SKY, list: next }), home: null };
    }
    case 'back': {
      const { home } = s;
      if (s.showing) return { ...s, showing: false };
      if (s.about) return { ...s, about: false };
      if (view.at === 'industry' && !list && s.money) return { ...s, money: false };
      if (view.at !== 'screen' && !home) return list?.at === 'find' && list.text ? at(s, { ...SKY, list: { at: 'find', text: '' } }) : at(s, SKY);
      if (view.at === 'screen' && !list) return at(s, { view: { at: 'industry', content: view.content }, list, scene: { content: view.content, job: -1 } });
      if (view.at === 'screen' && a.covered) return { ...at(s, { ...SKY, list }), home };
      if (!home) return at(s, { ...SKY, list });
      return { ...at(s, home), home: null };
    }
    case 'sky':
      return { ...at(s, SKY), home: null };
    case 'hush':
      return { ...s, notice: null };
  }
}

/** 入口まで戻るのに、「戻る」を何回押すか。画面の上に重ねたもの（目的と測り方・お金の流れ・打った言葉）は数えない */
function depthOf(state: MapState, covered: boolean) {
  let s: MapState = { ...state, about: false, money: false, list: state.list?.at === 'find' ? { at: 'find', text: '' } : state.list }, n = 0;
  while ((s.view.at !== 'sky' || s.list) && n < 9) { s = reduce(s, { type: 'back', covered }); if (s.list?.at === 'find') s = { ...s, list: { at: 'find', text: '' } }; n++; }
  return n;
}

/** 履歴に書ける形の場所。業種の中身の代わりに、番号で持つ */
interface Point { at: View['at']; industry?: number; job: number; screen: number; list?: List['at'] }
const pointOf = ({ view, list }: Place): Point => ({ at: view.at, industry: view.at === 'sky' ? undefined : view.content.index, job: view.at === 'screen' ? view.job : -1, screen: view.at === 'screen' ? view.screen : 0, list: list?.at });
/** 番号から場所に戻す。content は p.industry の中身 */
function placeOf(p: Point & { kind?: MockKind; from?: Arrival }, content?: IndustryContent, start?: Progress): Place {
  const list: List | null = !p.list ? null : p.list === 'same' ? { at: 'same', kind: p.kind! } : p.list === 'find' ? { at: 'find', text: '' } : { at: 'mine' };
  const view: View = !content ? SKY.view : p.at === 'screen' ? { at: 'screen', content, job: p.job, screen: p.screen, from: p.from, start, visit: 0 } : { at: 'industry', content };
  return { view, list, scene: list ? null : sceneOf(view) };
}

/** ブラウザの履歴（history.state.dxm）に残す場所。1 段深く入ると 1 つ増え、同じ段の中で移っても増えない。「この後」で次の業務へ移ったときだけは、前の結果に戻れるように 1 つ増やす */
interface Saved extends Progress, Point {
  depth: number;
  /** この下に積まれている場所の段。画面の「閉じる」で、何回分戻ればよいかを決める */
  trail: readonly number[];
  /** その時の一覧と後ろの台の、控えの番号。打った言葉は履歴に書かず、このページの中にだけ控える */
  kept: number;
  /** 読み直した後は控えが無いので、番号だけから戻す。home: 「ほかの業種で見る」を開く前の場所 */
  from?: Arrival; kind?: MockKind; style?: number; home?: Point;
}
const saved = () => (history.state as { dxm?: Saved } | null)?.dxm;
const withPlace = (dxm: Saved) => ({ ...(history.state as object | null), dxm });
/** 履歴の場所ごとの控え。番号は、読み直した後の古い履歴と重ならないように、読み込んだ時刻から振る */
const keeps = new Map<number, Spot>();
let tick = Date.now() * 1000;
const START: Progress = { step: 'before', open: true };
/** 直に着く行き先。ビルドで HTML に書き込むときは、住所が無い */
export const arrival = () => (typeof location === 'undefined' ? null : boundOf(INDUSTRIES.map((d) => d.id), ANY));

/** covered: いま、画面の例が一覧を隠すか。いつも同じ関数を渡す */
export function useMapState(covered: () => boolean) {
  const [came] = useState(arrival), arriving = !!came;
  const [state, dispatch] = useReducer(reduce, { ...SKY, bound: came, home: null, showing: false, notice: null, visits: 0, styles: {}, money: false, about: false });
  /** いま読んでいるもの。読むたびに新しい物を置き、読んでいる間に同じ業種でも選び直したら、後の方だけを開く。back: 履歴の場所を読んでいる */
  const wanted = useRef<{ back: boolean } | null>(null);
  useEffect(() => () => { wanted.current = null; }, []);
  /** 業種を読んでから行う。読めなければ missed */
  const load = useCallback((index: number, then: (content: IndustryContent) => void, missed?: () => void, back = false) => {
    const mine = wanted.current = { back };
    loadContent(index).then((content) => { if (wanted.current === mine) then(content); }, () => { if (wanted.current === mine) missed?.(); });
  }, []);

  /* ---- ブラウザの履歴 ---- */
  const here = useRef(state), progress = useRef(START);
  /** 履歴の次の書き方。arrive: 住所から来た所なので、増やさずに置く / next: 「この後」で移ったので、必ず増やす / back: 履歴から戻った所 / going: 履歴を戻している間（着いてから書く） */
  const mode = useRef<'' | 'arrive' | 'next' | 'back' | 'going'>(arriving ? 'arrive' : '');
  const begun = useRef(false);
  /** 今いる所を、履歴に合わせる */
  const sync = useCallback(() => {
    if (mode.current === 'going') return;
    const s = here.current, { view, list, scene, home } = s, was = saved(), how = mode.current, depth = depthOf(s, covered());
    // 住所の業種や、履歴の場所を読んでいる間は、まだ書かない。途中で別の所を選んだら、そこから書く
    if (how === 'arrive' && (!depth || (was?.depth && (!begun.current || wanted.current?.back)))) return;
    mode.current = '';
    const trail = was?.trail ?? [], up = !!was && how !== 'back' && depth < was.depth;
    if (up) {
      const i = trail.findIndex((d) => d >= depth);
      if (i >= 0) { mode.current = 'going'; history.go(i - trail.length); return; }
    }
    const more = !!was && how !== 'arrive' && (how === 'next' || (how !== 'back' && depth > was.depth)), no = scene?.content.index ?? -1, same = !more && was && keeps.get(was.kept);
    const kept = same && was ? was.kept : ++tick, stay = view.at === 'screen' && was?.at === 'screen' && !more && was.industry === view.content.index && was.job === view.job && was.screen === view.screen;
    keeps.set(kept, { view, list, scene, home });
    const now: Saved = {
      depth, trail: more ? [...trail, was!.depth] : trail, kept, ...pointOf(s), home: home ? pointOf(home) : undefined,
      from: view.at === 'screen' ? view.from : undefined, kind: list?.at === 'same' ? list.kind : undefined, style: s.styles[no] || undefined, ...(stay && was ? { step: was.step, open: was.open } : view.at === 'screen' ? view.start ?? START : START),
    };
    const hash = no < 0 ? '' : `#${idOf(no)}${s.styles[no] ? `/${s.styles[no]}` : ''}`;
    // 言葉を打ち替えるたびには書かない（Safari は、短い間に何度も書くと止める）
    if (more || hash !== location.hash || JSON.stringify(now) !== JSON.stringify(was)) history[more ? 'pushState' : 'replaceState'](withPlace(now), '', location.pathname + location.search + hash);
  }, [covered]);
  // 画面の例が、開いた時の進み具合を知らせる（mark）より先に、履歴を書き終える
  useLayoutEffect(() => { here.current = state; sync(); }, [state, sync]);
  /** 履歴か住所の業種を読めなかった。今の所のまま知らせを出し、履歴と住所も今の所に合わせる（場所が替わらなくても、知らせで sync が走る） */
  const miss = useCallback((index: number) => { mode.current = ''; dispatch({ type: 'closed', name: INDUSTRIES[index]?.name ?? 'どの業種でも' }); }, []);
  /** 履歴の場所へ戻る */
  const restore = useCallback((p: Saved) => {
    const kept = keeps.get(p.kept), known = p.industry;
    const go = (content?: IndustryContent, home: Place | null = null) => {
      const place = placeOf(p, content, { step: p.step, open: p.open }), spot: Spot = kept ? { ...kept, view: place.view } : { ...place, home }, last = here.current.scene;
      const move = () => { mode.current = 'back'; dispatch({ type: 'restore', spot, style: p.style }); };
      // 別の業種の画面が開いているときは、いったん閉じてから移る
      if (last && last.job >= 0 && spot.scene && spot.scene.content !== last.content) { mode.current = 'going'; dispatch({ type: 'back', covered: covered() }); requestAnimationFrame(move); } else move();
    };
    /** 控えが無いときは、「ほかの業種で見る」を開く前の場所の業種も読む。読めなければ、そこを飛ばす */
    const near = (content?: IndustryContent) => {
      const home = kept ? undefined : p.home;
      if (home?.industry === undefined) go(content, home && placeOf(home)); else load(home.industry, (at) => go(content, placeOf(home, at)), () => go(content), true);
    };
    if (known === undefined) { wanted.current = null; near(); } else load(known, near, () => miss(known), true);
  }, [load, covered, miss]);
  useEffect(() => {
    const onPop = () => {
      if (mode.current === 'going') { mode.current = ''; sync(); return; }
      const p = saved();
      if (p) restore(p);
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [restore, sync]);
  // 読み直しと、ほかのページから戻ったときは、履歴の場所から。住所に業種があれば、その業種から始める
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    const p = saved();
    if (p?.depth) restore(p);
    // 住所の # の後ろは、業種と業態（#logistics/2）
    else if (came?.at === 'industry') { const no = Number(location.hash.split('/')[1] ?? 0); load(came.index, (content) => dispatch({ type: 'enter', content, style: content.overview?.styles[no - 1] && no }), () => miss(came.index)); }
  }, [came, load, restore, miss]);

  // 業種の中では、ページの題に業種の正式な名前を出す
  const name = state.view.at === 'sky' ? null : state.view.content.name;
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = `${name} | 中小企業DXマップ`;
    return () => { document.title = before; };
  }, [name]);

  const pickIndustry = useCallback((index: number) => {
    const { id, name } = INDUSTRIES[index], closed = () => dispatch({ type: 'closed', name });
    if (hasContent(id)) load(index, (content) => dispatch({ type: 'enter', content }), closed); else { wanted.current = null; closed(); }
  }, [load]);
  /** 着く前に戻る。住所の業種を消して入口へ。画面の例へ着くところなら、その業種へ */
  const turnBack = useCallback(() => {
    const { bound } = here.current;
    wanted.current = null;
    if (!bound) return false;
    mode.current = '';
    if (bound.key !== 'screen' || bound.index < 0) return false;
    pickIndustry(bound.index);
    return true;
  }, [pickIndustry]);

  return {
    ...state,
    /** 住所か履歴から、入口でない所へ直に来た。その行き先 */
    came,
    /** 住所から業種へ直に来た */
    linked: came?.at === 'industry' && !came.list,
    arriving,
    /** そのうち、業種か画面へ着くところ */
    inside: arriving && !came!.list,
    pickIndustry,
    pickJob: useCallback((index: number, screen?: string) => dispatch({ type: 'job', index, screen }), []),
    pickStyle: useCallback((no: number) => dispatch({ type: 'style', no }), []),
    turnMoney: useCallback(() => dispatch({ type: 'money' }), []),
    showAbout: useCallback((on: boolean) => dispatch({ type: 'about', on }), []),
    pickScreen: useCallback((index: number) => dispatch({ type: 'screen', index }), []),
    /** 番地の指す画面を、左の一覧を残したまま開く */
    openScreen: useCallback((address: string) => {
      load(industryOf(address), (content) => {
        const spot = findScreen(content.jobs, address), { view, list } = here.current;
        // 開いている画面の押し直しでは、始めに戻さない
        if (!spot || !list || (view.at === 'screen' && view.content === content && view.job === spot.job && view.screen === spot.screen)) return;
        dispatch({ type: 'open', to: { content, ...spot }, list: list.at });
      });
    }, [load]),
    showList: useCallback((list: List) => { wanted.current = null; dispatch({ type: 'list', list, covered: covered() }); }, [covered]),
    /** 画面の例の進み具合を覚える */
    mark: useCallback((now: Progress) => {
      progress.current = now;
      const p = saved(), { view } = here.current;
      if (p && mode.current !== 'going' && view.at === 'screen' && p.industry === view.content.index && p.job === view.job && p.screen === view.screen) history.replaceState(withPlace({ ...p, ...now }), '');
    }, []),
    /** 「この後」の業務へ移る */
    goNext: useCallback(() => {
      const { view, list } = here.current;
      if (view.at !== 'screen') return;
      const { content, screen } = view, { name, screens } = content.jobs[view.job], info = screens[screen], job = nextJob(content.jobs, info);
      if (job < 0) return;
      mode.current = 'next';
      dispatch({ type: 'open', to: { content, job, screen: 0, from: { job: name, what: info.act.next.what } }, list: list?.at ?? null });
    }, []),
    back: useCallback(() => { if (!turnBack()) dispatch({ type: 'back', covered: covered() }); }, [covered, turnBack]),
    /** 入口へまっすぐ戻る */
    toSky: useCallback(() => { wanted.current = null; if (here.current.bound) mode.current = ''; dispatch({ type: 'sky' }); }, []),
    /** 選んだ画面を順番に見せる。終わりは back */
    present: useCallback(() => dispatch({ type: 'present' }), []),
    hush: useCallback(() => dispatch({ type: 'hush' }), []),
  };
}
export type MapHandle = ReturnType<typeof useMapState>;
/** 触れたときに先に読んでおく。押してから待たせない */
export const prefetchIndustry = (index: number) => {
  // 開いてすぐ押す人は、shell.tsx が見出しの書体を読む前に来る。読めなければ、代わりの書体で出る
  document.fonts.load('600 16px "OV Sans JP"', formalName(index)).catch(() => {});
  return hasContent(INDUSTRIES[index].id) ? loadContent(index) : null;
};
