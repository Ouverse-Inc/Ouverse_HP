import { useEffect, useRef, useState } from 'react';
import { ConsultLink } from './ConsultLink';
import { hasContent } from './content';
import { GROUPS, INDUSTRIES, PER_GROUP } from './data';
import { Field } from './find/Field';
import { useFind } from './find/useFind';
import { WIDE } from './page';
import { useReadAhead } from './paper/load';
import { useMapState } from './useMapState';

/** 一覧から選ぶ簡単な版（スマホと、WebGL の使えない端末）。three.js は読まない */
export function ListMap() {
  const { view, list, pickIndustry, pickJob, pickScreen, openScreen, showList, mark, goNext, back } = useMapState();
  const { kit, chosen, text, answer, said, say, search, undo, take, show, openShow, endShow } = useFind(list, showList, view.at === 'screen');
  /** 相談の案内を開いている行 */
  const [asked, setAsked] = useState<string | null>(null);
  const top = useRef<HTMLElement>(null), field = useRef<HTMLInputElement>(null);
  useReadAhead(view.at === 'sky' ? undefined : view.content.jobs);

  // 言葉を打っている間は、欄から動かさない
  const visit = view.at === 'screen' ? view.visit : 0;
  useEffect(() => { setAsked(null); window.scrollTo(0, 0); if (document.activeElement !== field.current) top.current?.focus({ preventScroll: true }); }, [view.at, list?.at, visit]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.isComposing) back(); };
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
  const open = view.at === 'screen' ? view : null, info = open?.content.jobs[open.job].screens[open.screen], kin = info && kit?.kinOf(info.address);
  const seek = <Field text={text} input={field} onEnter={() => { if (list?.at !== 'find') search(''); }} onSearch={search} onDraft={(t) => { if (t && kit?.finder.search(t)?.hits.length) search(t); }} onDown={() => top.current!.querySelector<HTMLElement>('[data-hit]')?.focus()} />;
  const finding = list?.at === 'find' && !open, lists = kit && list && <kit.Lists list={list} answer={answer} open={null} onOpen={openScreen} onSearch={search} onIndustry={pickIndustry} onPoint={() => { /* 3D が無い */ }} onUp={() => field.current?.focus()} say={say} onShow={matchMedia(WIDE).matches ? openShow : undefined} />;
  /** 上の 1 行。戻ると、選んだ画面の並び */
  const bar = (to: string) => (
    <div className="dxm-bar">
      <button type="button" className="dxm-btn" onClick={back}>← {to}</button>
      {chosen.length > 0 && list?.at !== 'mine' && <button type="button" className="dxm-btn" onClick={() => showList({ at: 'mine' })}>うちもこれ {chosen.length}</button>}
    </div>
  );

  return (
    <main className={`dxm ${open ? 'dxm-solo' : 'dxm-list'}`} data-view={list?.at ?? view.at} data-open={open ? '' : undefined} ref={top} tabIndex={-1}>
      {open && info ? (
        <>
          {bar(list ? '一覧' : '業務の一覧')}
          {list?.at === 'same' && kit && <div className="dxm-side"><kit.Lists list={list} answer={null} open={info.address} onOpen={openScreen} onSearch={search} onIndustry={pickIndustry} onPoint={() => { /* 3D が無い */ }} onUp={() => { /* 欄が無い */ }} say={say} /></div>}
          <open.content.Panel job={open.content.jobs[open.job]} screen={open.screen} visit={open.visit} from={open.from} start={open.start} opening={{ by: list || open.from || open.start ? 'screen' : 'paper' }} onScreen={pickScreen} onProgress={mark} onNext={goNext}
            taken={chosen.includes(info.address)} onTake={() => take(info)} kin={list?.at === 'same' ? 0 : kin?.count} onKin={() => { if (kin) showList({ at: 'same', kind: kin.kind }); }} />
        </>
      ) : list && !finding ? (
        <>
          {bar('戻る')}
          {lists}
        </>
      ) : view.at === 'industry' && !finding ? (
        <>
          {bar('全業種')}
          <h1>{view.content.name}</h1>
          <p>業務を選ぶと、画面の例が開きます</p>
          <ul>{view.content.jobs.map((d, i) => row(d.name, 'job', d.screens.length ? () => pickJob(i) : null, d.pain ?? d.sub))}</ul>
        </>
      ) : (
        <>
          {/* 探す欄は、入口と探す場面で同じ物を使い続ける（作り直すと、打ち始めた所で焦点が外れる） */}
          {finding ? bar('戻る') : <div className="dxm-list__top"><h1>中小企業<i>DX</i>マップ</h1><p>業種を選ぶと、業務ごとの画面の例が見られます</p></div>}
          {seek}
          {finding ? lists : <>
            {chosen.length > 0 && <button type="button" className="dxm-btn" onClick={() => showList({ at: 'mine' })}>うちもこれ {chosen.length}</button>}
            {GROUPS.map((g, k) => (
              <section key={g}>
                <h2>{g}</h2>
                <ul>{INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => row(d.name, 'industry', hasContent(d.id) ? () => pickIndustry(k * PER_GROUP + j) : null))}</ul>
              </section>
            ))}
          </>}
        </>
      )}
      {kit && <kit.Note said={said} onUndo={undo} />}
      {show && <show.default list={chosen} onEnd={endShow} />}
    </main>
  );
}
