import { MockFrame, Tag, em, useRun, vars } from './parts';
import type { MockProps } from './types';

/** 気を付ける状態の言葉。急ぐもの、待っているものの順。データは状態の重さを持たないので、言葉で見分ける */
const CARE = [/遅|切れ|切迫|超|不足|不良|不備|漏|止|至急|期限|近|注意|異常|要/, /未|待|確認|保留|戻し|催促|なし|まだ/];
const NUMERIC = /^[+\-−△¥]?[\d,.]+\s?\D{0,3}$/;

/** 一覧と状態。押すと、気を付ける行が上に集まり、ほかは状態ごとに並ぶ */
export function LedgerMock({ title, touch, mock: { cols, rows, stateCol } }: MockProps<'ledger'>) {
  const run = useRun(2, 900);
  const state = (r: string[]) => r[stateCol], states = [...new Set(rows.map(state))];
  const urgent = CARE.map((words) => rows.filter((r) => words.test(state(r)))).find((hit) => hit.length && hit.length < rows.length);
  // 言葉で分けられないときは、一番少ない状態の行を選ぶ
  const rare = states.map((s) => rows.filter((r) => state(r) === s)).reduce((a, b) => (b.length <= a.length ? b : a)), picked = urgent ?? rare;
  const sorted = [...rows].sort((a, b) => Number(picked.includes(b)) - Number(picked.includes(a)) || states.indexOf(state(a)) - states.indexOf(state(b)));
  const list = run.on ? sorted : rows, was = run.on ? rows : sorted;
  // 5 列のときは、最後の列を名前の下に小さく置く（横に並べると入らない）
  const rest = cols.map((_, i) => i).filter((i) => i !== stateCol), main = rest[0], sub = cols.length > 4 ? rest.at(-1)! : -1, others = rest.slice(1).filter((i) => i !== sub);
  const right = (i: number) => (rows.every((r) => NUMERIC.test(r[i])) ? 'num' : undefined);
  // 全部の列の一番長い文字を足しても入るときは、文字を大きくする
  const wide = cols.reduce((sum, _, i) => sum + Math.max(...rows.map((r) => em(r[i]))) + 2, 0) > 50;
  return (
    <MockFrame kind="ledger" title={title} touch={touch} run={run}
      before={`${rows.length} 件が、届いた順に並んでいます`}
      after={`${urgent ? '先に見る' : `「${state(rare[0])}」の`} ${picked.length} 件を上に集めました。残りの ${rows.length - picked.length} 件は、状態ごとに並んでいます`}>
      <table data-wide={wide || undefined}>
        <thead><tr><th>{cols[stateCol]}</th><th>{cols[main]}{sub >= 0 && <small>{cols[sub]}</small>}</th>{others.map((i) => <th key={i} className={right(i)}>{cols[i]}</th>)}</tr></thead>
        <tbody>
          {list.map((r, k) => (
            <tr key={rows.indexOf(r)} data-picked={!run.end ? undefined : picked.includes(r) ? (urgent ? 'warn' : 'on') : 'rest'} data-first={(run.on && k > 0 && state(list[k - 1]) !== state(r)) || undefined}
              data-slide={run.on ? 'sort' : 'back'} style={vars({ '--d': was.indexOf(r) - k, '--k': k })}>
              <td><Tag is={urgent?.includes(r) ? 'warn' : 'plan'}>{r[stateCol]}</Tag></td>
              <td><b>{r[main]}</b>{sub >= 0 && <small>{r[sub]}</small>}</td>
              {others.map((i) => <td key={i} className={right(i)} data-label={cols[i]}>{r[i]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </MockFrame>
  );
}
