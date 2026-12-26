/* 索引を読んで、引ける形にしたもの。索引と一緒に、後から読む塊に入る */
import index from 'virtual:dxmap-index';
import { makeFinder } from './finder';

export const finder = makeFinder(index);

/** 同じ仕組みの画面が、ほかに何業種あるか。業種共通の業務の画面では 0 */
export function kinOf(address: string) {
  const it = finder.screens.find((s) => s.id === address && s.industry >= 0);
  return it ? { kind: it.kind, count: new Set(finder.sameKind(it.kind).map((s) => s.industry)).size - 1 } : null;
}
