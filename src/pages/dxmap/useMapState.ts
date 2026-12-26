import { useCallback, useEffect, useReducer, useRef } from 'react';
import { hasContent, loadContent, type IndustryContent } from './content';
import { INDUSTRIES } from './data';

/** 今いる場所。Esc と「閉じる」「← 全業種」は 1 つずつ戻る */
export type View =
  | { at: 'sky' }
  | { at: 'industry'; content: IndustryContent }
  | { at: 'screen'; content: IndustryContent; job: number; /** 業務の中の何番目の画面か */ screen: number };

/** 画面の無い業務を押したときの案内。key が変わるたびに出し直す */
export interface Notice { key: number; what: 'industry' | 'job'; name: string }

export interface MapState { view: View; notice: Notice | null }

type Action =
  | { type: 'enter'; content: IndustryContent }
  | { type: 'closed'; name: string }
  | { type: 'job'; index: number }
  | { type: 'screen'; index: number }
  | { type: 'back' }
  | { type: 'hush' };

const notify = (s: MapState, what: Notice['what'], name: string): MapState => ({ ...s, notice: { key: (s.notice?.key ?? 0) + 1, what, name } });

function reduce(s: MapState, a: Action): MapState {
  switch (a.type) {
    case 'enter':
      return { view: { at: 'industry', content: a.content }, notice: null };
    case 'closed':
      return notify(s, 'industry', a.name);
    case 'job': {
      if (s.view.at === 'sky') return s;
      const { content } = s.view, job = content.jobs[a.index];
      return job.screens.length ? { view: { at: 'screen', content, job: a.index, screen: 0 }, notice: null } : notify(s, 'job', job.name);
    }
    case 'screen':
      return s.view.at === 'screen' ? { ...s, view: { ...s.view, screen: a.index } } : s;
    case 'back':
      return { view: s.view.at === 'screen' ? { at: 'industry', content: s.view.content } : { at: 'sky' }, notice: null };
    case 'hush':
      return { ...s, notice: null };
  }
}

export function useMapState() {
  const [state, dispatch] = useReducer(reduce, { view: { at: 'sky' }, notice: null });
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
    back: useCallback(() => { wanted.current = -1; dispatch({ type: 'back' }); }, []),
    hush: useCallback(() => dispatch({ type: 'hush' }), []),
  };
}
/** 触れたときに先に読んでおく。押してから待たせない */
export const prefetchIndustry = (index: number) => { const { id } = INDUSTRIES[index]; if (hasContent(id)) loadContent(id, index).catch(() => { /* 押したときにもう一度読む */ }); };
