import { MARKS, MockFrame, Sign, em, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Bar = MockData['board']['rows'][number]['bars'][number];

/** 予定を後ろの棒から順に 1 列ずらす。列の外や、ほかの棒と重なる所へは動かさない */
function shift(bars: Bar[], cols: number) {
  let wall = cols;
  return [...bars].sort((a, b) => b.from - a.from).map((b) => {
    const to = b.state === 'plan' && b.from + b.span < wall ? b.from + 1 : b.from;
    wall = to;
    return { ...b, to };
  }).reverse();
}

/** 棒に入りきらない名前を、語の切れ目で 2 行に分ける。room は 1 行に入る全角の字数。語の切れ目では入らないとき、force なら真ん中で分ける */
function fold(label: string, room: number, force = false) {
  if (em(label) <= room) return [label];
  let at = 0;
  const cuts = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(label)].map((s) => s.index).slice(1);
  const over = (i: number) => Math.max(em(label.slice(0, i).trim()), em(label.slice(i).trim()));
  for (const i of cuts) if (!at || over(i) < over(at)) at = i;
  if (!at || over(at) > room) { if (!force) return null; at = Math.ceil(label.length / 2); }
  return [label.slice(0, at).trim(), label.slice(at).trim()];
}

/** 割り当て表。押すと、予定が 1 つ後ろへ順にずれ、注意の棒が収まる */
export function BoardMock({ title, touch, mock: { cols, rows } }: MockProps<'board'>) {
  const run = useRun(rows.length);
  const n = cols.length, lanes = rows.map((r) => ({ name: r.name, bars: shift(r.bars, n) })), all = lanes.flatMap((r) => r.bars);
  const moved = all.filter((b) => b.to !== b.from).length, warn = all.filter((b) => b.state === 'warn').length;
  const did = [moved && `予定 ${moved} 件を後ろへずらし`, warn && `注意の ${warn} 件が収まり`].filter(Boolean).join('、');
  return (
    <MockFrame kind="board" title={title} touch={touch} run={run}
      before={warn ? `注意が ${warn} 件あります。ボタンを押すと、予定を組み直します` : 'ボタンを押すと、予定をまとめてずらします'}
      after={did ? `${did}ました` : 'ずらせる予定はありません'}>
      <div className="mk-board__head" style={vars({ '--n': n })}>
        <p>{(['done', 'now', 'plan', 'warn'] as const).filter((s) => all.some((b) => b.state === s)).map((s) => <span key={s} data-state={s}>{MARKS[s].label}</span>)}{run.on && moved > 0 && <span data-state="moved">ずらした予定</span>}</p>
        <div aria-hidden="true">{cols.map((c, i) => <span key={i}>{c}</span>)}</div>
      </div>
      {lanes.map((r, i) => (
        <div key={i} className="mk-board__row">
          <b>{r.name}</b>
          <ul style={vars({ '--n': n })}>
            {i < run.done && r.bars.map((b, k) => b.to !== b.from && <li key={`from${k}`} className="mk-board__from" aria-hidden="true" style={vars({ '--at': b.from, '--span': b.span })} />)}
            {r.bars.map((b, k) => {
              const went = i < run.done, at = went ? b.to : b.from, last = at + b.span - 1;
              const now = went && b.state === 'warn' ? 'fixed' : went && b.to !== b.from ? 'moved' : b.state;
              // 狭い棒では、印より名前を先に入れる（注意は太い枠でも分かる）
              const room = (b.span * 57) / n - 0.7, signed = b.state === 'warn' ? fold(b.label, room - 1.4) : null;
              return (
                <li key={k} data-state={now} data-large={em(b.label) * 1.2 + (signed ? 1.4 : 0) < room || undefined} style={vars({ '--at': at, '--span': b.span })}>
                  <small>{b.span > 1 ? `${cols[at]}〜${cols[last]}` : cols[at]}</small>
                  <span>{signed && <Sign is={now === 'fixed' ? 'ok' : 'warn'} />}<span>{(signed ?? fold(b.label, room, true)!).map((t) => <span key={t}>{t}</span>)}</span></span>
                  <i className="sr-only">{now === 'fixed' ? '収まった' : now === 'moved' ? 'ずらした予定' : MARKS[b.state].label}</i>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </MockFrame>
  );
}
