import { useEffect, useRef, useState } from 'react';
import { ConsultLink } from './ConsultLink';
import { hasContent } from './content';
import { GROUPS, INDUSTRIES, PER_GROUP } from './data';
import { useReadAhead } from './paper/load';
import { useMapState } from './useMapState';

/** 一覧から選ぶ簡単な版（スマホと、WebGL の使えない端末）。three.js は読まない */
export function ListMap() {
  const { view, pickIndustry, pickJob, pickScreen, mark, goNext, back } = useMapState();
  /** 相談の案内を開いている行 */
  const [asked, setAsked] = useState<string | null>(null);
  const top = useRef<HTMLElement>(null);
  useReadAhead(view.at === 'sky' ? undefined : view.content.jobs);

  useEffect(() => { setAsked(null); window.scrollTo(0, 0); top.current?.focus({ preventScroll: true }); }, [view.at]);
  // 次の業務へ移ったら、上から見せる
  const visit = view.at === 'screen' ? view.visit : 0;
  useEffect(() => { window.scrollTo(0, 0); }, [visit]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') back(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [back]);

  const row = (name: string, what: 'industry' | 'job', open: (() => void) | null, sub?: string) => (
    <li key={name}>
      <button type="button" className="dxm-row" data-lit={open ? '' : undefined} aria-expanded={open ? undefined : asked === name} onClick={open ?? (() => setAsked(asked === name ? null : name))}>
        <span>{name}{sub && <small>{sub}</small>}</span>
        {open && <i aria-hidden="true">→</i>}
      </button>
      {asked === name && <ConsultLink what={what} />}
    </li>
  );

  return (
    <main className={`dxm ${view.at === 'screen' ? 'dxm-solo' : 'dxm-list'}`} data-view={view.at} ref={top} tabIndex={-1}>
      {view.at === 'screen' ? (
        <>
          <button type="button" className="dxm-btn" onClick={back}>← 業務の一覧</button>
          <view.content.Panel job={view.content.jobs[view.job]} screen={view.screen} visit={view.visit} from={view.from} start={view.start} opening={{ by: view.from || view.start ? 'screen' : 'paper' }} onScreen={pickScreen} onProgress={mark} onNext={goNext} />
        </>
      ) : view.at === 'industry' ? (
        <>
          <button type="button" className="dxm-btn" onClick={back}>← 全業種</button>
          <h1>{view.content.name}</h1>
          <p>業務を選ぶと、画面の例が開きます</p>
          <ul>{view.content.jobs.map((d, i) => row(d.name, 'job', d.screens.length ? () => pickJob(i) : null, d.sub))}</ul>
        </>
      ) : (
        <>
          <h1>中小企業<i>DX</i>マップ</h1>
          <p>業種を選ぶと、業務ごとの画面の例が見られます</p>
          {GROUPS.map((g, k) => (
            <section key={g}>
              <h2>{g}</h2>
              <ul>{INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => row(d.name, 'industry', hasContent(d.id) ? () => pickIndustry(k * PER_GROUP + j) : null))}</ul>
            </section>
          ))}
        </>
      )}
    </main>
  );
}
