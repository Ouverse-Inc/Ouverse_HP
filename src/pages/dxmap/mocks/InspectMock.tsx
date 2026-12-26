import { MockFrame, Tag, useRun, type Tone } from './parts';
import type { MockProps } from './types';

const TONE: Record<'良' | '注意' | '不良', Tone> = { 良: 'ok', 注意: 'warn', 不良: 'bad' };

/** 点検・見回りの記録。押すと上から結果が入り、良でない行だけが大きく残る */
export function InspectMock({ title, touch, mock: { target, items } }: MockProps<'inspect'>) {
  const run = useRun(items.length);
  const n = items.length, count = (r: string) => items.filter((i) => i.result === r).length;
  const found = (['注意', '不良'] as const).filter(count).map((r) => `${r} ${count(r)} 件`).join('・');
  return (
    <MockFrame kind="inspect" title={title} touch={touch} run={run} warn={!!found}
      before={`${n} 項目の点検を始めます`}
      after={found ? `${n} 項目を見て、${found}の知らせを出しました` : `${n} 項目とも、異常はありません`}>
      <div className="mk-inspect__sum">
        <div className="mk-inspect__ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {items.map((it, i) => <circle key={i} cx="50" cy="50" r="43" pathLength={n} strokeDasharray={`.9 ${n - 0.9}`} strokeDashoffset={-i} data-tone={i < run.done ? TONE[it.result] : undefined} />)}
          </svg>
          <p><b>{run.done}</b><small>／{n} 項目</small></p>
        </div>
        <b>{target}</b>
      </div>
      <ul>
        {items.map((it, i) => (
          <li key={i} data-state={i >= run.done ? undefined : TONE[it.result]}>
            <b>{it.name}</b>
            <span>{i < run.done ? it.value : <i aria-label="まだ" />}</span>
            {i < run.done ? <Tag is={TONE[it.result]}>{it.result}</Tag> : <Tag is="plan">まだ</Tag>}
          </li>
        ))}
      </ul>
    </MockFrame>
  );
}
