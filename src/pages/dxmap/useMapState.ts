import { useCallback, useReducer } from 'react';
import { INDUSTRIES, JOBS, canEnter, type ScreenId } from './data';

/** 今いる場所。Esc と「閉じる」「← 全業種」は 1 つずつ戻る */
export type View =
  | { at: 'sky' }
  | { at: 'industry' }
  | { at: 'screen'; job: number; screen: ScreenId };

/** 中身の無い業種・業務を押したときの案内。key が変わるたびに出し直す */
export interface Notice { key: number; what: 'industry' | 'job'; name: string }

export interface MapState { view: View; notice: Notice | null }

type Action =
  | { type: 'industry'; index: number }
  | { type: 'job'; index: number }
  | { type: 'screen'; screen: ScreenId }
  | { type: 'back' }
  | { type: 'hush' };

const notify = (s: MapState, what: Notice['what'], name: string): MapState => ({ ...s, notice: { key: (s.notice?.key ?? 0) + 1, what, name } });

function reduce(s: MapState, a: Action): MapState {
  switch (a.type) {
    case 'industry': {
      const industry = INDUSTRIES[a.index];
      return canEnter(industry) ? { view: { at: 'industry' }, notice: null } : notify(s, 'industry', industry.name);
    }
    case 'job': {
      if (s.view.at === 'sky') return s;
      const [screen] = JOBS[a.index].screens;
      return screen ? { view: { at: 'screen', job: a.index, screen }, notice: null } : notify(s, 'job', JOBS[a.index].name);
    }
    case 'screen':
      return s.view.at === 'screen' ? { ...s, view: { ...s.view, screen: a.screen } } : s;
    case 'back':
      return { view: s.view.at === 'screen' ? { at: 'industry' } : { at: 'sky' }, notice: null };
    case 'hush':
      return { ...s, notice: null };
  }
}

export function useMapState() {
  const [state, dispatch] = useReducer(reduce, { view: { at: 'sky' }, notice: null });
  return {
    ...state,
    pickIndustry: useCallback((index: number) => dispatch({ type: 'industry', index }), []),
    pickJob: useCallback((index: number) => dispatch({ type: 'job', index }), []),
    pickScreen: useCallback((screen: ScreenId) => dispatch({ type: 'screen', screen }), []),
    back: useCallback(() => dispatch({ type: 'back' }), []),
    hush: useCallback(() => dispatch({ type: 'hush' }), []),
  };
}
