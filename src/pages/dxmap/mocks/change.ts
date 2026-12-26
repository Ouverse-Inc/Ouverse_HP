/* 押す前と後の中身を、名前で突き合わせる。出し方は知らない、計算だけの部品 */

export interface Pair<T> {
  key: string;
  was?: T;
  now?: T;
  /** 並びが替わったとき、ほかを追い越して動いたもの */
  moved: boolean;
}
/** 画面に今出すもの */
export interface Shown<T> extends Pair<T> {
  it: T;
  /** 変わった後の姿になっている */
  hit: boolean;
  /** この行の上（下）にあった行が、押した後に無くなった */
  cut?: 'top' | 'bottom';
}
/** 変わる所が、どこまで順に変わり終えたか */
export interface Progress { changed: number; hit(key: string): boolean }

export const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** 突き合わせに使う名前。同じ名前が 2 つ以上あるときは、出てくる順に番号を付ける */
export function names(list: string[]) {
  const seen = new Map<string, number>();
  return list.map((s) => { const n = (seen.get(s) ?? 0) + 1; seen.set(s, n); return n > 1 ? `${s} #${n}` : s; });
}
/** main の並びに、other にだけある名前を、other での 1 つ前の次に入れる */
function merge(main: string[], other: string[]) {
  const out = [...main];
  other.forEach((k, i) => { if (!out.includes(k)) out.splice(i && out.indexOf(other[i - 1]) + 1, 0, k); });
  return out;
}

interface Options {
  /** 1 つの画面で 2 組以上を突き合わせるとき、名前の頭に付けて分ける */
  id?: string;
  /** now の名前。was のどれと同じものかを、呼ぶ側で決めるとき */
  link?: string[];
  /** 並びに意味が無い（割り当て表の棒のように、場所を自分で持つ） */
  loose?: boolean;
}
export function compare<T>(was: readonly T[], now: readonly T[], name: (item: T) => string, { id = '', link, loose }: Options = {}) {
  const before = names(was.map(name)), next = link ?? names(now.map(name));
  const kept = next.filter((k) => before.includes(k)), old = before.filter((k) => next.includes(k));
  const jumps = kept.map((k, i) => (loose ? 0 : Math.abs(i - old.indexOf(k)))), most = Math.max(0, ...jumps);
  const pairs = new Map(merge(next, before).map((k): [string, Pair<T>] => {
    const jump = jumps[kept.indexOf(k)] ?? 0;
    return [k, { key: id + k, was: was[before.indexOf(k)], now: now[next.indexOf(k)], moved: jump > 1 || (jump > 0 && jump === most) }];
  }));
  const touched = (p: Pair<T>) => p.moved || !equal(p.was, p.now);
  return {
    /** 変わるものの名前。追い越して動くものを先に、あとは上から順 */
    turns: [...pairs.values()].filter(touched).sort((a, b) => Number(b.moved) - Number(a.moved)).map((p) => p.key),
    /** 今出すもの。並びは、最初の 1 つが変わるときに替わる */
    list(run: Progress): Shown<T>[] {
      const out: Shown<T>[] = [];
      let gap = false;
      for (const k of run.changed ? merge(next, before) : merge(before, next)) {
        const p = pairs.get(k)!, hit = touched(p) && run.hit(p.key), it = hit ? p.now : p.was;
        if (it !== undefined) { out.push({ ...p, it, hit, cut: gap ? 'top' : undefined }); gap = false; } else if (hit) gap = true;
      }
      if (gap && out.length) out[out.length - 1].cut ??= 'bottom';
      return out;
    },
  };
}
