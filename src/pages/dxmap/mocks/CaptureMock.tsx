import { MockFrame, Tag, flow, useRun } from './parts';
import { SourceArt } from './SourceArt';
import type { MockProps } from './types';

/** 写真・音声・手書きなどからの自動入力。押すと右の欄が 1 つずつ埋まり、人が見る欄にだけ印が付く */
export function CaptureMock({ title, touch, mock: { source, sourceText, fields, review } }: MockProps<'capture'>) {
  const run = useRun(fields.length);
  // 読み取った欄の値が元の文にあれば、その場所に線を引く
  const hits = fields.flatMap((f, i) => { const at = sourceText.indexOf(f.value); return at < 0 || f.value.length < 2 ? [] : [{ at, end: at + f.value.length, i }]; })
    .sort((a, b) => a.at - b.at).filter((h, k, list) => !k || h.at >= list[k - 1].end);
  return (
    <MockFrame kind="capture" title={title} touch={touch} run={run}
      before={`${source}から、右の ${fields.length} つの欄を埋めます`}
      after={`${fields.length} つの欄が埋まりました。人が確かめるのは「${review}」だけです`}>
      <figure className="mk-capture__source" data-source={source}>
        <figcaption><SourceArt source={source} />{source}</figcaption>
        <blockquote>
          {hits.map((h, k) => <span key={h.i}>{flow(sourceText.slice(k ? hits[k - 1].end : 0, h.at))}<mark data-on={h.i < run.done || undefined}>{flow(sourceText.slice(h.at, h.end))}</mark></span>)}
          {flow(sourceText.slice(hits.at(-1)?.end ?? 0))}
        </blockquote>
      </figure>
      <dl>
        {fields.map((f, i) => (
          <div key={i} data-state={i >= run.done ? undefined : f.label === review ? 'check' : 'ok'}>
            <dt>{f.label}</dt>
            <dd>{i < run.done && <><span>{f.value}</span>{f.label === review && <Tag is="warn">確かめる</Tag>}</>}</dd>
          </div>
        ))}
      </dl>
    </MockFrame>
  );
}
