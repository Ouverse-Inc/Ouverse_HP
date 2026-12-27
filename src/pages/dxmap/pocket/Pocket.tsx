import { Component, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useMotion } from '../../../motion/MotionProvider';
import { ConsultLink } from '../ConsultLink';
import { formalName, lookOf } from '../content';
import { FIRST, INDUSTRIES } from '../data';
import { Field } from '../find/Field';
import { MineHead } from '../find/MineHead';
import { Mark } from '../Mark';
import { useFind } from '../find/useFind';
import type { Gate } from '../gate';
import { trip } from '../go/trip';
import { SHELL_ID, Well, seatOf } from '../page';
import { useReadAhead } from '../paper/load';
import { Ring } from '../Ring';
import { prefetchIndustry, type MapHandle, type ScreenView } from '../useMapState';
import { heroOf } from './art';
import { Bar } from './Bar';
import { useForm, type Form } from './form';
import { Head, Industry } from './Industry';
import { SOFT, fade, flip, focusOn, iris, rise, unfold } from './moves';
import { Ball, Icon, Name } from './parts';
import { Top, type DialHandle } from './Top';
import { useSky, wrap } from './useSky';
import './pocket.css';

/** 案内を出しておく時間 */
const NOTICE_MS = 6000;
/** 画面の例を開く・閉じる・同じ段の中で移る動き（ms） */
const OPEN = { disc: 380, wait: 210, fade: 240 }, CLOSE = { disc: 340, fade: 140 }, SLIDE = 260;

/** 描き替える直前の DOM を読む。どの道から段が替わっても、前の場所と送った量が分かる */
class Before extends Component<{ step: string; read(): void }> {
  getSnapshotBeforeUpdate(was: Readonly<{ step: string; read(): void }>) { if (was.step !== this.props.step) was.read(); return null; }
  componentDidUpdate() { /* getSnapshotBeforeUpdate と組で要る */ }
  render() { return null; }
}
/** 盤に出している画面の例。閉じる動きの間は残す */
interface Page { view: ScreenView | null; phase: 'open' | 'close' | '' }
/** 画面の例に使える幅の見当 */
const wellOf = (form: Form) => (form === 'wide' ? innerWidth - Math.min(640, Math.max(452, innerWidth * 0.45)) : form === 'tall' && innerWidth >= 640 ? 688 : innerWidth);

/** スマホ・タブレット・低い窓の版。入口・業種・画面の例が 1 つずつ重なり、「戻る」で 1 段ずつ上がる。
    3D は後から足す飾りで、使えない端末でも、絵のまま最後まで使える */
export function Pocket({ map, gate }: { map: MapHandle; /** HTML に書き込むときは無い */ gate?: Gate }) {
  const { view, list, notice, styles, arriving, bound, pickIndustry, pickJob, pickStyle, pickScreen, openScreen, showList, mark, goNext, back, hush } = map;
  const { prefersStill: calm } = useMotion(), form = useForm(), wide = form === 'wide';
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), near = useRef<HTMLElement>(null), dial = useRef<DialHandle>(null), enter = useRef<HTMLButtonElement>(null), inBox = useRef<HTMLElement>(null), pane = useRef<HTMLElement>(null), scroll = useRef<HTMLDivElement>(null), side = useRef<HTMLElement>(null), field = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => { document.getElementById(SHELL_ID)?.remove(); }, []);

  /* ---- 今いる段 ---- */
  const open = view.at === 'screen' ? view : null, content = list || view.at === 'sky' ? null : view.content;
  const [page, setPage] = useState<Page>({ view: open, phase: '' }), [wait, setWait] = useState(arriving), seat = bound && seatOf(bound, wide), ahead = seat && bound.index >= 0 ? bound.index : -1;
  if (wait && !bound) setWait(false);
  if (open && page.view !== open) setPage({ view: open, phase: page.view && page.phase !== 'close' || calm || wait ? '' : 'open' });
  if (!open && page.view && page.phase !== 'close') setPage({ view: calm ? null : page.view, phase: calm ? '' : 'close' });
  /** 画面の例の下にある段 */
  const under = list ? `list.${list.at}` : content ? `industry.${content.index}` : 'sky';
  /** 画面の例が、下の段を隠し終えている。横の形では左の並びを残すので、隠さない */
  const settled = !!page.view && !page.phase && !wide, place = settled ? 'screen' : under;
  /** 閉じる動きの間も残す、最後の業種 */
  const [last, setLast] = useState(content);
  if (content && content !== last) setLast(content);

  /* ---- 手前の業種と 3D ---- */
  const at = useRef(content?.index ?? (seat?.at === 'industry' && ahead >= 0 ? ahead : FIRST)), [shown, setShown] = useState(at.current), turned = useRef({ shown, by: 1, position: shown });
  const inside = !!content, seen = !wait && !settled && !(wide && page.view && !page.phase) && (wide || under === 'sky' || inside);
  const name = useCallback((i: number, by: number) => { if (turned.current.shown === i) return; turned.current.shown = i; turned.current.by = by; setShown(i); }, []);
  const { sky, live, layout, show } = useSky({ gate, root, stage, canvas, form, calm, inside, seen, at, onMove: (p) => { dial.current?.put(p); if (!inside) name(wrap(p), Math.sign(p - turned.current.position)); turned.current.position = p; } });
  // React が始まる前に押された業種へ入る
  useEffect(() => { if (!gate || gate.pick < 0) return; pickIndustry(gate.pick); gate.pick = -1; }, [gate, pickIndustry]);
  // 読み終える前に入口を離れたら、輪をやめる
  useEffect(() => { if (under !== 'sky') gate?.leave(); }, [gate, under]);
  /** i 番を手前へ。3D が無ければ、絵を替える */
  const turn = useCallback((to: number, jump = false) => {
    const i = wrap(to), by = wrap(i - at.current + 12) - 12;
    at.current = i;
    prefetchIndustry(i)?.catch(() => { /* 押したときにもう一度読む */ });
    if (sky.current) { sky.current.to(i, jump); if (!jump) return; }
    dial.current?.put(i);
    turned.current.position = i;
    name(i, Math.sign(by));
  }, [sky, name]);
  // 業種名は、進む側から入る
  useLayoutEffect(() => { if (!calm && under === 'sky') root.current!.querySelector('.pk-who h2')!.animate([{ transform: `translateX(${turned.current.by * 14}px)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: SOFT }); }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  /** 手前の球の絵。3D が出ている間は替えない。業種の段では、その業種の絵が届くまで、空のガラス（-1）を出す */
  const hero = content?.index ?? shown, [picture, setPicture] = useState(seat?.at === 'industry' ? -1 : hero), glass = (inside || seat?.at === 'industry') && picture !== hero ? -1 : picture;
  useEffect(() => {
    if (live || hero === picture) return;
    let off = false;
    const image = new Image(), done = () => { if (off) return; setPicture(hero); if (!calm && !inside) near.current!.animate([{ transform: `translateX(${turned.current.by * 26}px)`, opacity: 0.1 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: SOFT }); };
    image.src = heroOf(hero);
    image.decode().then(done, done);
    return () => { off = true; };
  }, [hero, picture, live, calm, inside]);
  // 手前の業種の中身を、手が空いたときに読んでおく
  // 輪を見せている間は、入口に要る物だけを読む
  const begun = live || gate?.enter !== 'ring';
  useEffect(() => { if (!begun) return; const t = window.setTimeout(() => { prefetchIndustry(at.current)?.catch(() => { /* 押したときにもう一度読む */ }); }, 2500); return () => clearTimeout(t); }, [begun]);

  /* ---- 探す・うちもこれ ---- */
  const { kit, chosen, text, answer, said, say, search, undo, take, show: showing, openShow, endShow } = useFind(map, view.at !== 'sky');
  /** 押したその場で欄を出し、焦点を移す（後からでは、iPhone の鍵盤が出ない） */
  const find = useCallback(() => { flushSync(() => search('')); field.current?.focus({ preventScroll: true }); }, [search]);
  useReadAhead(open?.content.jobs);

  /* ---- 段の移り変わり ---- */
  /** 動きが終わった。React は page を同じ中身の別の物に作り直すことがあるので、物でなく中身で比べる */
  const settle = (was: Page, next: Page) => setPage((now) => (now.view === was.view && now.phase === was.phase ? next : now));
  const step = `${under} ${page.phase} ${page.view?.visit ?? ''} ${form}`;
  /** 描き替える前の、題・手前の球・送った量 */
  const was = useRef<{ title?: DOMRect; near?: DOMRect; pane: number }>({ pane: 0 }), scrolls = useRef(new Map<string, number>()), entered = useRef(0);
  const read = () => {
    const title = root.current!.querySelector(under === 'sky' ? '.pk-who h2' : '.pk-head h1 > span')?.getBoundingClientRect();
    was.current = { title: title?.height ? title : undefined, near: near.current!.getBoundingClientRect(), pane: wide ? scroll.current?.scrollTop ?? 0 : scrollY };
    scrolls.current.set(place, scrollY);
  };
  /** 押した部品。画面の例は、ここから丸く開く */
  const pressed = useRef<DOMRect | null>(null);
  /** 閉じる動き。終わった後も透明のまま残るので、閉じる途中で開き直したら外す */
  const fading = useRef<Animation | null>(null);
  const before = useRef({ under: 'sky', place: 'sky', visit: 0, job: -1, address: '', first: true });

  useLayoutEffect(() => {
    const p = before.current, from = p.under, main = root.current!, jump = calm || p.first && arriving, deep = (s: string) => (s === 'sky' ? 0 : s === 'screen' ? 2 : 1), one = <T extends HTMLElement>(q: string) => main.querySelector<T>(q);
    const visit = page.view?.visit ?? 0, info = open && open.content.jobs[open.job].screens[open.screen];
    before.current = { under, place, visit, job: page.view?.job ?? p.job, address: info?.address ?? p.address, first: p.first && under === 'sky' && !page.view };
    if (place !== p.place) {
      const y = deep(place) < deep(p.place) ? scrolls.current.get(place) ?? 0 : 0;
      scrollTo(0, place === 'sky' && y < innerHeight * 0.6 ? 0 : y);
    }
    if (under !== from) {
      const i = content?.index;
      if (i !== undefined) {
        const enter = from === 'sky' && !jump && was.current.title && !page.view, k = entered.current++ ? 0.7 : 1;
        if (at.current !== i || !sky.current) turn(i, true);
        layout();
        sky.current?.open(!enter);
        // 盤を彫り終えるのを待っていた 3D は、すぐに出て、自分で動く。絵の球も飛ばすと、球が 2 つに見える
        if (enter && !live) { if (sky.current?.begun) near.current!.animate({ opacity: [0, 0] }, 620); else flip(near.current!, was.current.near!, 620 * k); }
        if (!jump && !page.view) {
          unfold(inBox.current!, form, k);
          stage.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 560 * k, pseudoElement: '::after' });
          if (enter) flip(one('.pk-head h1 > span')!, was.current.title!, 620 * k);
        }
        if (!page.view) focusOn(one('.pk-head h1'));
      } else if (from.startsWith('industry')) {
        turn(Number(from.slice(9)), true);
        layout();
        sky.current?.close(jump || under !== 'sky');
        if (!jump && under === 'sky' && scrollY < 10) {
          if (!live) flip(near.current!, was.current.near!, 460);
          if (was.current.title) flip(one('.pk-who h2')!, was.current.title, 460);
          for (const q of ['.pk-ttl', '.pk-act', '.pk-dial']) fade(one(q), 180, 320);
          for (const q of ['.pk-who b', '.pk-step[data-to=back]', '.pk-step[data-to=next]']) fade(one(q), 430, 160);
        }
      }
      if (under === 'sky') focusOn(from.startsWith('list') ? one('.pk-find') : scrollY > 10 ? one(`.pk-orb[data-i='${at.current}']`) : enter.current);
      if (list && !page.view) { if (list.at === 'find') field.current?.focus({ preventScroll: true }); else focusOn(side.current); if (!jump) rise(side.current, 0); }
    }
    show();
    /* 画面の例 */
    /** 押した業務か、一覧の行。閉じるときは、ここへ縮む */
    const row = () => one(list ? `[data-hit='${before.current.address}']` : `.pk-row[data-job-at='${before.current.job}']`), sheet = pane.current;
    if (!sheet || !page.view) { if (p.visit && calm && under !== 'sky') focusOn(row()); return; }
    const title = one('.pk-job h1'), area = sheet.getBoundingClientRect();
    if (page.phase === 'close') {
      scroll.current!.scrollTop = was.current.pane;
      const to = row();
      focusOn(to);
      const a = fading.current = sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE.fade, fill: 'forwards' }), end = () => settle(page, { view: null, phase: '' });
      a.finished.then(end, end);
      iris(main, area, (to?.querySelector('.pk-ball') ?? to)?.getBoundingClientRect() ?? null, CLOSE.disc, false);
      return;
    }
    fading.current?.cancel();
    fading.current = null;
    if (visit === p.visit) return;
    if (wide) scroll.current!.scrollTop = 0; else if (!page.phase) scrollTo(0, 0);
    focusOn(title);
    if (page.phase === 'open') {
      const from = pressed.current;
      pressed.current = null;
      const off = iris(main, area, from, OPEN.disc, true), a = sheet.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: OPEN.fade, delay: OPEN.wait, easing: SOFT, fill: 'backwards' });
      const end = () => { off(); settle(page, { ...page, phase: '' }); };
      a.finished.then(end, end);
    } else if (!jump && p.visit) sheet.animate([{ transform: 'translateX(28px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: SLIDE, easing: SOFT });
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  // 書体が届くと、文の高さが変わる
  useEffect(() => { const box = inBox.current; if (!box) return; const o = new ResizeObserver(layout); for (const q of ['.pk-head', '.pk-com']) o.observe(box.querySelector(q)!); return () => o.disconnect(); }, [last, layout]);
  useLayoutEffect(layout, [form, layout]);

  // ページの送りは、段ごとに自分で覚える
  useEffect(() => { const kept = history.scrollRestoration; history.scrollRestoration = 'manual'; return () => { history.scrollRestoration = kept; }; }, []);
  useEffect(() => { const on = () => root.current?.toggleAttribute('data-scrolled', scrollY > 6); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on); }, []);
  const finding = list?.at === 'find' && !open;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') back();
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if (e.key === 'k') { e.preventDefault(); if (finding) field.current!.focus(); else find(); }
      if (e.key === 'z' && !(e.target as Element).closest('input, textarea') && trip.canUndo()) { e.preventDefault(); undo(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [back, find, undo, finding]);
  useEffect(() => { if (!notice) return; const t = window.setTimeout(hush, NOTICE_MS); return () => clearTimeout(t); }, [notice, hush]);

  const look = useMemo(() => last && lookOf(last, styles[last.index] ?? 0), [last, styles]);
  const shownView = page.view, info = shownView?.content.jobs[shownView.job].screens[shownView.screen], kin = info && kit?.kinOf(info.address), paneLook = shownView && lookOf(shownView.content, styles[shownView.content.index] ?? 0);
  const openJob = (job: number, screen: string | undefined, from: Element) => { pressed.current = from.getBoundingClientRect(); pickJob(job, screen); };
  /** 前後の業務 */
  const beside = shownView && !list ? ([-1, 1] as const).map((by) => { const { jobs } = shownView.content; for (let i = shownView.job + by; i >= 0 && i < jobs.length; i += by) if (jobs[i].screens.length) return i; return -1; }) : null;
  const key = bound?.key ?? (open ? (list ? 'listed' : 'screen') : list?.at ?? (content ? 'industry' : undefined)), draft = !gate;

  return (
    <main className="dxm dxm-pocket" data-form={form} data-view={bound ? bound.list ?? bound.at : list?.at ?? view.at} data-at={seat ? seat.at : settled ? 'screen' : list ? 'list' : view.at === 'sky' ? 'sky' : 'industry'} data-open={open ? '' : undefined} data-live={live || undefined} data-wait={seat?.at === 'industry' || undefined} ref={root}>
      <Before step={step} read={read} />
      <div className="pk-stage" aria-hidden="true" ref={stage}>
        <canvas key={String(calm)} ref={canvas} />
        <Ring which="palm" />
        <i className="pk-far" /><i className="pk-near" ref={near} style={{ backgroundImage: `url(${heroOf(glass)})` }}>{INDUSTRIES[glass]?.dev && <Mark />}</i><i className="pk-bend" />
        {/* 球の印。3D が、球に付けて動かす */}
        <div className="pk-marks">{INDUSTRIES.map((d, i) => d.dev && <span key={d.id} data-i={i} className="dxm-mark" aria-hidden="true" />)}</div>
      </div>
      <i className="pk-spot" /><i className="pk-spot" data-in />
      <Bar at={draft ? ['industry', 'screen', 'listed', 'mine', 'find', 'same'] : key ? [key] : []} name={open?.content.name} onBack={back} chosen={list?.at === 'mine' && !open ? 0 : chosen.length} onChosen={() => showList({ at: 'mine' })} onFind={open || finding || seat?.at === 'screen' || seat?.head === 'find' ? undefined : find} />
      <Top shown={shown} hidden={settled || (seat ? !(wide && seat.at === 'list') : under !== 'sky' && !(wide && list))} hover={wide && under === 'sky'} sky={sky} stage={stage} near={near} at={at} dial={dial} enter={enter} onTurn={turn} onEnter={pickIndustry} onFind={find} />
      {/* 直に着いた人に、中身を読む前に出す見出し。HTML に書き込むときは全部を入れ、shell.tsx が 1 つだけ残して、業種の名前を入れる */}
      {(draft || seat?.head === 'industry' && ahead >= 0) && <section className="pk-in" data-for="industry"><Head index={Math.max(0, ahead)} name={formalName(Math.max(0, ahead))} dev={draft || undefined} /></section>}
      {(draft || seat?.at === 'screen') && <section className="pk-pane" data-for="screen listed"><div className="pk-scroll"><header className="pk-job"><i className="pk-ball" style={{ visibility: 'hidden' }} /><div><small>{ahead >= 0 && <Name>{INDUSTRIES[ahead].name}</Name>}</small><h1>{'\u00a0'}</h1></div></header></div></section>}
      {(draft || seat?.head === 'mine') && <section className="pk-side" data-for="mine"><MineHead /></section>}
      {last && look && <Industry key={last.index} content={last} look={look} no={styles[last.index] ?? 0} current={open && !list ? open.job : -1} hidden={settled || !inside} box={inBox} onStyle={pickStyle} onOpen={openJob} onIndustry={pickIndustry} />}
      {list && (
        <section className="pk-side" ref={side} tabIndex={-1} aria-label="画面の例の一覧" hidden={settled} onClickCapture={(e) => { const hit = (e.target as Element).closest('.dxm-hit'); if (hit) pressed.current = hit.getBoundingClientRect(); }}>
          {list.at === 'find' && <Field text={text} input={field} onEnter={() => { /* もう探す場面にいる */ }} onSearch={search} onDraft={(t) => { if (t && kit?.finder.search(t)?.hits.length) search(t); }} onDown={() => side.current!.querySelector<HTMLElement>('[data-hit]')?.focus()} />}
          {!kit && list.at === 'mine' && <MineHead />}
          {kit && <kit.Lists still={arriving && list.at === 'mine'} list={list} answer={answer} open={wide && open && info ? info.address : null} onOpen={openScreen} onSearch={search} onIndustry={pickIndustry} onPoint={() => { /* 球は回さない */ }} onUp={() => field.current?.focus()} say={say} onShow={wide ? openShow : undefined} />}
        </section>
      )}
      {shownView && info && paneLook && (
        <section className="pk-pane" data-over={page.phase || undefined} ref={pane} aria-label={`${paneLook.names[shownView.job]}の画面の例`}>
          <div className="pk-scroll" ref={scroll}>
            <header className="pk-job">
              <Ball kind={info.model} />
              <div><small>{shownView.content.index < 0 ? shownView.content.name : <Name>{shownView.content.name}</Name>}</small><h1 tabIndex={-1}>{paneLook.names[shownView.job]}</h1></div>
              {!list && <span>業務 <b>{shownView.job + 1}/{shownView.content.jobs.length}</b></span>}
              {wide && <button type="button" className="pk-shut" aria-label="閉じる" onClick={back}><Icon is="shut" /></button>}
            </header>
            <Well.Provider value={wellOf(form)}>
              <shownView.content.Panel job={shownView.content.jobs[shownView.job]} screen={shownView.screen} visit={shownView.visit} from={shownView.from} start={shownView.start} opening={{ by: list || shownView.from || shownView.start ? 'screen' : 'turn' }} lead onScreen={pickScreen} onProgress={mark} onNext={goNext}
                taken={chosen.includes(info.address)} onTake={() => take(info)} kin={list?.at === 'same' ? 0 : kin?.count} onKin={() => { if (kin) showList({ at: 'same', kind: kin.kind }); }} />
            </Well.Provider>
            {beside && <nav className="pk-beside" aria-label="前後の業務">{beside.map((i, k) => (i < 0 ? <span key={k} /> : <button key={k} type="button" onClick={() => pickJob(i)}>{!k && <Icon is="back" />}<span><small>{k ? '次の業務' : '前の業務'}</small>{paneLook.names[i]}</span>{!!k && <Icon is="next" />}</button>))}</nav>}
          </div>
        </section>
      )}
      {kit && <kit.Note said={said} onUndo={undo} />}
      {showing && <showing.default list={chosen} onEnd={endShow} />}
      {notice && <div className="pk-notice" role="status"><span>{INDUSTRIES.some((d) => d.name === notice.name) ? <Name>{notice.name}</Name> : notice.name}</span><ConsultLink what={notice.what} /></div>}
    </main>
  );
}
