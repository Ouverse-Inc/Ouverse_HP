import { Fragment, type CSSProperties } from 'react';
import { Sign, cls, pc, same, uniq } from '../parts';
import { em, fold } from '../text';
import type { KindProps, Mark, MockData } from '../types';

const STATES: Record<Mark, string> = { done: '済み', now: '進行中', plan: '予定', warn: '注意' };
type Bar = MockData['board']['rows'][number]['bars'][number] & { row: string };
const flat = (m: MockData['board']): Bar[] => m.rows.flatMap((r) => r.bars.map((q) => ({ ...q, row: r.name })));

/** 後の棒が前のどの棒か。同じ行の同じ名前 → 別の行の同じ名前 → データの was の順に探す */
function link(before: Bar[], after: Bar[]) {
  const free = new Map(uniq(before, (q) => q.label).map((k, i) => [k, before[i]])), found: string[] = [];
  const rules = [(p: Bar, q: Bar) => p.row === q.row && p.label === q.label, (p: Bar, q: Bar) => p.label === q.label, (p: Bar, q: Bar) => p.row === q.row && p.label === q.was, (p: Bar, q: Bar) => p.label === q.was];
  for (const rule of rules) after.forEach((q, i) => {
    const hit = found[i] ? undefined : [...free].find(([, p]) => rule(p, q));
    if (hit) { found[i] = hit[0]; free.delete(hit[0]); }
  });
  return after.map((_, i) => found[i] ?? `新 ${i}`);
}

/** 割り当て表。棒が前の場所から後の場所へ動き、前の場所には点線の枠が残る */
export function Board({ b, a, d, m, w, u }: KindProps<'board'>) {
  const before = flat(b), after = flat(a), keys = uniq(before, (q) => q.label), linked = link(before, after), cur = d ? a : b, n = cur.cols.length;
  const bars = d ? after.map((q, i) => ({ q, k: linked[i], was: before[keys.indexOf(linked[i])] as Bar | undefined })) : before.map((q, i) => ({ q, k: keys[i], was: q as Bar | undefined }));
  type Item = (typeof bars)[number];
  const plain = (q?: Bar) => q && [q.row, q.from, q.span, q.label, q.state];
  const changed = (x: Item) => d && !same(plain(x.was), plain(x.q));
  /** 前の場所からはみ出した棒 */
  const moved = ({ q, was: p }: Item) => d && !!p && (p.row !== q.row || p.from < q.from || p.from + p.span > q.from + q.span);
  /** 棒の中に入る字の数（全角） */
  const room = (q: Bar) => (((w - 20 * u - 118 * u) / n) * q.span - 10 * u) / (12.9 * u);
  // 「木 雨」の天気は、見出しだけに出す
  const day = (i: number) => cur.cols[i].replace(/ [^\d]+$/, ''), days = (q: Bar) => (q.span > 1 ? `${day(q.from)}〜${day(q.from + q.span - 1)}` : day(q.from));
  const place = (q: Bar): CSSProperties => ({ left: pc((q.from / n) * 100), width: pc((q.span / n) * 100) });
  if (m) return (
    <div className="k-board">
      {cur.rows.map((r) => {
        const mine = bars.filter((x) => x.q.row === r.name).sort((x, y) => x.q.from - y.q.from), left = d && bars.some((x) => moved(x) && x.was!.row === r.name && x.q.row !== r.name);
        return (
          <section key={r.name} data-r className={mine.some(changed) || left ? 'hit' : undefined}>
            <h4>{r.name}</h4>
            {mine.map((x) => <div key={x.k} className={cls('bl', x.q.state, changed(x) && 'hit')} data-row={x.k}><b>{x.q.state === 'warn' && <Sign is="ng" />}{x.q.label}</b><small>{days(x.q)}</small><i style={place(x.q)} /></div>)}
            {!mine.length && <p className="none">予定なし</p>}
          </section>
        );
      })}
    </div>
  );
  return (
    <div className="k-board" style={{ '--n': n } as CSSProperties}>
      <div className="hd"><span /><div className="cols">{cur.cols.map((c, i) => <span key={i} data-f={`列${i}`}>{c}</span>)}</div></div>
      {cur.rows.map((r) => (
        <div key={r.name} className="row">
          <b className="nm" data-r>{r.name}</b>
          <div className="tr">
            {bars.filter((x) => moved(x) && x.was!.row === r.name).map((x) => <i key={`前${x.k}`} className="gh" style={place(x.was!)} />)}
            {bars.filter((x) => x.q.row === r.name).map((x) => {
              const { q, k, was } = x, marked = q.state === 'warn' && q.span > 1 && room(q) - 1.4 >= em(q.label), hit = changed(x);
              return (
                <div key={k} className={cls('b', q.state, hit && 'hit', d && !was && 'fresh', hit && was && !moved(x) && 'swap')} data-r data-row={k} style={place(q)}>
                  <i data-fs={`面${k}`} />
                  <span className="lb" data-f={`棒${k}`}>{marked && <Sign is="ng" />}<span>{fold(q.label, room(q) - (marked ? 1.4 : 0)).map((t, i) => <Fragment key={i}>{i > 0 && <br />}{t}</Fragment>)}</span></span>
                  <span className="sr">{days(q)} {STATES[q.state]}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
/** 棒の色の見出し。押す前だけ、下の帯に出す */
export function BoardKey({ b, a }: { b: MockData['board']; a: MockData['board'] }) {
  const used = new Set([...flat(b), ...flat(a)].map((q) => q.state));
  return <div className="keys">{(Object.keys(STATES) as Mark[]).filter((k) => used.has(k)).map((k) => <span key={k} className={cls('kb', k)}>{STATES[k]}</span>)}</div>;
}
