import { compare } from './change';
import { Edit, MockFrame, Roll, Tag, flow, rowMarks, then, useRun } from './parts';
import type { MockData, MockProps } from './types';

type Event = MockData['timeline']['events'][number];

/** 新しい順に並んだデータか。日付の形はまちまちなので、隣どうしの日付の数を比べ、多いほうに合わせる。
    帯の題の「◯〜◯」を古いほうから書くためだけに使う。並べ替えはしない */
function newestFirst(events: readonly Event[]) {
  const days = events.map((e) => (e.date.match(/\d+/g) ?? []).map(Number));
  return days.slice(1).reduce((sum, d, i) => { const k = d.findIndex((v, j) => v !== days[i][j]); return sum + (k < 0 ? 0 : Math.sign(d[k] - (days[i][k] ?? 0))); }, 0) < 0;
}

/** 記録の積み重ね。並びはデータのとおりに出す（古い順の画面も、出荷からさかのぼる画面もある）。
    押すと 1 件が加わるか、記録の中身が変わる。after の無い画面では、データの最後の 1 件を後から積む */
export function TimelineMock(props: MockProps<'timeline'>) {
  const { mock } = props, next = props.after?.mock ?? mock, all = next.events;
  const events = compare(props.after ? mock.events : all.slice(0, -1), all, (e) => e.title);
  const run = useRun(props, { turns: events.turns, ms: 300 });
  // 日付と時刻が混ざる記録は、〜 で結べない
  const span = (from: string, to: string) => (to.includes(':') === from.includes(':') ? then(`${from}〜${to}`, 'の記録') : then(from, 'からの記録'));
  const list = events.list(run), ends = [list[0].it.date, list.at(-1)!.it.date];
  const [from, to] = newestFirst(all) ? [ends[1], ends[0]] : ends;
  const added = all.at(-1)!, count = props.after ? mock.events.length : all.length - 1;
  return (
    <MockFrame kind="timeline" screen={props} run={run} head={span(from, to)}
      before={`これまでの記録が ${count} 件あります`}
      result={`「${added.title}」が加わり、記録は ${all.length} 件になりました`}>
      <p className="mk-timeline__who"><b>{mock.subject}</b><small>記録 <strong><Roll>{list.length}</Roll></strong> 件</small></p>
      <ol>
        {list.map((row) => {
          const { key, was, it: e, hit } = row, fresh = hit && !was;
          return (
            <li key={key} {...rowMarks(row)}>
              <time>{e.date}</time>
              <div data-hit={hit || undefined}><b>{e.title}</b><span>{hit && was ? <Edit was={was.detail} room={20}>{e.detail}</Edit> : flow(e.detail)}</span>{fresh && <Tag is="ok">新しい記録</Tag>}</div>
            </li>
          );
        })}
      </ol>
    </MockFrame>
  );
}
