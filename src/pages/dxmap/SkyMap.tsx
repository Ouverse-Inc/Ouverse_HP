import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as KeyboardEventOf } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../components/layout/nav';
import { Logo } from '../../components/ui/Logo';
import { useMotion } from '../../motion/MotionProvider';
import type { Engine } from '../../three/dxmap/engine';
import { SLOTS } from '../../three/dxmap/placement';
import { ConsultLink } from './ConsultLink';
import { JOB_KINDS, findScreen, formalName, industryOf, jobAt, lookOf, nextJob, type IndustryContent, type Job, type Look, type Progress } from './content';
import { GROUPS, INDUSTRIES, PER_GROUP, numberOf } from './data';
import { Field } from './find/Field';
import { MineHead } from './find/MineHead';
import { useFind } from './find/useFind';
import type { Gate } from './gate';
import { trip } from './go/trip';
import { JobRail, type RailHandle } from './JobRail';
import type { Route } from './paper/flight';
import { SHELL_ID } from './page';
import { Legend, Tag, spoken } from './Mark';
import { Ring } from './Ring';
import { readAhead, useReadAhead } from './paper/load';
import { industryModels, jobModel, loadEngine } from './loadEngine';
import { createSound, type Sound } from './sound';
import { prefetchIndustry, type MapHandle, type ScreenView, type View } from './useMapState';
import type { Opening } from './paper/Duo';
import './sky-map.css';

/** 案内を出しておく時間 */
const NOTICE_MS = 6000;
/** 業務の名前を出す側（src/three/dxmap/placement.ts の jobPlace と同じ）。under は、名前は球の上、札は球の下 */
const JOB_SIDE = ['below', 'below', 'below', 'below', 'below', 'left', 'left', 'left', 'right', 'under', 'under', 'under', 'under', 'above', 'above', 'above', 'under'];
/** 触れた札を出す所（industry/industry.css）。自分の名前と、ほかの業務の名前を隠さない所を、業務ごとに決めてある */
const TIP_AT = ['below-end', 'side-up', 'over', 'side', 'below', 'over-ball', 'left-end', 'over-end', 'right', 'under-start', 'under', 'under', 'under', 'above', 'above-start', 'above-start', 'under'];
/** 3D の読み込みがこの時間進まなければ、一覧の版に切り替える */
const GIVE_UP_MS = 15000;

const ICONS = {
  soundOff: 'M2.5 7v4h2.8L9 14.2V3.8L5.3 7zM12 6.6l4 4.8M16 6.6l-4 4.8',
  soundOn: 'M2.5 7v4h2.8L9 14.2V3.8L5.3 7zM11.6 6.4a4 4 0 0 1 0 5.2M13.8 4.4a7 7 0 0 1 0 9.2',
  pause: 'M6 4v10M12 4v10',
  play: 'M5.5 3.8v10.4L14 9z',
  find: 'M8 13.2A5.2 5.2 0 1 0 8 2.8a5.2 5.2 0 0 0 0 10.4zM11.8 11.8l3.6 3.6',
};
const FLAG = 'M4 14V2.4M4 3h8.2L9.8 5.9l2.4 2.9H4';
/** 題字。字の前の間（em）を 1 字ずつ決めてある。DX は横に広い Archivo で、上端をマの横棒、下端を企の下の棒にそろえる */
const TITLE: readonly (readonly [letter: string, before: number])[] = [['中', 0], ['小', -0.021], ['企', -0.04], ['業', 0.015], ['D', 0], ['X', -0.063], ['マ', -0.07], ['ッ', -0.118], ['プ', -0.133]];
function Title() {
  return (
    <h1 className="dxm-title dxm-io" data-in="sky find" aria-label="中小企業DXマップ">
      {TITLE.map(([letter, before]) => <span key={letter} aria-hidden="true" data-latin={/[A-Z]/.test(letter) || undefined} style={before ? { marginLeft: `${before}em` } : undefined}>{letter}</span>)}
    </h1>
  );
}

/** 業務の球に入れる模型。画面の無い業務は null */
const modelsOf = (jobs: readonly Job[]) => jobs.map((j) => (j.screens.length ? jobModel(j.screens[0].model) : null));

/** when: HTML に書き込む絵で、残す場面（shell.tsx） */
function RoundButton({ icon, label, pressed, when, onClick }: { icon: keyof typeof ICONS; label: string; pressed?: boolean; when?: string; onClick(): void }) {
  return (
    <button type="button" className="dxm-round" data-for={when} aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>
      <svg viewBox="0 0 18 18" aria-hidden="true"><path d={ICONS[icon]} /></svg>
    </button>
  );
}

/** gate: HTML に書き込むときは無い */
export function SkyMap({ map, gate, onUnavailable }: { map: MapHandle; gate?: Gate; onUnavailable(): void }) {
  useLayoutEffect(() => { document.getElementById(SHELL_ID)?.remove(); }, []);
  const { prefersStill } = useMotion();
  const { view, list, scene, notice, visits, styles, money, about, linked, bound, pickIndustry: enter, pickJob, pickStyle, turnMoney, showAbout, pickScreen, openScreen, showList, mark, goNext, back, toSky, hush } = map;
  /** 開いている画面の例 */
  const open = view.at === 'screen' ? view : null;
  /** 3D の台。左に一覧を出している間は、開いている画面と別のことがある */
  const base: View['at'] = !scene ? 'sky' : scene.job < 0 ? 'industry' : 'screen';
  const [ready, setReady] = useState(false);
  /** 見せる場面。業種や画面の例へ直に着いた人には、中身を読む前から、着く先の見出しを出す */
  const where = bound ? bound.list ?? bound.at : list?.at ?? view.at, draft = !gate;
  const [loaded, setLoaded] = useState(false);
  /** 触れている業種か業務（球・名前・一覧のどれでも）。場所が変われば、触れていないことにする */
  const [touch, setTouch] = useState<{ at: typeof base; i: number }>({ at: 'sky', i: -1 });
  const active = touch.at === base ? touch.i : -1;
  const [pressed, setPressed] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  /** 左の列（探す欄と一覧） */
  const columnRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLInputElement>(null);
  const industryLabels = useRef<(HTMLButtonElement | null)[]>([]), industryMarks = useRef<(HTMLElement | null)[]>([]);
  const jobLabels = useRef<(HTMLButtonElement | null)[]>([]);
  const captions = useRef<(HTMLButtonElement | null)[]>([]);
  const aboutRef = useRef<HTMLElement>(null), aboutButton = useRef<HTMLButtonElement>(null), moneyButton = useRef<HTMLButtonElement>(null);
  const railButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const backRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const rail = useRef<RailHandle>(null);
  const engine = useRef<Engine | null>(null);
  const sound = useRef<Sound | null>(null);

  const content = scene?.content;
  const jobs = content?.jobs;
  /** 最後に入った業種。入口へ戻る動きの間も、見出しに残す */
  const [last, setLast] = useState(content);
  if (content && content !== last) setLast(content);
  const job = scene?.job ?? -1;

  const chooseJob = useCallback((i: number, screen?: string) => {
    if (!jobs?.[i].screens.length) engine.current?.knockJob(i);
    pickJob(i, screen);
  }, [jobs, pickJob]);
  const place = useRef(base);
  useLayoutEffect(() => { place.current = base; }, [base]);
  const setActive = useCallback((i: number) => { const at = place.current; setTouch((was) => ((was.at === at ? was.i : -1) === i ? was : { at, i })); }, []);
  const point = useCallback((i: number, keyboard = false) => { setActive(i); engine.current?.highlight(i, keyboard); }, [setActive]);
  const press = useCallback((i: number, down: boolean) => { setPressed(down ? i : -1); engine.current?.press(i, down); }, []);
  /** 選んだ業態での見え方 */
  const styleNo = content ? styles[content.index] ?? 0 : 0, look = useMemo(() => content && lookOf(content, styleNo), [content, styleNo]);
  /** 3D に渡した見え方。at と delays: 渡した時刻と、それぞれの業務に光が着くまでの ms */
  const [given, setGiven] = useState<{ content: IndustryContent; look: Look; at: number; delays: readonly number[] }>();
  /* 名前と左の欄は、出てくるのが 200ms 後なので、押したコマでは組まない */
  const worn = useDeferredValue(given), named = worn?.content.jobs, stage = worn?.content.stage, five = useMemo(() => jobs && content?.overview && SLOTS.map((s) => jobAt(jobs, content.overview!.money[s].job)), [content, jobs]);
  /** 問いから走る光が着くのを待つ時計。0 は走っていない */
  const asking = useRef(0);
  const stopAsk = useCallback(() => {
    if (!asking.current) return false;
    clearTimeout(asking.current);
    asking.current = 0;
    engine.current?.hush();
    point(-1);
    return true;
  }, [point]);
  /** 問いを押す。光が答えの業務へ走り、着いたらその画面が開く */
  const onAsk = (from: DOMRect) => {
    const ask = content?.overview?.ask, o = stageRef.current!.getBoundingClientRect();
    if (!ask || !jobs || asking.current) return;
    const answer = jobAt(jobs, ask.job), ms = engine.current?.ask(from.right - o.left, from.top + from.height / 2 - o.top, answer) ?? 0;
    point(answer);
    asking.current = window.setTimeout(() => { asking.current = 0; chooseJob(answer, ask.screen); }, ms);
  };
  // 光が走っている間に別の操作をしたら、問いの方をやめる
  useEffect(() => () => { stopAsk(); }, [view, list, styleNo, money, about, stopAsk]);
  // 場所がまだ変わらないうちに分かるもの: 窓の大きさ（光の道が合わなくなる）・ブラウザの「戻る」「進む」・業種を選んだとき（読み終わるまで前の業種にいる）
  useEffect(() => {
    const events = ['resize', 'popstate'] as const;
    for (const e of events) addEventListener(e, stopAsk);
    return () => { for (const e of events) removeEventListener(e, stopAsk); };
  }, [stopAsk]);
  const pickIndustry = useCallback((i: number) => { stopAsk(); enter(i); }, [stopAsk, enter]);
  // React が始まる前に押された業種へ入る
  useEffect(() => { if (!gate || gate.pick < 0) return; pickIndustry(gate.pick); gate.pick = -1; }, [gate, pickIndustry]);
  // 読み終える前に入口を離れたら、輪をやめる
  useEffect(() => { if (view.at !== 'sky') gate?.leave(); }, [gate, view.at]);
  /** 一覧: 上下で前後の業種、左右で隣の列 */
  const onRailKey = (e: KeyboardEventOf<HTMLElement>, i: number) => {
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 2 * PER_GROUP, ArrowLeft: -2 * PER_GROUP }[e.key];
    if (!step) return;
    e.preventDefault();
    railButtons.current[(i + step + INDUSTRIES.length) % INDUSTRIES.length]?.focus();
  };

  /* 盤に出す中身。閉じる動きの間は残し、次の業務へ替えるときは、前の中身が消えてから（onFaded）入れ替える */
  const [page, setPage] = useState<{ view: ScreenView | null; open: boolean; /** 紙が飛んでくる道 */ route: Route }>({ view: open, open: !!open, route: 'map' });
  const fading = !!open && loaded && page.open && !!page.view && (page.view.content !== open.content || page.view.job !== open.job);
  if (open ? page.view !== open && !fading : page.open) setPage({ view: open ?? page.view, open: !!open, route: 'map' });
  const turnPage = () => { if (open) setPage({ view: open, open: true, route: 'rail' }); };
  /* 盤の中身は細切れに描く（見え始めるのは開いて 160ms 後）。業務を替えるときは、前の中身が消えている間にすぐ入れ替える */
  const late = useDeferredValue(page), shown = late.open && page.open ? page : late;
  /** 紙は、押した業務の球から飛ぶ。一覧から開いたとき・前の業務から届いたとき・履歴から戻ったときは、画面から見せる */
  const opening: Opening = shown.view && !list && !shown.view.from && !shown.view.start
    ? { by: 'fly', route: shown.route, ball: () => { const b = engine.current?.jobBall(shown.view!.job), o = stageRef.current!.getBoundingClientRect(); return b ? { x: b.x + o.left, y: b.y + o.top, r: b.r } : null; } }
    : { by: 'screen' };
  /* 押した手ごたえと「この後」の印は、左の並びの球に付ける */
  const shownView = shown.view, coming = shownView && !list ? nextJob(shownView.content.jobs, shownView.content.jobs[shownView.job].screens[shownView.screen]) : -1;
  const onProgress = useCallback((now: Progress, delay: number, pressed: boolean) => {
    mark(now);
    if (pressed) rail.current?.press();
    rail.current?.next(now.step === 'before' ? -1 : coming, delay);
  }, [mark, coming]);
  /** 触れた業種の業務の一覧と模型を、押す前に用意しておく */
  const prepare = useCallback((i: number) => { prefetchIndustry(i)?.then(({ jobs }) => engine.current?.prepare(i, modelsOf(jobs)), () => { /* 押したときにもう一度読む */ }); }, []);
  useEffect(() => { if (base === 'sky' && active >= 0) prepare(active); }, [base, active, prepare]);
  // 触れた業務の、紙と手書きの書体を読んでおく
  useEffect(() => { const info = jobs?.[active]?.screens[0]; if (info) void readAhead([info]); }, [jobs, active]);
  useReadAhead(jobs);
  // 業務の札が画面からはみ出すときは、内側へ寄せる
  useLayoutEffect(() => {
    const tip = base === 'industry' && active >= 0 ? jobLabels.current[active]?.querySelector<HTMLElement>('.dxm-tip') : null;
    if (!tip) return;
    tip.style.translate = '';
    const { left, right } = tip.getBoundingClientRect(), edge = innerWidth - 16;
    tip.style.translate = `${Math.max(16 - left, Math.min(0, edge - right))}px`;
    // 札の下に来る名前は、触れている間だけ消す（文字の上に文字を重ねない）
    const t = tip.getBoundingClientRect(), under = jobLabels.current.filter((el, i) => { const b = el!.getBoundingClientRect(); return i !== active && b.left < t.right + 4 && b.right > t.left - 4 && b.top < t.bottom + 2 && b.bottom > t.top - 2; });
    for (const el of under) el!.dataset.under = '';
    return () => { for (const el of under) delete el!.dataset.under; };
  }, [base, active]);

  /* ---- 探す・うちもこれ・同じ仕組み ---- */
  // 一覧の塊は、3D の用意ができた後か、探す欄に触れたときに読む
  const { kit, chosen, text, answer, said, say, search, undo, take, show, openShow, endShow } = useFind(map, ready);
  useEffect(() => { engine.current?.setLit(answer && [...new Set(answer.hits.map((h) => h.industry).filter((i) => i >= 0))]); }, [loaded, answer]);
  useEffect(() => { engine.current?.setFlags(chosen.map(industryOf), jobs ? chosen.flatMap((id) => findScreen(jobs, id)?.job ?? []) : []); }, [loaded, chosen, jobs]);
  const infoOf = (v: ScreenView) => v.content.jobs[v.job].screens[v.screen], address = open && infoOf(open).address, kin = shownView && kit?.kinOf(infoOf(shownView).address);
  // 盤を開け閉めすると、探す欄は題のあった所まで上下する（置き場所は field.css）
  const slid = useRef(false);
  useLayoutEffect(() => {
    const up = list?.at === 'find' && !!open, was = slid.current;
    slid.current = up;
    if (up !== was && list?.at === 'find' && !prefersStill) columnRef.current!.animate([{ transform: `translateY(calc(var(--u) * ${up ? 100 : -100}))` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.32, 0, .1, 1)' });
  }, [list?.at, open, prefersStill]);

  // エンジンから呼ばれる最新の関数（エンジンは作り直さない）
  const handlers = useRef({ pickIndustry, chooseJob, back, onUnavailable, turnPage });
  useEffect(() => { handlers.current = { pickIndustry, chooseJob, back, onUnavailable, turnPage }; });

  const { inside } = map;
  useEffect(() => {
    if (!gate) return;
    let cancelled = false, made: Engine | null = null;
    const snd = sound.current = createSound();
    // 盤をやめてから替わる（手のひらの版が、盤を待たずに絵を出す）
    const giveUp = () => { if (cancelled) return; gate.fail(); handlers.current.onUnavailable(); };
    let timer = 0, started = false;
    // 業種を早く選ぶと、模型がそろう前に始まる。その後に届いた模型で、見切りの時計を掛け直さない
    const wait = () => { clearTimeout(timer); if (!started) timer = window.setTimeout(giveUp, GIVE_UP_MS); };
    wait();
    gate.solid.then(loadEngine).then(({ createEngine }) => {
      if (cancelled) return;
      made = createEngine({
        stage: stageRef.current!, list: railRef.current!, head: headRef.current!, column: columnRef.current!, ring: ringRef.current!, panel: panelRef.current!, side: sideRef.current!, calm: prefersStill,
        industries: INDUSTRIES.map((d, i) => ({ id: d.id, ...industryModels(d.id), label: industryLabels.current[i]!, mark: industryMarks.current[i] ?? null })),
        jobs: JOB_KINDS.map((kind, i) => ({ kind, label: jobLabels.current[i]! })),
        captions: captions.current as HTMLElement[],
        onPick: (i) => handlers.current.pickIndustry(i),
        onPickJob: (i) => handlers.current.chooseJob(i),
        onHover: setActive,
        onAway: () => handlers.current.back(),
        onFaded: () => handlers.current.turnPage(),
        read: gate.read, slow: gate.slow, cut: gate.cut, first: gate.enter === 'ring' ? 'wave' : inside ? 'inside' : 'still',
        onProgress: wait,
        onReady: () => { started = true; clearTimeout(timer); void gate.open(() => { if (!cancelled) setReady(true); }).then(() => { if (!cancelled) made!.arrive(); }); },
        onFront: gate.front,
        onLost: giveUp,
        onWave: snd.wave,
        onHush: snd.hush,
      });
      if (!made) { giveUp(); return; }
      engine.current = made;
      gate.coded();
      wait();
      setLoaded(true);
    }).catch(giveUp);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      made?.dispose();
      engine.current = null;
      snd.close();
      setReady(false);
      setLoaded(false);
    };
  }, [prefersStill, gate, inside]);

  /** 左に一覧を出したまま開いている画面の、開いた回 */
  const visit = list && open ? open.visit : undefined;
  const models = useMemo(() => jobs && modelsOf(jobs), [jobs]);
  const industry = content?.index ?? -1;
  // 見出しの出し入れ（CSS）と同じコマで始める
  useLayoutEffect(() => { engine.current?.setBeside(about); }, [loaded, about]);
  useLayoutEffect(() => {
    if (!loaded) return;
    engine.current?.setView(!models ? { at: 'sky', page: visit } : job >= 0 ? { at: 'screen', industry, jobs: models, job, page: visit } : { at: 'industry', industry, jobs: models });
  }, [loaded, industry, models, job, visit, list?.at]);
  useLayoutEffect(() => { if (fading) engine.current?.turn(); }, [fading, open]);
  useLayoutEffect(() => { if (content && look) setGiven({ content, look, at: performance.now(), delays: engine.current?.setLens(look.lit) ?? [] }); }, [loaded, content, look]);
  useLayoutEffect(() => { engine.current?.setMoney(money && five ? five : null); }, [loaded, money, five]);
  useLayoutEffect(() => { engine.current?.relabel(); }, [loaded, worn]);
  /** 業態もお金の流れも見ていない人への、下の案内。画面を一度開いた人には出さない */
  const hint = !visits && !styleNo && !money && !about;
  useLayoutEffect(() => { engine.current?.setWalls(); }, [loaded, worn, hint]);
  useEffect(() => { engine.current?.setPaused(paused || !!show); }, [loaded, paused, show]);

  // フォーカスは、開いた所へ移し、戻ったら元の所へ返す。相手が見えて受け取れるようになるまで待つ
  const now = { at: view.at, list: list?.at, job, industry, address, about, money }, before = useRef(now), latest = useRef(now);
  useEffect(() => { latest.current = now; });
  useEffect(() => {
    const prev = before.current, { at, list, address, about, money } = before.current = latest.current;
    // 一覧の行から画面を開いたときは、続けて ↑↓ で選べるように、行に置いたままにする
    if (prev.at === at && prev.list === list && prev.about === about) {
      // お金の流れをやめると、焦点のあった説明が消える
      if (prev.money && !money && at === 'industry' && captions.current.includes(document.activeElement as HTMLButtonElement)) moneyButton.current?.focus({ preventScroll: true });
      return;
    }
    // 住所から業種へ直に着いたときは、動かさない（枠を出さない）
    if (linked && at === 'industry' && prev.at === 'sky' && document.activeElement === document.body) return;
    const alone = at === 'screen' && !list;
    if (at === 'screen' && !alone && prev.list === list) return;
    const hit = (q: string) => columnRef.current?.querySelector<HTMLElement>(q), panel = (q: string) => panelRef.current?.querySelector<HTMLElement>(q);
    const target = () => {
      if (alone) return panel(prev.list === 'same' && list !== 'same' ? '.dxm-kin' : '.dxm-close');
      if (list === 'find') return (prev.at === 'screen' && prev.address && hit(`[data-hit='${prev.address}']`)) || fieldRef.current;
      if (list) return hit(`[data-hit='${address ?? prev.address}']`) ?? hit('[data-hit]') ?? backRef.current;
      if (at === 'sky') return prev.list ? fieldRef.current : railButtons.current[prev.industry];
      if (about) return aboutRef.current;
      if (prev.at === 'industry') return aboutButton.current;
      return prev.at !== 'screen' ? backRef.current : money ? captions.current[five?.indexOf(prev.job) ?? -1] ?? moneyButton.current : jobLabels.current[prev.job];
    };
    const from = document.activeElement;
    let frame = 0;
    const wait = () => {
      const el = target();
      el?.focus({ preventScroll: true });
      if (document.activeElement !== el && [from, document.body].includes(document.activeElement)) frame = requestAnimationFrame(wait);
    };
    // 押したコマでは動かさない（フォーカスを移すと、画面の組み直しが割り込む）
    frame = requestAnimationFrame(wait);
    return () => cancelAnimationFrame(frame);
  }, [view.at, list?.at, job, industry, about, money, linked, five]);

  const finding = list?.at === 'find';
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && !stopAsk()) back();
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return;
      if (e.key === 'k') { e.preventDefault(); if (!finding) search(''); fieldRef.current!.focus({ preventScroll: true }); fieldRef.current!.select(); }
      if (e.key === 'z' && !(e.target as Element).closest('input, textarea') && trip.canUndo()) { e.preventDefault(); undo(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [back, stopAsk, search, undo, finding]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(hush, NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice, hush]);

  return (
    <main className="dxm dxm-stage" data-view={where} data-open={open ? '' : undefined} data-money={money ? '' : undefined} data-about={about ? '' : undefined} data-ready={ready || undefined} ref={stageRef}>
      <Ring which="orrery" />
      <header className="dxm-head" ref={headRef}>
        {/* 入口と業種の見出しを両方置き、場面に合わせて出し入れする（sky-map.css の .dxm-io） */}
        <Link className="dxm-logo" to="/" aria-label="株式会社オウバースのトップページ"><Logo /><span className="dxm-io" data-in="sky">株式会社オウバース</span></Link>
        <Title />
        <p className="dxm-io" data-in="sky find">業種を選ぶと、業務ごとの画面の例が見られます</p>
        <button ref={backRef} type="button" className="dxm-back dxm-io" data-in="industry screen find mine same" onClick={toSky}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.8 3.4 5.2 8l4.6 4.6" /></svg>全業種<span>に戻る</span></button>
        {/* 画面を開いている間は、幅が狭いので短い名前にする */}
        <h1 className="dxm-name dxm-io" data-in="industry screen"><span>{last ? (open ? INDUSTRIES[last.index].name : last.name) : bound && bound.index >= 0 && (where === 'screen' ? INDUSTRIES[bound.index].name : formalName(bound.index))}</span>{(draft || INDUSTRIES[(last ?? bound)?.index ?? -1]?.dev) && <Tag when="industry" />}</h1>
      </header>
      <div className="dxm-tools">
        {chosen.length > 0 && list?.at !== 'mine' && <button type="button" className="dxm-trip" aria-label={`うちもこれに入れた画面 ${chosen.length}つ`} onClick={() => showList({ at: 'mine' })}><svg viewBox="0 0 16 16" aria-hidden="true"><path d={FLAG} /></svg><span>うちもこれ</span><b key={chosen.length}>{chosen.length}</b></button>}
        {(draft || !open && (where === 'industry' || where === 'mine')) && <RoundButton icon="find" when="industry mine" label="画面の例を探す" onClick={() => search('')} />}
        {!prefersStill && <RoundButton icon={paused ? 'play' : 'pause'} label={paused ? '動きを再生する' : '動きを止める'} pressed={paused} onClick={() => setPaused(!paused)} />}
        <RoundButton icon={soundOn ? 'soundOn' : 'soundOff'} label={soundOn ? '音を消す' : '音を出す'} pressed={soundOn} onClick={() => { sound.current?.setOn(!soundOn); setSoundOn(!soundOn); }} />
        <Link className="dxm-cta dxm-io" data-in="sky industry find mine" to={CONTACT_PAGE_PATH}>相談する</Link>
      </div>

      <div className="dxm-side" ref={columnRef}>
        <Field text={text} input={fieldRef} onEnter={() => { if (list?.at !== 'find') search(''); }} onSearch={search} onDraft={(t) => { if (t && kit?.finder.search(t)?.hits.length) search(t); }}
          onDown={() => { if (list?.at === 'find') columnRef.current!.querySelector<HTMLElement>('[data-hit]')?.focus(); else search(''); }} />
        {(draft || !kit && where === 'mine') && <MineHead />}
        {kit && list && <kit.Lists still={map.arriving && list.at === 'mine'} list={list} answer={answer} open={address} onOpen={openScreen} onSearch={search} onIndustry={pickIndustry} onPoint={(i, keyboard) => { if (base === 'sky' && !open) point(i, keyboard); }} onUp={() => fieldRef.current?.focus()} say={say} onShow={openShow} />}
      </div>
      <nav className="dxm-rail dxm-io" data-in="sky" aria-label="業種の一覧" ref={railRef}>
        {GROUPS.map((g, k) => (
          <section key={g}>
            <h2>{g}</h2>
            {INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => {
              const i = k * PER_GROUP + j;
              return (
                <button key={d.id} ref={(el) => { railButtons.current[i] = el; }} type="button" aria-label={spoken(numberOf(i), i)} data-hot={(base === 'sky' && active === i) || undefined} data-down={pressed === i || undefined}
                  onClick={() => pickIndustry(i)} onPointerEnter={() => point(i)} onPointerLeave={() => { point(-1); if (pressed === i) press(i, false); }}
                  onPointerDown={() => press(i, true)} onPointerUp={() => press(i, false)} onKeyDown={(e) => onRailKey(e, i)}
                  onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) point(i, true); }} onBlur={() => point(-1)}>
                  <i>{numberOf(i)}</i>{d.name}
                </button>
              );
            })}
          </section>
        ))}
        <Legend />
      </nav>

      {worn && stage && <stage.Side {...worn} money={money} about={about} no={styleNo} onPoint={point} onOpen={chooseJob} onStyle={pickStyle} onMoney={turnMoney} onAbout={() => showAbout(true)} onAsk={onAsk} asking={asking} aboutButton={aboutButton} moneyButton={moneyButton} />}
      <span className="dxm-ring" ref={ringRef} hidden />
      {/* 球の名前。位置はエンジンが決める。業種は左の一覧からキーボードで選べるので、Tab では回さない */}
      <div className="dxm-labels">
        {INDUSTRIES.map((d, i) => d.dev && <span key={d.id} ref={(el) => { industryMarks.current[i] = el; }} className="dxm-mark" aria-hidden="true" />)}
        {INDUSTRIES.map((d, i) => (
          <button key={d.id} ref={(el) => { industryLabels.current[i] = el; }} type="button" tabIndex={-1} aria-hidden="true" className="dxm-label" data-hero={d.id === 'construction' || undefined} data-hot={(base === 'sky' && active === i) || undefined}
            onClick={() => pickIndustry(i)} onPointerEnter={() => point(i)} onPointerLeave={() => { point(-1); if (pressed === i) press(i, false); }}
            onPointerDown={() => press(i, true)} onPointerUp={() => press(i, false)}><i>{numberOf(i)}</i><span>{d.name}</span></button>
        ))}
        {JOB_KINDS.map((kind, i) => {
          const d = named?.[i], lit = worn?.look.lit;
          return (
            <button key={i} ref={(el) => { jobLabels.current[i] = el; }} type="button" className="dxm-label dxm-job" data-kind={kind} data-at={JOB_SIDE[i]} data-tip={TIP_AT[i]} data-lit={d?.screens.length ? '' : undefined} data-off={(lit && !lit.includes(i)) || undefined} data-hot={(base === 'industry' && active === i) || undefined}
              onClick={() => chooseJob(i)} onPointerEnter={() => point(i)} onPointerLeave={() => point(-1)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) point(i); }} onBlur={() => point(-1)}>
              {d && stage && <stage.JobLabel key={worn.content.index} job={d} name={worn.look.names[i]} step={kind === 'step' ? i + 1 : 0} at={worn.at} delay={worn.delays[lit?.indexOf(i) ?? -1] ?? 0} />}
            </button>
          );
        })}
        {SLOTS.map((slot, n) => (
          <button key={slot} ref={(el) => { captions.current[n] = el; }} type="button" className="dxm-label dxm-slot" data-slot={slot} data-hot={(base === 'industry' && money && active >= 0 && five?.[n] === active) || undefined}
            onClick={() => chooseJob(five![n])} onPointerEnter={() => point(five![n])} onPointerLeave={() => point(-1)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) point(five![n]); }} onBlur={() => point(-1)}>
            {worn && stage && <stage.Caption {...worn} n={n} />}
          </button>
        ))}
      </div>
      {worn && stage && <stage.Path {...worn} money={money} about={about} hint={hint} onPoint={point} onOpen={chooseJob} />}

      <section className="dxm-panel" ref={panelRef} tabIndex={-1} aria-label={shownView ? `${lookOf(shownView.content, styles[shownView.content.index] ?? 0).names[shownView.job]}の画面の例` : undefined}>
        {shownView && <shownView.content.Panel job={shownView.content.jobs[shownView.job]} screen={shownView.screen} visit={shownView.visit} from={shownView.from} start={shownView.start} opening={opening} onScreen={pickScreen} onProgress={onProgress} onNext={goNext} onClose={back}
          taken={chosen.includes(infoOf(shownView).address)} onTake={() => take(infoOf(shownView))} kin={list?.at === 'same' ? 0 : kin?.count} onKin={() => { if (kin) showList({ at: 'same', kind: kin.kind }); }} />}
      </section>
      <JobRail handle={rail} nav={sideRef} jobs={named} names={worn?.look.names} lit={worn?.look.lit} current={job >= 0 ? job : page.view?.job ?? 0} open={!!open && !list} active={active} onPick={chooseJob} onMap={back} onPoint={point} onPress={press} />

      {/* 24 業種の目盛り。入口の一覧を 1 行に畳んだもので、ほかの業種へ直接移れる */}
      <nav className="dxm-scale dxm-io" data-in="industry" aria-label="ほかの業種">
        <div>
          {GROUPS.map((g, k) => (
            <section key={g}>
              <h2>{g}</h2>
              {INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => {
                const i = k * PER_GROUP + j;
                return <button key={d.id} type="button" aria-label={spoken(numberOf(i), i)} aria-current={i === (last ?? bound)?.index || undefined} onClick={() => pickIndustry(i)} onPointerEnter={() => prepare(i)}>{numberOf(i)}<span>{d.name}</span></button>;
              })}
            </section>
          ))}
        </div>
      </nav>

      {worn && stage && <stage.Also {...worn} money={money} about={about} onPoint={point} onOpen={chooseJob} onIndustry={pickIndustry} />}
      {worn && stage && <stage.About {...worn} about={about} box={aboutRef} onPoint={point} onClose={() => showAbout(false)} />}

      {kit && <kit.Note said={said} onUndo={undo} />}
      {show && <show.default list={chosen} onEnd={endShow} />}
      <div className="dxm-notice" role="status" data-on={notice ? '' : undefined}>
        {notice && <><span>{notice.name}</span><ConsultLink what={notice.what} /></>}
      </div>
    </main>
  );
}
