import { Row, Sign, Val, cls, pair } from '../parts';
import { flow } from '../text';
import type { KindProps, MockData, SignKind } from '../types';

const WAVE = [3, 7, 12, 20, 14, 26, 34, 22, 30, 40, 28, 18, 32, 24, 12, 20, 36, 30, 16, 24, 38, 26, 14, 22, 30, 18, 10, 16, 8, 4];
const SOURCES: Record<MockData['capture']['source'], string> = {
  写真: 'M2.5 5h2.7l1.2-1.8h3.2L10.8 5h2.7v8h-11zM10.4 8.8a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 0 1 4.8 0z',
  音声: 'M8 2.2a2 2 0 0 1 2 2v3.6a2 2 0 0 1-4 0V4.2a2 2 0 0 1 2-2zM3.8 7.6a4.2 4.2 0 0 0 8.4 0M8 11.8V14',
  手書き: 'm2.8 13.2.8-3L11 2.8 13.2 5l-7.4 7.4z',
  FAX: 'M4.5 6V2.5h7V6M3 6h10v7H3zM5.5 9h5',
  メール: 'M2 3.8h12v8.4H2zM2.2 4.2 8 9l5.8-4.8',
};
const CHECKS = { todo: ['ng', '確かめる'], wait: ['wait', '返事待ち'], ok: ['ok', '確かめた'] } as const satisfies Record<string, readonly [SignKind, string]>;

/** 写真や声から読み取った中身。あやしい欄だけ、人が確かめる */
export function Capture({ b, a, d }: KindProps<'capture'>) {
  const cur = d ? a : b, voice = cur.source === '音声', check = (d && a.checked) || 'todo', [sign, word] = CHECKS[check];
  return (
    <div className="k-cap">
      <div className={cls('src', voice && 'vo', d && b.sourceText !== a.sourceText && 'hit')} data-r>
        <p className="h" data-f="元"><svg viewBox="0 0 16 16" aria-hidden="true"><path d={SOURCES[cur.source]} /></svg>{cur.source}</p>
        {voice && <svg className="wv" data-fs="波" viewBox="0 0 150 44" preserveAspectRatio="none" aria-hidden="true">{WAVE.map((h, i) => <rect key={i} x={i * 5 + 1.4} y={22 - h / 2} width="2.2" height={h} />)}</svg>}
        <blockquote data-f="文">{flow(cur.sourceText)}</blockquote>
      </div>
      <div className="fl">
        {pair(b.fields, a.fields, (f) => f.label, d).map((r) => {
          const review = r.it.label === b.review;
          return (
            <Row key={r.k} r={r} className={review && check === 'todo' ? 'x' : ''}>
              <span className="nm" data-f={`名${r.k}`}>{r.it.label}</span>
              <Val k={`値${r.k}`} was={r.b?.value} now={r.a?.value} d={d} />
              {review ? <span className={cls('mk', check === 'todo' ? 'warn' : 'i2')} data-f={`印${r.k}`}><Sign is={sign} />{word}</span> : <span />}
            </Row>
          );
        })}
      </div>
    </div>
  );
}
