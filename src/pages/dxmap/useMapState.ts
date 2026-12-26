import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { findScreen, hasContent, idOf, industryOf, loadContent, nextJob, type Arrival, type IndustryContent, type Progress } from './content';
import { INDUSTRIES } from './data';
import type { List } from './find/Lists';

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
export interface MapState extends Place, Look { /** 「ほかの業種で見る」を開く前の場所 */ home: Place | null; notice: Notice | null; visits: number }

type Kept = Pick<MapState, 'list' | 'scene' | 'home'>;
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
  | { type: 'open'; to: Target; list: List['at'] | null; /** 履歴から戻るとき: そのとき出していた一覧と、後ろの台 */ kept?: Kept }
  /** covered: 画面が一覧を隠すので、並べて出さない。一覧を見るときは画面を閉じる */
  | { type: 'list'; list: List; covered: boolean }
  | { type: 'back'; covered: boolean }
  | { type: 'sky' }
  | { type: 'hush' };

const SKY: Place = { view: { at: 'sky' }, list: null, scene: null };
const sceneOf = (view: View): Scene => (view.at === 'sky' ? null : { content: view.content, job: view.at === 'screen' ? view.job : -1 });
const notify = (s: MapState, what: Notice['what'], name: string): MapState => ({ ...s, notice: { key: (s.notice?.key ?? 0) + 1, what, name } });
const at = (s: MapState, place: Place): MapState => ({ ...s, ...place, notice: null, about: false, money: s.money && s.scene?.content === place.scene?.content });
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
      if (a.kept) { const { list, scene, home } = a.kept; return { ...show(s, a.to, list), scene, home }; }
      // 業種共通だけの中身には台が無いので、一覧と一緒にしか開かない
      return show(s, a.to, list && a.list === list.at ? list : a.to.content.index < 0 ? { at: 'find', text: '' } : null);
    case 'list': {
      const next = a.list;
      if (next.at === 'same') return list?.at === 'same' ? s : { ...at(s, a.covered ? { ...SKY, list: next } : { view, list: next, scene }), home: { view, list, scene } };
      // 言葉を打ち替える間と、「うちもこれ」を見る間は、開いている画面を残す
      const keep = !a.covered && view.at === 'screen' && (next.at === 'mine' || list?.at === 'find');
      return { ...at(s, keep ? { view, list: next, scene } : { ...SKY, list: next }), home: null };
    }
    case 'back': {
      const { home } = s;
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

/** ブラウザの履歴（history.state.dxm）に残す場所。「この後」で次の業務へ移ると 1 つ増え、ブラウザの「戻る」で前の結果に戻れる */
interface Saved extends Progress { industry: number; job: number; screen: number; from?: Arrival; /** そのとき左に出していた一覧の、控えの番号。打った言葉は履歴に書かず、このページの中にだけ控える */ kept?: number }
const saved = () => (history.state as { dxm?: Saved } | null)?.dxm;
const withPlace = (dxm: Saved) => ({ ...(history.state as object | null), dxm });
/** 履歴の場所ごとの、一覧の控え。番号は、読み直した後の古い履歴と重ならないように、読み込んだ時刻から振る */
const keeps = new Map<number, Kept>(), BORN = Date.now() * 1000;
const START: Progress = { step: 'before', open: true };
/** 住所の # の後ろの業種と業態（#logistics/2）。ビルドで HTML に書き込むときは、住所が無い */
const linked = () => { if (typeof location === 'undefined') return null; const [, id, no] = location.hash.match(/^#([a-z]+)(?:\/(\d))?$/) ?? [], index = INDUSTRIES.findIndex((d) => d.id === id); return index < 0 ? null : { index, style: Number(no ?? 0) }; };

/** covered: いま、画面の例が一覧を隠すか。いつも同じ関数を渡す */
export function useMapState(covered: () => boolean) {
  const [state, dispatch] = useReducer(reduce, { ...SKY, home: null, notice: null, visits: 0, styles: {}, money: false, about: false });
  const [link] = useState(linked);
  /** 最後に選んだ業種か画面。読んでいる間に別のものを選んだら、後の方だけを開く */
  const wanted = useRef<number | string>('');
  useEffect(() => () => { wanted.current = ''; }, []);
  /** 業種を読んでから行う。読めなければ missed */
  const load = useCallback((what: number | string, index: number, then: (content: IndustryContent) => void, missed?: () => void) => {
    wanted.current = what;
    loadContent(index).then((content) => { if (wanted.current === what) then(content); }, () => { if (wanted.current === what) missed?.(); });
  }, []);
  // 住所に業種があれば、そこから始める。業種の段にいる間は、業種と業態を住所に残す
  useEffect(() => { if (link) load(link.index, link.index, (content) => dispatch({ type: 'enter', content, style: content.overview?.styles[link.style - 1] && link.style })); }, [link, load]);
  const { scene } = state, no = scene?.content.index ?? -1, hash = no < 0 ? '' : `#${idOf(no)}${state.styles[no] ? `/${state.styles[no]}` : ''}`;
  /** 「戻る」「進む」で移った回数。履歴の住所は移る前の業態のままなので、業種と業態が同じでも書き直す */
  const [moves, setMoves] = useState(0);
  useEffect(() => { if (hash !== location.hash) history.replaceState(history.state, '', location.pathname + location.search + hash); }, [hash, moves]);
  // 業種の中では、ページの題に業種の正式な名前を出す
  const name = state.view.at === 'sky' ? null : state.view.content.name;
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = `${name} | 中小企業DXマップ`;
    return () => { document.title = before; };
  }, [name]);

  const here = useRef(state), progress = useRef(START);
  useEffect(() => { here.current = state; }, [state]);
  useEffect(() => {
    const onPop = () => {
      const p = saved();
      if (!p) return;
      load(p.industry, p.industry, (content) => {
        // 読み直した後は控えが無い。いま出ている一覧は別の言葉で探したものなので使わず、画面だけに戻す
        const { job, screen, from, step, open } = p, kept = p.kept ? keeps.get(p.kept) : undefined, go = () => { setMoves((n) => n + 1); dispatch({ type: 'open', to: { content, job, screen, from, start: { step, open } }, list: null, kept }); };
        const { view, list: now } = here.current;
        // 別の業種の画面を開いているときは、いったん閉じてから移る
        if (view.at === 'screen' && view.content !== content && !now) { dispatch({ type: 'back', covered: covered() }); requestAnimationFrame(go); } else go();
      });
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, [load, covered]);

  return {
    ...state,
    /** 住所から業種へ直に来た */
    linked: !!link,
    pickIndustry: useCallback((index: number) => {
      const { id, name } = INDUSTRIES[index], closed = () => dispatch({ type: 'closed', name });
      if (hasContent(id)) load(index, index, (content) => dispatch({ type: 'enter', content }), closed); else { wanted.current = ''; closed(); }
    }, [load]),
    pickJob: useCallback((index: number, screen?: string) => dispatch({ type: 'job', index, screen }), []),
    pickStyle: useCallback((no: number) => dispatch({ type: 'style', no }), []),
    turnMoney: useCallback(() => dispatch({ type: 'money' }), []),
    showAbout: useCallback((on: boolean) => dispatch({ type: 'about', on }), []),
    pickScreen: useCallback((index: number) => dispatch({ type: 'screen', index }), []),
    /** 番地の指す画面を、左の一覧を残したまま開く */
    openScreen: useCallback((address: string) => {
      load(address, industryOf(address), (content) => {
        const spot = findScreen(content.jobs, address), { view, list } = here.current;
        // 開いている画面の押し直しでは、始めに戻さない
        if (!spot || !list || (view.at === 'screen' && view.content === content && view.job === spot.job && view.screen === spot.screen)) return;
        dispatch({ type: 'open', to: { content, ...spot }, list: list.at });
      });
    }, [load]),
    showList: useCallback((list: List) => { wanted.current = ''; dispatch({ type: 'list', list, covered: covered() }); }, [covered]),
    /** 画面の例の進み具合を覚える */
    mark: useCallback((now: Progress) => {
      progress.current = now;
      const p = saved(), { view } = here.current;
      if (p && view.at === 'screen' && p.industry === view.content.index && p.job === view.job && p.screen === view.screen) history.replaceState(withPlace({ ...p, ...now }), '');
    }, []),
    /** 「この後」の業務へ移る */
    goNext: useCallback(() => {
      const { view, list, scene, home } = here.current;
      if (view.at !== 'screen') return;
      const { content, screen, from } = view, { index: industry, jobs } = content, { name, screens } = jobs[view.job], info = screens[screen], job = nextJob(jobs, info), where = list?.at ?? null, kept = list ? BORN + keeps.size : undefined;
      if (job < 0) return;
      if (kept) keeps.set(kept, { list, scene, home });
      const arrival: Arrival = { job: name, what: info.act.next.what };
      history.replaceState(withPlace({ industry, job: view.job, screen, from, kept, ...progress.current }), '');
      history.pushState(withPlace({ industry, job, screen: 0, from: arrival, kept, ...START }), '');
      dispatch({ type: 'open', to: { content, job, screen: 0, from: arrival }, list: where });
    }, []),
    back: useCallback(() => { wanted.current = ''; dispatch({ type: 'back', covered: covered() }); }, [covered]),
    /** 入口へまっすぐ戻る */
    toSky: useCallback(() => { wanted.current = ''; dispatch({ type: 'sky' }); }, []),
    hush: useCallback(() => dispatch({ type: 'hush' }), []),
  };
}
/** 触れたときに先に読んでおく。押してから待たせない */
export const prefetchIndustry = (index: number) => (hasContent(INDUSTRIES[index].id) ? loadContent(index) : null);
