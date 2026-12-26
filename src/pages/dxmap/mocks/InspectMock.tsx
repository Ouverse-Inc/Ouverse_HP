import { compare } from './change';
import { Edit, MockFrame, Tag, rowMarks, useRun, type Tone } from './parts';
import type { MockProps } from './types';

const TONE: Record<'良' | '注意' | '不良', Tone> = { 良: 'ok', 注意: 'warn', 不良: 'bad' };

/** 点検・見回りの記録。開くと上から結果が入り、良でない行だけが大きく残る。押すと、手を打った行の値と結果が替わる */
export function InspectMock(props: MockProps<'inspect'>) {
  const { mock } = props, next = props.after?.mock ?? mock, total = mock.items.length;
  const items = compare(mock.items, next.items, (i) => i.name);
  const run = useRun(props, { show: total, turns: items.turns });
  const list = items.list(run), n = list.length, count = (r: string) => mock.items.filter((i) => i.result === r).length;
  const found = (['注意', '不良'] as const).filter(count).map((r) => `${r} ${count(r)} 件`).join('・');
  const left = (['注意', '不良'] as const).flatMap((r) => { const k = list.filter((x) => x.it.result === r).length; return k ? `${r} ${k} 件` : []; }).join('・');
  const seen = (i: number) => run.full || i < run.shown;
  return (
    <MockFrame kind="inspect" screen={props} run={run} head={left ? `${n} 項目・${left}` : `${n} 項目とも良`} warn={!!found}
      before={`${total} 項目の点検を始めます`}
      result={found ? `${total} 項目を見て、${found}の知らせを出しました` : `${total} 項目とも、異常はありません`}>
      <div className="mk-inspect__sum">
        <div className="mk-inspect__ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {list.map(({ key, it }, i) => <circle key={key} cx="50" cy="50" r="43" pathLength={n} strokeDasharray={`.9 ${n - 0.9}`} strokeDashoffset={-i - 0.05} data-tone={seen(i) ? TONE[it.result] : undefined} />)}
          </svg>
          <p><b>{run.full ? n : run.shown}</b><small>／{n} 項目</small></p>
        </div>
        <b>{next.target === mock.target || !run.changed ? mock.target : next.target}</b>
      </div>
      <ul>
        {list.map((row, i) => {
          const { key, was, now, it, hit } = row, wide = [was, now].some((x) => x && x.result !== '良');
          return (
            // 良でなかった行の高さは、直った後も変えない（ほかの行を動かさない）
            <li key={key} {...rowMarks(row)} data-state={seen(i) ? TONE[it.result] : undefined} data-big={wide || undefined} data-hit={hit || undefined}>
              <b>{it.name}</b>
              <span>{seen(i) ? <Edit was={was?.value} hit={hit} room={11}>{it.value}</Edit> : <i />}</span>
              {seen(i) ? <Tag key={it.result} is={TONE[it.result]}>{it.result}</Tag> : <Tag is="plan">まだ</Tag>}
            </li>
          );
        })}
      </ul>
    </MockFrame>
  );
}
