import { useCallback, useEffect, useRef, useState } from 'react';
import { useMotion } from '../../motion/MotionProvider';
import type { Engine } from '../../three/dxmap/engine';
import { GROUPS, INDUSTRIES, JOBS, OPEN_INDUSTRY, PER_GROUP, canEnter } from './data';
import { ConsultLink } from './ConsultLink';
import { fullModel, liteModel, loadEngine } from './loadEngine';
import { ScreenPanel } from './ScreenPanel';
import { createSound, type Sound } from './sound';
import { useMapState } from './useMapState';

/** 案内を出しておく時間 */
const NOTICE_MS = 6000;
/** 3D が始まらないとき、一覧の版に切り替えるまでの時間 */
const GIVE_UP_MS = 15000;
const openIndex = INDUSTRIES.findIndex((i) => i.id === OPEN_INDUSTRY);

export function SkyMap({ onUnavailable }: { onUnavailable(): void }) {
  const { prefersStill } = useMotion();
  const { view, notice, pickIndustry, pickJob, pickScreen, back, hush } = useMapState();
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState(-1);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const industryLabels = useRef<(HTMLButtonElement | null)[]>([]);
  const jobLabels = useRef<(HTMLButtonElement | null)[]>([]);
  const railButtons = useRef<(HTMLButtonElement | null)[]>([]);
  const backRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const engine = useRef<Engine | null>(null);
  const sound = useRef<Sound | null>(null);

  const chooseIndustry = useCallback((i: number) => {
    if (!canEnter(INDUSTRIES[i])) engine.current?.knockIndustry(i);
    pickIndustry(i);
  }, [pickIndustry]);

  const chooseJob = (i: number) => {
    if (!JOBS[i].screens.length) engine.current?.knockJob(i);
    // 画面は、押した業務の位置から広がる
    const stage = stageRef.current, label = jobLabels.current[i];
    if (stage && label && view.at === 'industry') {
      const r = label.getBoundingClientRect();
      stage.style.setProperty('--from-x', `${r.left + r.width / 2 - stage.clientWidth * 0.3}px`);
      stage.style.setProperty('--from-y', `${r.top}px`);
    }
    pickJob(i);
  };

  // エンジンから呼ばれる最新の関数（エンジンは作り直さない）
  const handlers = useRef({ chooseIndustry, back, onUnavailable });
  useEffect(() => { handlers.current = { chooseIndustry, back, onUnavailable }; });

  useEffect(() => {
    let cancelled = false, made: Engine | null = null;
    const snd = sound.current = createSound();
    const giveUp = () => { if (!cancelled) handlers.current.onUnavailable(); };
    const timer = window.setTimeout(giveUp, GIVE_UP_MS);
    loadEngine().then(({ createEngine }) => {
      if (cancelled) return;
      made = createEngine({
        stage: stageRef.current!, rail: railRef.current!, calm: prefersStill,
        industries: INDUSTRIES.map((d, i) => ({ lit: d.lit, open: canEnter(d), lite: liteModel(d.id), full: fullModel(d.id), label: industryLabels.current[i]! })),
        jobs: JOBS.map((d, i) => ({ kind: d.kind, lit: d.screens.length > 0, label: jobLabels.current[i]! })),
        onPick: (i) => handlers.current.chooseIndustry(i),
        onHover: setHovered,
        onAway: () => handlers.current.back(),
        onReady: () => { clearTimeout(timer); setReady(true); },
        onLost: giveUp,
        onWave: snd.wave,
        onChime: snd.chime,
      });
      if (!made) { giveUp(); return; }
      engine.current = made;
    }).catch(giveUp);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      made?.dispose();
      engine.current = null;
      snd.close();
      setReady(false);
    };
  }, [prefersStill]);

  const job = view.at === 'screen' ? view.job : -1;
  useEffect(() => {
    if (ready) engine.current?.setView(job >= 0 ? { at: 'screen', job } : { at: view.at === 'sky' ? 'sky' : 'industry' });
  }, [ready, view.at, job]);
  useEffect(() => { engine.current?.setPaused(paused); }, [ready, paused]);

  // フォーカスは、開いた所へ移し、戻ったら元の所へ返す
  const before = useRef({ at: view.at, job });
  useEffect(() => {
    const prev = before.current;
    before.current = { at: view.at, job };
    if (prev.at === view.at) return;
    if (view.at === 'screen') panelRef.current?.focus({ preventScroll: true });
    else if (view.at === 'sky') railButtons.current[openIndex]?.focus({ preventScroll: true });
    else if (prev.at === 'screen') jobLabels.current[prev.job]?.focus({ preventScroll: true });
    else backRef.current?.focus({ preventScroll: true });
  }, [view.at, job]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') back(); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [back]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(hush, NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice, hush]);

  const inSky = view.at === 'sky';
  return (
    <main className="dxm dxm-stage" data-view={view.at} data-ready={ready || undefined} ref={stageRef}>
      <header className="dxm-head">
        <button ref={backRef} type="button" className="dxm-btn dxm-back" onClick={() => { back(); if (view.at === 'screen') back(); }}>← 全業種</button>
        <div className="dxm-title">
          <h1>{inSky ? '中小企業DXマップ' : INDUSTRIES[openIndex].name}</h1>
          <p>{inSky ? '業種を選ぶと、業務ごとの画面の例が見られます' : '明るい業務を押すと、画面の例が開きます'}</p>
        </div>
        <div className="dxm-tools">
          {!prefersStill && <button type="button" className="dxm-btn" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? '動きを再生' : '動きを止める'}</button>}
          <button type="button" className="dxm-btn" aria-pressed={soundOn} onClick={() => { sound.current?.setOn(!soundOn); setSoundOn(!soundOn); }}>{soundOn ? '音 オン' : '音 オフ'}</button>
        </div>
      </header>

      <nav className="dxm-rail" aria-label="業種の一覧" ref={railRef}>
        {GROUPS.map((g, k) => (
          <section key={g}>
            <h2>{g}</h2>
            {INDUSTRIES.slice(k * PER_GROUP, (k + 1) * PER_GROUP).map((d, j) => {
              const i = k * PER_GROUP + j;
              return (
                <button key={d.id} ref={(el) => { railButtons.current[i] = el; }} type="button" className={hovered === i ? 'is-hot' : undefined} data-lit={d.lit || undefined}
                  onClick={() => chooseIndustry(i)}
                  onPointerEnter={() => engine.current?.highlight(i)} onPointerLeave={() => engine.current?.highlight(-1)}
                  onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) engine.current?.highlight(i); }} onBlur={() => engine.current?.highlight(-1)}>
                  {d.name}
                </button>
              );
            })}
          </section>
        ))}
      </nav>

      {/* 星の名前。位置はエンジンが決める。業種は左の一覧からキーボードで選べるので、Tab では回さない */}
      <div className="dxm-labels">
        {INDUSTRIES.map((d, i) => (
          <button key={d.id} ref={(el) => { industryLabels.current[i] = el; }} type="button" tabIndex={-1} aria-hidden="true" className="dxm-label" data-lit={d.lit || undefined} data-main={canEnter(d) || undefined}
            onClick={() => chooseIndustry(i)} onPointerEnter={() => engine.current?.highlight(i)} onPointerLeave={() => engine.current?.highlight(-1)}>{d.name}</button>
        ))}
        {JOBS.map((d, i) => (
          <button key={d.name} ref={(el) => { jobLabels.current[i] = el; }} type="button" className="dxm-label" data-lit={d.screens.length > 0 || undefined} data-main={d.kind === 'step' || d.kind === 'core' || undefined}
            aria-current={job === i || undefined} onClick={() => chooseJob(i)}>
            {d.name}{d.sub && <small>{d.sub}</small>}
          </button>
        ))}
      </div>

      <section className="dxm-panel" ref={panelRef} tabIndex={-1} aria-label={job >= 0 ? `${JOBS[job].name}の画面の例` : undefined}>
        <LastPanel view={view} onScreen={pickScreen} onClose={back} />
      </section>

      <div className="dxm-notice" role="status" data-on={notice ? '' : undefined}>
        {notice && <><span>{notice.name}</span><ConsultLink what={notice.what} /></>}
      </div>
    </main>
  );
}

/** 閉じる動きの間も中身を残す */
function LastPanel({ view, onScreen, onClose }: { view: ReturnType<typeof useMapState>['view']; onScreen: ReturnType<typeof useMapState>['pickScreen']; onClose(): void }) {
  const [last, setLast] = useState(view.at === 'screen' ? view : null);
  if (view.at === 'screen' && view !== last) setLast(view);
  if (!last) return null;
  return <ScreenPanel job={JOBS[last.job]} screen={last.screen} onScreen={onScreen} onClose={onClose} />;
}
