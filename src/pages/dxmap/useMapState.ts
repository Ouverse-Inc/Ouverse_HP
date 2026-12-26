import { useCallback, useEffect, useReducer, useRef } from 'react';
import { hasContent, loadContent, nextJob, type Arrival, type IndustryContent, type Progress } from './content';
import { INDUSTRIES } from './data';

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
/** 今いる場所。Esc と「閉じる」「← 全業種」は 1 つずつ戻る */
export type View = { at: 'sky' } | { at: 'industry'; content: IndustryContent } | ScreenView;

/** 画面の無い業務を押したときの案内。key が変わるたびに出し直す */
export interface Notice { key: number; what: 'industry' | 'job'; name: string }

export interface MapState { view: View; notice: Notice | null; visits: number }

type Action =
  | { type: 'enter'; content: IndustryContent }
  | { type: 'closed'; name: string }
  | { type: 'job'; index: number }
  | { type: 'screen'; index: number }
  | ({ type: 'go' } & Pick<ScreenView, 'content' | 'job' | 'screen' | 'from' | 'start'>)
  | { type: 'back' }
  | { type: 'hush' };

const notify = (s: MapState, what: Notice['what'], name: string): MapState => ({ ...s, notice: { key: (s.notice?.key ?? 0) + 1, what, name } });
const show = ({ visits }: MapState, to: Omit<ScreenView, 'at' | 'visit'>): MapState => ({ view: { at: 'screen', ...to, visit: visits + 1 }, notice: null, visits: visits + 1 });

function reduce(s: MapState, a: Action): MapState {
  switch (a.type) {
    case 'enter':
      return { ...s, view: { at: 'industry', content: a.content }, notice: null };
    case 'closed':
      return notify(s, 'industry', a.name);
    case 'job': {
      if (s.view.at === 'sky') return s;
      const { content } = s.view, job = content.jobs[a.index];
      if (!job.screens.length) return notify(s, 'job', job.name);
      // 開いている業務の押し直しでは、始めに戻さない
      return s.view.at === 'screen' && s.view.job === a.index ? { ...s, notice: null } : show(s, { content, job: a.index, screen: 0 });
    }
    case 'screen':
      return s.view.at === 'screen' && s.view.screen !== a.index ? show(s, { content: s.view.content, job: s.view.job, screen: a.index }) : s;
    case 'go': {
      const { content, job, screen, from, start } = a;
      return show(s, { content, job, screen, from, start });
    }
    case 'back':
      return { ...s, view: s.view.at === 'screen' ? { at: 'industry', content: s.view.content } : { at: 'sky' }, notice: null };
    case 'hush':
      return { ...s, notice: null };
  }
}

/** ブラウザの履歴（history.state.dxm）に残す場所。「この後」で次の業務へ移ると 1 つ増え、ブラウザの「戻る」で前の結果に戻れる */
interface Place extends Progress { industry: number; job: number; screen: number; from?: Arrival }
const saved = () => (history.state as { dxm?: Place } | null)?.dxm;
const withPlace = (dxm: Place) => ({ ...(history.state as object | null), dxm });
const START: Progress = { step: 'before', open: true };

export function useMapState() {
  const [state, dispatch] = useReducer(reduce, { view: { at: 'sky' }, notice: null, visits: 0 });
  /** 最後に選んだ業種。読んでいる間に別の業種を選んだら、後の方だけに入る */
  const wanted = useRef(-1);
  useEffect(() => () => { wanted.current = -1; }, []);
  // 業種の中では、ページの題に業種の正式な名前を出す
  const name = state.view.at === 'sky' ? null : state.view.content.name;
  useEffect(() => {
    if (!name) return;
    const before = document.title;
    document.title = `${name} | 中小企業DXマップ`;
    return () => { document.title = before; };
  }, [name]);

  const here = useRef(state.view), progress = useRef(START);
  useEffect(() => { here.current = state.view; }, [state.view]);
  useEffect(() => {
    const onPop = () => {
      const p = saved();
      if (!p) return;
      wanted.current = p.industry;
      loadContent(INDUSTRIES[p.industry].id, p.industry).then((content) => {
        if (wanted.current !== p.industry) return;
        const { job, screen, from, step, open } = p, go = () => dispatch({ type: 'go', content, job, screen, from, start: { step, open } });
        const view = here.current;
        // 別の業種の画面を開いているときは、いったん閉じてから移る
        if (view.at === 'screen' && view.content !== content) { dispatch({ type: 'back' }); requestAnimationFrame(go); } else go();
      }, () => { /* 読めなければ、いまの場所のまま */ });
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  return {
    ...state,
    pickIndustry: useCallback((index: number) => {
      const { id, name } = INDUSTRIES[index];
      wanted.current = index;
      if (!hasContent(id)) { dispatch({ type: 'closed', name }); return; }
      loadContent(id, index)
        .then((content) => { if (wanted.current === index) dispatch({ type: 'enter', content }); })
        .catch(() => { if (wanted.current === index) dispatch({ type: 'closed', name }); });
    }, []),
    pickJob: useCallback((index: number) => dispatch({ type: 'job', index }), []),
    pickScreen: useCallback((index: number) => dispatch({ type: 'screen', index }), []),
    /** 画面の例の進み具合を覚える */
    mark: useCallback((now: Progress) => {
      progress.current = now;
      const p = saved(), view = here.current;
      if (p && view.at === 'screen' && p.industry === view.content.index && p.job === view.job && p.screen === view.screen) history.replaceState(withPlace({ ...p, ...now }), '');
    }, []),
    /** 「この後」の業務へ移る */
    goNext: useCallback(() => {
      const view = here.current;
      if (view.at !== 'screen') return;
      const { content, screen, from } = view, { index: industry, jobs } = content, { name, screens } = jobs[view.job], info = screens[screen], job = nextJob(jobs, info);
      if (job < 0) return;
      const arrival: Arrival = { job: name, what: info.act.next.what };
      history.replaceState(withPlace({ industry, job: view.job, screen, from, ...progress.current }), '');
      history.pushState(withPlace({ industry, job, screen: 0, from: arrival, ...START }), '');
      dispatch({ type: 'go', content, job, screen: 0, from: arrival });
    }, []),
    back: useCallback(() => { wanted.current = -1; dispatch({ type: 'back' }); }, []),
    hush: useCallback(() => dispatch({ type: 'hush' }), []),
  };
}
/** 触れたときに先に読んでおく。押してから待たせない */
export const prefetchIndustry = (index: number) => { const { id } = INDUSTRIES[index]; return hasContent(id) ? loadContent(id, index) : null; };
