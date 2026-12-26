import { compare, equal } from './change';
import { Edit, MockFrame, Tag, flow, rowMarks, useRun } from './parts';
import { SourceArt } from './SourceArt';
import type { MockProps } from './types';

/** 写真・音声・手書きなどからの自動入力。開くと右の欄が 1 つずつ埋まり、人が見る欄にだけ印が付く。押すと、直した欄が替わる */
export function CaptureMock(props: MockProps<'capture'>) {
  const { mock } = props, next = props.after?.mock ?? mock;
  const fields = compare(mock.fields, next.fields, (f) => f.label);
  const text = mock.sourceText === next.sourceText ? [] : ['元の文'], review = equal(mock.review, next.review) || fields.turns.includes(mock.review) ? [] : [mock.review];
  const run = useRun(props, { show: mock.fields.length, turns: [...text, ...fields.turns, ...review] });
  const { source, sourceText } = run.hit('元の文') ? next : mock, list = fields.list(run);
  // 読み取った欄の値が元の文にあれば、その場所に線を引く
  const hits = list.flatMap(({ it: f }, i) => { const at = sourceText.indexOf(f.value); return at < 0 || f.value.length < 2 ? [] : [{ at, end: at + f.value.length, i }]; })
    .sort((a, b) => a.at - b.at).filter((h, k, all) => !k || h.at >= all[k - 1].end);
  /** 人が確かめる欄。押して値が替わるか、印が別の欄へ移ったら、確かめ終わったと見る */
  const check = (label: string, hit: boolean) => {
    const settled = label === mock.review && (hit || run.hit(label));
    return settled ? 'done' : label === (run.changed ? next.review : mock.review) ? 'check' : undefined;
  };
  return (
    <MockFrame kind="capture" screen={props} run={run} head={`${source}から読み取った ${list.length} 項目`}
      before={`${source}から、右の ${mock.fields.length} つの欄を埋めます`}
      result={`${mock.fields.length} つの欄が埋まりました。人が確かめるのは「${mock.review}」だけです`}>
      <figure className="mk-capture__source" data-source={source}>
        <figcaption><SourceArt source={source} />{source}</figcaption>
        <blockquote data-hit={run.hit('元の文') || undefined}>
          {hits.map((h, k) => <span key={h.i}>{flow(sourceText.slice(k ? hits[k - 1].end : 0, h.at), true)}<mark data-on={h.i < run.shown || undefined}>{flow(sourceText.slice(h.at, h.end), true)}</mark></span>)}
          {flow(sourceText.slice(hits.at(-1)?.end ?? 0), true)}
        </blockquote>
      </figure>
      <dl>
        {list.map((row, i) => {
          const { key, was, it: f, hit } = row, filled = run.full || i < run.shown, state = check(f.label, hit);
          return (
            <div key={key} {...rowMarks(row)} data-state={!filled ? undefined : state === 'check' ? 'check' : 'ok'}>
              <dt>{f.label}</dt>
              <dd data-hit={hit || run.hit(f.label) || undefined}>
                {filled && <><span><Edit was={was?.value} hit={hit} room={state ? 18 : 24}>{f.value}</Edit></span>{state && <Tag is={state === 'check' ? 'warn' : 'ok'}>{state === 'check' ? '確かめる' : '確かめた'}</Tag>}</>}
              </dd>
            </div>
          );
        })}
      </dl>
    </MockFrame>
  );
}
