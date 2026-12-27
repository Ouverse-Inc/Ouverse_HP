import { useCallback, useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import balls from '../../../assets/dxmap/pocket/balls.webp';
import stagePicture from '../../../assets/dxmap/pocket/stage.webp';
import type { Sky, Tier } from '../../../three/dxmap/pocket/sky';
import { INDUSTRIES } from '../data';
import { heroOf, modelOf } from './art';
import type { Gate } from '../gate';
import type { Form } from './form';

const N = INDUSTRIES.length;
export const wrap = (i: number) => ((Math.round(i) % N) + N) % N;
/** レールの幅（px）と、横の形で業務の並びの柱に着く所（台の左から） */
const RAIL = 9, MAST = 72;
/** 素材を待つのをやめてから、絵に替えると決めるまで・その絵を待つ一番長い時間（ms） */
const LAG = 400, PICTURE = 4000;
const after = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

type Device = Navigator & { deviceMemory?: number };
function tierOf(): Tier {
  const memory = (navigator as Device).deviceMemory ?? 8, cores = navigator.hardwareConcurrency ?? 6;
  return memory <= 2 || cores <= 2 ? 'low' : memory <= 4 && cores <= 6 ? 'mid' : 'high';
}

/** 台から、業務の並びの線（x, y）へ下る曲がり */
function curve(b: { x: number; foot: number; R: number }, x: number, y: number) {
  const x0 = b.x - b.R * 0.8, y0 = b.foot + b.R * 0.06, r = Math.min(y - y0, (x0 - x) * 0.8), path: [number, number][] = [];
  for (let i = 0; i <= 16; i++) path.push([x0 + ((x + r - x0) * i) / 16, y0]);
  for (let i = 1; i <= 32; i++) { const a = ((i / 32) * Math.PI) / 2; path.push([x + r - Math.sin(a) * r, y0 + (1 - Math.cos(a)) * r]); }
  if (y - y0 - r > 1) for (let i = 1; i <= 8; i++) path.push([x, y0 + r + ((y - y0 - r) * i) / 8]);
  return path;
}

interface Options {
  /** HTML に書き込むときは無い */ gate?: Gate;
  root: RefObject<HTMLElement>; stage: RefObject<HTMLElement>; canvas: RefObject<HTMLCanvasElement>;
  form: Form; calm: boolean;
  /** 業種の段にいる */ inside: boolean;
  /** 盤が見える場所にいる（画面の例が隠していない） */ seen: boolean;
  /** 手前の業種 */ at: MutableRefObject<number>;
  onMove(position: number): void;
}
/** 3D の惑星儀を読み、CSS で決めた場所へ割り付ける。使えなければ、絵のまま */
export function useSky({ gate, root, stage, canvas, form, calm, inside, seen, at, onMove }: Options) {
  const sky = useRef<Sky | null>(null), [live, setLive] = useState(false), now = useRef({ form, inside, seen, onMove });
  now.current = { form, inside, seen, onMove };

  /** CSS の --R・--foot・--x（.pk-spot が受け取った値）を読み、3D に渡す。業種の段では、先に球の足元を並びに合わせる */
  const layout = useCallback(() => {
    const box = stage.current, main = root.current;
    if (!box || !main || !box.offsetHeight) return;
    const { form, inside } = now.current, s = box.getBoundingClientRect(), one = (q: string) => main.querySelector<HTMLElement>(q), set = (k: string, v: string) => main.style.setProperty(k, v);
    const spot = (q: string) => { const g = getComputedStyle(one(q)!); return { x: parseFloat(g.left), foot: parseFloat(g.top), R: parseFloat(g.width) }; };
    const gap = one('.pk-gap'), top = one('.pk-rail'), jobs = one('.pk-jobs');
    let end: [number, number] | null = null;
    if (inside && gap && top && jobs) {
      const R = spot('.pk-spot[data-in]').R, head = one('.pk-head')!.getBoundingClientRect(), common = one('.pk-com')!.getBoundingClientRect();
      set('--hd', `${Math.round(head.bottom - s.top)}px`);
      set('--com', `${Math.round(common.top - s.top)}px`);
      set('--foot2', form === 'flat' ? 'calc(100svh - 72px)' : form === 'wide' ? `${common.top - s.top - R * 0.52}px` : `${gap.getBoundingClientRect().top - s.top + R * 2.24 + 6}px`);
      if (form === 'tall') {
        const r = top.getBoundingClientRect();
        end = [r.left + r.width / 2 - s.left, r.top - s.top + 4];
        set('--rx', `${end[0]}px`);
        set('--rt', `${end[1]}px`);
      } else {
        const b = spot('.pk-spot[data-in]'), y = b.foot + b.R * 0.06;
        set('--tee', `${y}px`);
        set('--teeo', `${y - (form === 'flat' ? 62 : jobs.getBoundingClientRect().top - s.top + 36)}px`);
      }
    }
    if (!sky.current) return;
    const b = spot('.pk-spot[data-in]'), to = form === 'flat' ? innerWidth * 0.5 - s.left : MAST, x = b.x - b.R * 0.74;
    sky.current.layout({ width: s.width, height: s.height, sky: spot('.pk-spot'), industry: b, rail: !inside ? null : { width: RAIL, path: end ? curve(b, ...end) : Array.from({ length: 41 }, (_, i): [number, number] => [x - ((x - to) * i) / 40, b.foot + b.R * 0.06]) } });
  }, [root, stage]);

  /** 見えている間だけ描く */
  const show = useCallback(() => {
    const { form, inside, seen } = now.current;
    sky.current?.show(seen && !document.hidden && ((inside && form === 'flat') || scrollY < innerHeight * 0.92));
  }, []);
  useEffect(() => {
    addEventListener('scroll', show, { passive: true });
    document.addEventListener('visibilitychange', show);
    return () => { removeEventListener('scroll', show); document.removeEventListener('visibilitychange', show); };
  }, [show]);
  // アドレスの帯が出入りするだけの高さの変化では、割り付け直さない（送るたびに球が揺れる）
  useEffect(() => {
    let w = innerWidth, h = innerHeight, frame = 0;
    const onSize = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { if (innerWidth === w && Math.abs(innerHeight - h) <= 120) return; w = innerWidth; h = innerHeight; layout(); show(); }); };
    addEventListener('resize', onSize);
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', onSize); };
  }, [layout, show]);

  // 画面の例に直に着いた人には、盤が見える所へ出るまで 3D を読まない
  const [wanted, setWanted] = useState(seen);
  if (seen && !wanted) setWanted(true);
  useEffect(() => {
    if (!wanted || !gate || gate.enter === 'flat') return;
    let gone = false, made: Sky | null = null;
    /** 3D をやめて、絵に戻す。用意の途中なら、この先へ進ませない */
    const lost = () => { if (gone) return; gone = true; made?.dispose(); made = null; sky.current = null; setLive(false); gate.fail(); };
    /** 素材を待つのをやめる時から LAG たっても、3D の用意ができない。絵が届いてから盤をやめ、3D は後から静かに替える */
    let begun = false, late = false;
    const lag = async () => {
      await gate.cut;
      await after(LAG);
      if (gone || begun) return;
      // 絵も届かなければ、名前と一覧だけで開ける
      await Promise.race([Promise.allSettled([stagePicture, heroOf(at.current)].map((src) => { const image = new Image(); image.src = src; return image.decode(); })), after(PICTURE)]);
      if (gone || begun) return;
      late = true;
      gate.fail();
    };
    if (gate.enter === 'ring') void lag();
    const boot = async () => {
      // 業種に直に着いた人には、その業種の絵を先に出す。3D の部品と一緒に読むと、細い回線で絵が何秒も遅れる
      if (now.current.inside) { const image = new Image(); image.src = heroOf(at.current); await image.decode().catch(() => { /* 絵が無くても、3D で出す */ }); if (gone) return; }
      await gate.solid;
      const { createSky } = await import('../../../three/dxmap/pocket/sky');
      if (gone) return;
      gate.coded();
      made = await createSky({ canvas: canvas.current!, count: N, start: at.current, tier: tierOf(), calm, modelUrl: modelOf, atlasUrl: balls, marks: INDUSTRIES.map((_, i) => stage.current!.querySelector<HTMLElement>(`.pk-marks > [data-i='${i}']`)), read: gate.read, cut: gate.cut, first: () => (gate.enter === 'ring' && !late ? 'wave' : 'still'), onMove: (p) => now.current.onMove(p), onFront: gate.front, onLost: lost });
      if (gone) { made.dispose(); return; }
      sky.current = made;
      layout();
      await made.begin(now.current.inside);
      if (gone) return;
      begun = true;
      if (made.target !== at.current) made.to(at.current, true);
      if (now.current.inside) { made.open(true); layout(); }
      show();
      await gate.open(() => { if (!gone) setLive(true); });
      if (!gone) made.arrive();
    };
    boot().catch(lost);
    return () => {
      gone = true;
      made?.dispose();
      sky.current = null;
      setLive(false);
    };
  }, [gate, wanted, calm, at, canvas, layout, show]);
  return { sky, live, layout, show };
}
