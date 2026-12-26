import { compare, names } from './change';
import { MARKS, MockFrame, Sign, em, rowMarks, then, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Board = MockData['board'];
type Bar = Board['rows'][number]['bars'][number];
/** どの行にある棒か、も持たせた棒。押すと別の行へ移ることがある */
type Placed = Bar & { row: string };

/** 予定を後ろの棒から順に 1 列ずらし、注意の棒を収める（after の無い画面で、押した後にする形）。列の外や、ほかの棒と重なる所へは動かさない */
function shift(bars: Bar[], cols: number): Bar[] {
  let wall = cols;
  return [...bars].sort((a, b) => b.from - a.from).map((b): Bar => {
    const from = b.state === 'plan' && b.from + b.span < wall ? b.from + 1 : b.from;
    wall = from;
    return { ...b, from, state: b.state === 'warn' ? 'plan' : b.state };
  }).reverse();
}

const flat = (rows: Board['rows']): Placed[] => rows.flatMap((r) => r.bars.map((b) => ({ ...b, row: r.name })));
/** 後の棒が、前のどの棒か。同じ行の同じ名前 → 別の行の同じ名前 → 同じ行の重なる場所（名前が替わった）の順に探す */
function link(was: Placed[], now: Placed[]) {
  const free = new Map(names(was.map((b) => b.label)).map((k, i) => [k, was[i]])), keys: string[] = [];
  const rules: ((a: Placed, b: Placed) => boolean)[] = [
    (a, b) => a.row === b.row && a.label === b.label,
    (a, b) => a.label === b.label,
    (a, b) => a.row === b.row && a.from < b.from + b.span && b.from < a.from + a.span,
  ];
  for (const rule of rules) now.forEach((b, i) => {
    const found = keys[i] ? undefined : [...free].find(([, a]) => rule(a, b));
    if (found) { keys[i] = found[0]; free.delete(found[0]); }
  });
  return now.map((b, i) => keys[i] ?? `新しい ${i} ${b.label}`);
}

/** 棒に入りきらない名前を、語の切れ目で 2 行に分ける。room は 1 行に入る全角の字数。語の切れ目では入らないとき、force なら真ん中で分ける */
function fold(label: string, room: number, force = false) {
  if (em(label) <= room) return [label];
  let at = 0;
  const all = [...new Intl.Segmenter('ja', { granularity: 'word' }).segment(label)].map((s) => s.index).slice(1);
  // 「一時間」のように、数と単位の間でしか入らないときだけ、そこで分ける
  const whole = all.filter((i) => !/[〇一二三四五六七八九十百千\d]\s?$/.test(label.slice(0, i)));
  const over = (i: number) => Math.max(em(label.slice(0, i).trim()), em(label.slice(i).trim()));
  for (const i of whole.some((c) => over(c) <= room) ? whole : all) if (!at || over(i) < over(at)) at = i;
  if (!at || over(at) > room) { if (!force) return null; at = Math.ceil(label.length / 2); }
  return [label.slice(0, at).trim(), label.slice(at).trim()];
}

/** 割り当て表。押すと、変わる棒だけが、新しい日・新しい行へ滑る。元の場所は点線で残る */
export function BoardMock(props: MockProps<'board'>) {
  const { mock } = props, n = mock.cols.length;
  const next = props.after?.mock ?? (props.after ? mock : { ...mock, rows: mock.rows.map((r) => ({ ...r, bars: shift(r.bars, n) })) });
  const was = flat(mock.rows), now = flat(next.rows);
  const lanes = compare(mock.rows.map((r) => r.name), next.rows.map((r) => r.name), (r) => r, { id: '行 ' });
  const bars = compare(was, now, (b) => b.label, { link: link(was, now), loose: true });
  const run = useRun(props, { turns: [...lanes.turns, ...bars.turns] });
  const list = bars.list(run), cols = run.changed ? next.cols : mock.cols;
  // after の無い画面で変わるのは、ずらした予定と注意の棒だけ
  const warn = was.filter((b) => b.state === 'warn').length, slid = bars.turns.length - warn;
  const did = [slid && `予定 ${slid} 件を後ろへずらし`, warn && `注意の ${warn} 件が収まり`].filter(Boolean).join('、');
  const care = list.filter((b) => b.it.state === 'warn').length;
  const away = ({ was: a, it: b, hit }: (typeof list)[number]) => hit && a && (a.row !== b.row || a.from < b.from || a.from + a.span > b.from + b.span);
  return (
    <MockFrame kind="board" screen={props} run={run} head={then(`${cols[0]}〜${cols.at(-1)}`, care ? `の予定・注意 ${care} 件` : 'の予定')}
      before={warn ? `注意が ${warn} 件あります。ボタンを押すと、予定を組み直します` : 'ボタンを押すと、予定をまとめてずらします'}
      result={did ? `${did}ました` : 'ずらせる予定はありません'}>
      <div className="mk-board__head" style={vars({ '--n': n })}>
        <p>{list.some(away) && <span data-state="from">前の場所</span>}{(['done', 'now', 'plan', 'warn'] as const).filter((s) => [...was, ...now].some((b) => b.state === s)).map((s) => <span key={s} data-state={s}>{MARKS[s].label}</span>)}</p>
        <div aria-hidden="true">{cols.map((c, i) => <span key={i}>{c}</span>)}</div>
      </div>
      {lanes.list(run).map((lane) => (
        <div key={lane.key} className="mk-board__row" {...rowMarks(lane)}>
          <b>{lane.it}</b>
          <ul style={vars({ '--n': n })}>
            {list.filter((b) => away(b) && b.was!.row === lane.it).map(({ key, was: a }) => <li key={`前 ${key}`} className="mk-board__from" aria-hidden="true" style={vars({ '--at': a!.from, '--span': a!.span })} />)}
            {list.filter((b) => b.it.row === lane.it).map(({ key, was: a, it: b, hit }) => {
              const last = b.from + b.span - 1, eased = hit && a?.state === 'warn' && b.state !== 'warn', sign = b.state === 'warn' ? 'warn' : eased ? 'ok' : undefined;
              // 狭い棒では、印より名前を先に入れる（注意は太い枠でも分かる）
              const room = (b.span * 57) / n - 0.7, signed = sign ? fold(b.label, room - 1.4) : null;
              return (
                <li key={key} data-hop={key} data-state={b.state} data-hit={hit || undefined} data-new={(hit && !a) || undefined} data-large={em(b.label) * 1.2 + (signed ? 1.4 : 0) < room || undefined} style={vars({ '--at': b.from, '--span': b.span })}>
                  <small>{b.span > 1 ? `${cols[b.from]}〜${cols[last]}` : cols[b.from]}</small>
                  <span>{signed && sign && <Sign is={sign} />}<span>{(signed ?? fold(b.label, room, true)!).map((t) => <span key={t}>{t}</span>)}</span></span>
                  <i className="sr-only">{MARKS[b.state].label}{hit && '（変わった予定）'}</i>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </MockFrame>
  );
}
