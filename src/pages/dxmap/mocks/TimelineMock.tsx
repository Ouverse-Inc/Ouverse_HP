import { MockFrame, Tag, flow, useRun } from './parts';
import type { MockData, MockProps } from './types';

type Event = MockData['timeline']['events'][number];

/** 新しい順にする。データの並びは決まっていないので、日付の数を隣どうしで比べ、古い順に見えるほうが多ければ逆にする */
function newestFirst(events: Event[]) {
  const days = events.map((e) => (e.date.match(/\d+/g) ?? []).map(Number));
  const rise = days.slice(1).reduce((sum, d, i) => { const k = d.findIndex((v, j) => v !== days[i][j]); return sum + (k < 0 ? 0 : Math.sign(d[k] - (days[i][k] ?? 0))); }, 0);
  return rise < 0 ? events : [...events].reverse();
}

/** 記録の積み重ね。押すと、新しい 1 件が一番上に加わる */
export function TimelineMock({ title, touch, mock: { subject, events } }: MockProps<'timeline'>) {
  const run = useRun(2, 1000);
  const [fresh, ...past] = newestFirst(events);
  return (
    <MockFrame kind="timeline" title={title} touch={touch} run={run}
      before={`これまでの記録が ${past.length} 件あります`}
      after={`「${fresh.title}」が加わり、記録は ${events.length} 件になりました`}>
      <p className="mk-timeline__who"><b>{subject}</b><small>記録 <strong>{run.on ? events.length : past.length}</strong> 件</small></p>
      <ol>
        {(run.on ? [fresh, ...past] : past).map((e) => (
          <li key={events.indexOf(e)} data-new={e === fresh || undefined}>
            <time>{e.date}</time>
            <div><b>{e.title}</b><span>{flow(e.detail)}</span>{e === fresh && <Tag is="ok">新しい記録</Tag>}</div>
          </li>
        ))}
      </ol>
    </MockFrame>
  );
}
