import { compare } from './change';
import { MockFrame, Tag, flow, rowMarks, useRun } from './parts';
import type { MockProps } from './types';

/** 句読点ごとに分ける（英文は 1 文ごと） */
const split = (draft: string) => draft.match(/[^、。！？.!?]+(?:[、。！？]+|[.!?]+\s*)?/g) ?? [draft];

/** 問い合わせへの返事の下書き。開くと、根拠の記録が 1 つずつつながり、下書きが句読点ごとに出る。押すと、下書きが送った返事に替わる */
export function TalkMock(props: MockProps<'talk'>) {
  const { mock } = props, next = props.after?.mock ?? mock, { from, message } = mock;
  const first = split(mock.draft), refs = compare(mock.refs, next.refs, (r) => r);
  const run = useRun(props, { show: mock.refs.length + first.length, turns: ['送信', ...refs.turns], ms: 1400 });
  const sent = run.hit('送信'), parts = sent ? split(next.draft) : first, kept = parts.filter((t) => first.includes(t)).length;
  const list = refs.list(run), written = (i: number) => run.full || i < run.shown - mock.refs.length;
  return (
    <MockFrame kind="talk" screen={props} run={run} head={`${from}への返事・根拠 ${list.length} 件`}
      before={`${from}に、まだ返事をしていません`}
      result={`${mock.refs.length} 件の記録をもとに、返事の下書きができました`}>
      <div className="mk-talk__in" data-short={message.length <= 48 || undefined}>
        <div className="mk-talk__msg"><b>{from}</b><p>{flow(message)}</p></div>
        <small>社内の記録</small>
        <ul>{list.map((row, i) => <li key={row.key} {...rowMarks(row)} data-hit={row.hit || undefined} data-on={run.full || i < run.shown || undefined}><i>{i + 1}</i>{row.it}</li>)}</ul>
      </div>
      <div className="mk-talk__out" data-short={Math.max(mock.draft.length, next.draft.length) <= 55 || undefined} data-on={written(0) || undefined} data-sent={sent || undefined} data-hit={sent || undefined}>
        <b>{sent ? '送った返事' : '返事の下書き'}</b>
        {/* 一部だけ直したときは、直した所に線を引く。全部替わったとき（英語にしたときなど）は引かない */}
        <p>{parts.map((t, i) => <span key={`${i}${t}`} data-on={written(i) || undefined} data-edit={(sent && kept > 0 && !first.includes(t)) || undefined}>{flow(t)}</span>)}</p>
        <small>{!run.full ? 'まだ書かれていません' : sent ? <Tag is="ok">送りました</Tag> : <>根拠{list.map((_, i) => <i key={i}>{i + 1}</i>)}<span>送る前に人が読みます</span></>}</small>
      </div>
    </MockFrame>
  );
}
