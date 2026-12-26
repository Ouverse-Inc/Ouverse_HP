import { compare } from './change';
import { Edit, MockFrame, Tag, em, rowMarks, useRun, type Tone } from './parts';
import type { MockData, MockProps } from './types';

type Ledger = MockData['ledger'];
/** 列の名前で引ける形にした行。押した後に列が替わっても突き合わせられる */
interface Row { name: string; cells: Record<string, string> }

/** 気を付ける状態の言葉。急ぐもの、待っているものの順。データは状態の重さを持たないので、言葉で見分ける */
const CARE = [/遅|切れ|切迫|超|不足|不良|不備|漏|止|至急|期限|近|注意|異常|要/, /未|待|確認|保留|戻し|催促|なし|まだ/];
const SETTLED = /済|完了|送った|送信|了承|確定/;
const NUMERIC = /^[+\-−△¥]?[\d,.]+\s?\D{0,3}$/;

const stateName = (m: Ledger) => m.cols[m.stateCol];
const restOf = (m: Ledger) => m.cols.filter((_, i) => i !== m.stateCol);
const table = (m: Ledger): Row[] => m.rows.map((r) => ({ name: r[m.cols.indexOf(restOf(m)[0])], cells: Object.fromEntries(m.cols.map((c, i) => [c, r[i]])) }));

/** 一覧と状態。押すと、変わったます目だけが替わる。after の無い画面では、気を付ける行が上に集まる */
export function LedgerMock(props: MockProps<'ledger'>) {
  const { mock } = props, rows = table(mock), state = (r: Row) => r.cells[stateName(mock)], states = [...new Set(rows.map(state))];
  const urgent = CARE.map((words) => rows.filter((r) => words.test(state(r)) && !(props.after && SETTLED.test(state(r))))).find((hit) => hit.length && hit.length < rows.length);
  // 言葉で分けられないときは、一番少ない状態の行を選ぶ
  const rare = states.map((s) => rows.filter((r) => state(r) === s)).reduce((a, b) => (b.length <= a.length ? b : a)), picked = urgent ?? rare;
  const sorted = [...rows].sort((a, b) => Number(picked.includes(b)) - Number(picked.includes(a)) || states.indexOf(state(a)) - states.indexOf(state(b)));
  const next = props.after?.mock ?? mock, later = props.after ? table(next) : sorted;
  const lines = compare(rows, later, (r) => r.name);
  const run = useRun(props, { turns: lines.turns, ms: 500 });
  const now = run.changed ? next : mock, list = lines.list(run);
  // 帯の題には、気を付ける状態の数を出す。もう無ければ、一番多い状態の数にする
  const tally = (s: string) => list.filter((r) => r.it.cells[stateName(now)] === s).length, care = urgent && state(urgent[0]);
  const word = care && tally(care) ? care : list.map((r) => r.it.cells[stateName(now)]).reduce((a, b) => (tally(b) > tally(a) ? b : a));
  // 5 列のときは、最後の列を名前の下に小さく置く（横に並べると入らない）
  const rest = restOf(now), main = rest[0], sub = now.cols.length > 4 ? rest.at(-1) : undefined, others = rest.slice(1).filter((c) => c !== sub);
  const all = [...rows, ...later], texts = (c: string) => all.flatMap((r) => r.cells[c] ?? []);
  const longest = (c: string) => texts(c).reduce((a, b) => (em(b) > em(a) ? b : a), '');
  const right = (c: string) => (texts(c).every((t) => NUMERIC.test(t)) ? 'num' : undefined);
  // 全部の列の一番長い文字を足しても入るときは、文字を大きくする
  const wide = now.cols.reduce((sum, c) => sum + Math.max(...texts(c).map(em)) + 2, 0) > 50;
  const room = wide ? 9 : 14;
  const tone = (r: Row, was?: Row): Tone => {
    const word = r.cells[stateName(now)];
    if (!was || was.cells[stateName(mock)] === word) return urgent?.some((u) => u.name === r.name) ? 'warn' : 'plan';
    return SETTLED.test(word) ? 'ok' : CARE[0].test(word) ? 'warn' : 'now';
  };
  return (
    <MockFrame kind="ledger" screen={props} run={run} head={`${list.length} 件・${word} ${tally(word)} 件`}
      before={`${rows.length} 件が、届いた順に並んでいます`}
      result={`${urgent ? '先に見る' : `「${state(rare[0])}」の`} ${picked.length} 件を上に集めました。残りの ${rows.length - picked.length} 件は、状態ごとに並んでいます`}>
      <table data-wide={wide || undefined}>
        <thead><tr><th>{stateName(now)}</th><th>{main}{sub && <small>{sub}</small>}</th>{others.map((c) => <th key={c} className={right(c)} data-hit={!mock.cols.includes(c) || undefined}>{c}</th>)}</tr></thead>
        <tbody>
          <tr className="mk-ledger__fit" aria-hidden="true">{[stateName(now), main, ...others].map((c, i) => <td key={c} className={right(c)}>{i === 0 ? <Tag is="plan">{longest(c)}</Tag> : i === 1 && sub ? <>{longest(c)}<small>{longest(sub)}</small></> : longest(c)}</td>)}</tr>
          {list.map((row, k) => {
            const { key, was, it, hit } = row, on = !run.live && run.on, mine = picked.some((r) => r.name === it.name);
            const before = (c: string) => (hit && was ? was.cells[c] : undefined), changed = (c: string) => (hit && !!was && c in was.cells && was.cells[c] !== it.cells[c]) || undefined;
            const text = (c: string) => it.cells[c] ?? row.now?.cells[c] ?? '';
            return (
              <tr key={key} {...rowMarks(row)} data-picked={!on ? undefined : mine ? (urgent ? 'warn' : 'on') : 'rest'} data-first={(on && k === picked.length) || undefined}>
                <td data-hit={changed(stateName(now))}><Tag is={tone(it, hit ? was : undefined)}><Edit was={before(stateName(now))} room={room}>{text(stateName(now))}</Edit></Tag></td>
                <td data-hit={(hit && (!was || row.moved)) || (sub && changed(sub)) || undefined}><b>{text(main)}</b>{sub && <small><Edit was={before(sub)} room={16}>{text(sub)}</Edit></small>}</td>
                {others.map((c) => <td key={c} className={right(c)} data-label={c} data-hit={changed(c)}><Edit was={before(c)} room={room}>{text(c)}</Edit></td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </MockFrame>
  );
}
