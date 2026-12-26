import { MockFrame, flow, useRun } from './parts';
import type { MockProps } from './types';

/** 問い合わせへの返事の下書き。押すと、根拠の記録が 1 つずつつながり、下書きが句読点ごとに出る */
export function TalkMock({ title, touch, mock: { from, message, draft, refs } }: MockProps<'talk'>) {
  const parts = draft.match(/[^、。！？]+[、。！？]*/g) ?? [draft];
  const run = useRun(refs.length + parts.length, 1400);
  const written = run.done - refs.length;
  return (
    <MockFrame kind="talk" title={title} touch={touch} run={run}
      before={`${from}に、まだ返事をしていません`}
      after={`${refs.length} 件の記録をもとに、返事の下書きができました`}>
      <div className="mk-talk__in" data-short={message.length <= 48 || undefined}>
        <div className="mk-talk__msg"><b>{from}</b><p>{flow(message)}</p></div>
        <small>社内の記録</small>
        <ul>{refs.map((r, i) => <li key={i} data-on={i < run.done || undefined}><i>{i + 1}</i>{r}</li>)}</ul>
      </div>
      <div className="mk-talk__out" data-short={draft.length <= 55 || undefined} data-on={written > 0 || undefined}>
        <b>返事の下書き</b>
        <p>{parts.map((t, i) => <span key={i} data-on={i < written || undefined}>{flow(t)}</span>)}</p>
        <small>{run.end ? <>根拠{refs.map((_, i) => <i key={i}>{i + 1}</i>)}<span>送る前に人が読みます</span></> : 'まだ書かれていません'}</small>
      </div>
    </MockFrame>
  );
}
