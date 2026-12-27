/* DX マップの 3D。React（SkyMap.tsx）から「いまいる場所」を受け取って動かす。文字は DOM のボタンで、位置だけをここで決める。
   three.js ごと dynamic import で読む。React 側からは型だけを import する。
   操作は「時刻つきの出来事」、絵は「時刻の関数」。score.ts の値で行き先を予約し、pose(t) が時刻 t の姿を 1 回で決める */

import * as THREE from 'three';
import { createArc } from './arc';
import { Current, type Run } from './current';
import { Ferry } from './ferry';
import { Field, TextMask, WAVES, type Box, type Wave } from './field';
import { buildMechanism } from './mechanism';
import { popped, rimOf } from './mark';
import { createMetals } from './metals';
import { CLOSE } from './gate';
import { createLoader, type Read } from './loader';
import { Holder } from './models';
import { UNIT, along, buildGauge, stationOf, tripsOf, type Trip } from './money';
import { buildOrrery, type Halo } from './orrery';
import { Pace } from './pace';
import { DARK_RADIUS, JOB_STRETCH, ORBITS, PLACES, STRETCH, jobPlace, standing, type JobPlace } from './placement';
import { buildPlate } from './plate';
import { Post } from './post';
import { RAIL_BALL, railJobs, railX, railY } from './rail';
import { onDeck, polar, route, type Part, type Stop } from './route';
import { ASK, BESIDE, CHANGE, DISSOLVE, DROP, ENTER, FALL, FIRST, FLAG, GLEAM, HOME, IDLE, LENS, LINE, LIT, MONEY, MOOD, OPEN_UP, PACE, PLATE, RAIL_SWAP, SHUT, SHUT_DOWN, SWAP, TAP, TOUCH, type Bounce, type Wait } from './score';
import { LAYER, setUpStudio } from './studio';
import { createBalls } from './swarm';
import { Drift, Front, OUT, Track, clamp, mix, reach, smooth, type Curve } from './time';
import { SHOT_KEYS, SKY_EYE, aim, boxOf, fitSky, newCamera, onPlate, overlaps, pixelAt, seen, shots, touches, unproject, type Seen, type Shot, type Size, type Spot } from './view';

/** jobs: 業務ごとの模型の URL（空の文字は、模型の無いガラスの球）。null は画面の例の無い業務（暗い球）。
    page: 左に一覧（探した結果・うちもこれ・同じ仕組み）を出したまま開いている画面の、開いた回。screen で無ければ、左は業務の並び */
export type EngineView =
  | { at: 'sky'; page?: number }
  | { at: 'industry'; industry: number; jobs: readonly (string | null)[] }
  | { at: 'screen'; industry: number; jobs: readonly (string | null)[]; job: number; page?: number };
/** 盤の左にある物。盤が開いていなければ null */
const besideOf = (v: EngineView) => (v.at === 'industry' || (v.at === 'sky' && v.page === undefined) ? null : v.page === undefined ? 'rail' : 'list');

export interface EngineIndustry { /** 置き場所の表（placement.ts の PLACES）の名前 */ id: string; /** 入口の小さい球で使う模型と、大きく見える球・業種に入ったときに使う細かい模型 */ model: string; fine: string; label: HTMLElement; /** 球に付ける印。無い業種は null */ mark: HTMLElement | null }
export interface EngineJob { kind: 'step' | 'cost' | 'core' | 'common'; label: HTMLElement }

export interface EngineOptions {
  stage: HTMLElement;
  /** 左の業種の一覧。3D はこの右に収める */
  list: HTMLElement;
  /** 見出しと、左の列。この後ろでは盤の線を消す */
  head: HTMLElement; column: HTMLElement;
  /** キーボードで選んでいる球の枠 */
  ring: HTMLElement;
  /** 画面の例の盤と、その左の業務の並び。開き具合をここへ書く */
  panel: HTMLElement; side: HTMLElement;
  industries: EngineIndustry[];
  jobs: EngineJob[];
  /** お金の流れの説明。placement.ts の SLOTS の順 */
  captions: HTMLElement[];
  /** 「視差効果を減らす」。途中の動きを見せない */
  calm: boolean;
  onPick(industry: number): void;
  onPickJob(job: number): void;
  /** 触れている業種か業務。無ければ -1 */
  onHover(index: number): void;
  /** 画面の例を開いているときに、惑星の側の何も無い所を押した */
  onAway(): void;
  /** turn の途中で、前の画面の例が消えた。ここで中身を入れ替える */
  onFaded(): void;
  /** ファイルを読む */
  read: Read;
  /** 細い回線か */
  slow: boolean;
  /** 始め方。wave: 盤だけを見せておき、arrive で波が広がって球が現れる / still: 球がそろった入口から / inside: 業種や画面から。入口の模型は、見せ始めてから読む */
  first: 'wave' | 'still' | 'inside';
  /** 模型を待つのをやめる時。そろった分で始め、残りは届いた球から薄く替える */
  cut: Promise<void>;
  /** 模型が 1 つ読めるたび */
  onProgress(): void;
  /** 最初の 1 枚が描けた。見せ始めたら arrive を呼ぶ */
  onReady(): void;
  /** 入口の波の先端の半径。0 は、波を待っている */
  onFront(radius: number): void;
  onLost(): void;
  /** 音。業種に入って波が広がる（業務に届くまでの ms）・途中でやめる */
  onWave(delays: readonly number[]): void;
  onHush(): void;
}

export interface Engine {
  /** 動き始める */
  arrive(): void;
  setView(view: EngineView): void;
  /** 開いた盤の中身だけを替える。前の中身を消し、onFaded の後に次を出す */
  turn(): void;
  /** 探した言葉に当てはまる業種を灯し、ほかを沈める。null で元に戻す */
  setLit(industries: readonly number[] | null): void;
  /** 「うちもこれ」の小旗を立てる業種と業務 */
  setFlags(industries: readonly number[], jobs: readonly number[]): void;
  /** 業態を選ぶ。jobs: 関わる業務（光の通る順）。null で選ばない状態に戻す。返すのは、それぞれの業務に光が着くまでの ms */
  setLens(jobs: readonly number[] | null): number[];
  /** 画面の点から業務へ、光を走らせる。返すのは着くまでの ms */
  ask(x: number, y: number, job: number): number;
  /** ask の光をやめる */
  hush(): void;
  /** お金の流れに並び替える。SLOTS の順の業務の番号。null で元の並びに戻す */
  setMoney(jobs: readonly number[] | null): void;
  /** 業種の段で、盤を右へ寄せて左に紙の場所を空ける */
  setBeside(on: boolean): void;
  /** 盤の線を消す所（data-wall の付いた物）が替わった */
  setWalls(): void;
  /** 画面の例の無い業務を押したときの手ごたえ */
  knockJob(index: number): void;
  /** 業務の名前が替わった。大きさを測り直す */
  relabel(): void;
  /** 触れた業種の模型を、押す前に読んで GPU まで送っておく */
  prepare(industry: number, jobs: readonly (string | null)[]): void;
  /** 一覧や名前で触れているもの（-1 で消す）。keyboard: キーボードで選んでいる（球にも枠を出す） */
  highlight(index: number, keyboard?: boolean): void;
  /** 一覧や名前を押している間のへこみ */
  press(index: number, down: boolean): void;
  setPaused(paused: boolean): void;
  /** 業務の球の、今の場所と半径（stage の中の px）。見えていなければ null */
  jobBall(index: number): { x: number; y: number; r: number } | null;
  dispose(): void;
}

/** 業種と業務の球に共通の物 */
interface Node { label: HTMLElement; holder: Holder; press: Track; hover: Track; /** 名前の濃さ */ name: Track; /** 小旗の立ち上がり */ flag: Track; /** いまの姿 */ x: number; y: number; z: number; r: number; shown: boolean; at: Seen; /** 後から届いた模型の濃さ */ fresh: Track }
interface Planet extends Node { def: EngineIndustry; index: number; ring: number; seat: { x: number; z: number }; radius: number; big: boolean; side: boolean; gap: number; yaw: number; front: number; sink: Track; /** この時刻までは、沈めずに、印のある所でふくらませる */ swell: number; drive: Track; stand: Track; /** 探した言葉に当てはまる */ lit: Track; /** 細かい模型を読んでいる・読み終えた */ fine: Promise<void> | null; /** 触れたときの名前の大きさ */ grow: number; /** 印の濃さ */ tag: Track }
interface Job extends Node { index: number; kind: EngineJob['kind']; place: JobPlace; radius: number; dark: boolean; rise: Track; cart: Track; arc: Track; flash: Track; chosen: Track; /** 左の並びでの y（1440×810） */ row: Track; /** 選んだ業態に関わる・関わらない */ lit: Track; dim: Track }

/** 業種に入ったときに、中央へ来る球の半径と、台の井戸を通るときの半径 */
const HEART = 1.6, THROUGH = 0.74;
/** 左の並びの球の、カメラからの距離 */
const DEPTH = 14;
/** 業務の名前の真ん中が、盤の上で業務からどれだけ離れているか（x・z） */
const NAME_AT = { below: [0, 1.4], above: [0, -1.2], left: [-1.8, 0], right: [1.8, 0] } as const;
/** 当たりの一番小さい半径（px） */
const REACH = 24;
/** 名前と相手の間（1440×810 の px）。左右・上は球の縁から、下は盤の上の足元から */
const GAP = { below: 11, side: 12, number: 7 }, JOB_GAP = { left: 14, right: 14, above: 7, below: 17 };
/** お金の流れの説明と球の間 */
const CAPTION_GAP = { above: 9, below: 12 };
/** 走り終えた光の跡だけを出すときに、走った時刻を前へずらす ms */
const PAST = 5000;
/** 盤の左の側面の幅（1440×810 の px） */
const EDGE = 14;

const LINEAR: Curve = (x) => clamp(x);
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** 点 p と、線分 a→b の間の距離 */
const offLine = (p: { x: number; z: number }, a: { x: number; z: number }, b: { x: number; z: number }) => { const dx = b.x - a.x, dz = b.z - a.z, k = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)); return Math.hypot(p.x - a.x - dx * k, p.z - a.z - dz * k); };

export function createEngine(o: EngineOptions): Engine | null {
  let renderer: THREE.WebGLRenderer;
  // canvas は毎回作る。前に手放した WebGL の文脈（forceContextLoss）は、同じ canvas では戻らない
  const canvas = document.createElement('canvas');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch { return null; }
  const { stage, calm } = o;
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  const abort = new AbortController(), listen = { signal: abort.signal };
  let disposed = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;

  /* ---- 場面 ---- */
  const scene = new THREE.Scene(), camera = newCamera(), studio = setUpStudio(renderer, scene), metals = createMetals(), field = new Field(), u = field.uniforms, texts = new TextMask(u);
  camera.layers.enable(LAYER.models);
  const { world, ...plate } = buildPlate(renderer, scene, field);
  const orrery = buildOrrery(scene, world, metals, u, JOB_STRETCH), arc = createArc(scene, metals, u), balls = createBalls(world, camera, metals, u, orrery.sunInGlass), post = new Post(renderer), gauge = buildGauge(world, u), loader = createLoader(o.read), ferry = new Ferry(renderer);

  const newNode = (label: HTMLElement): Node => ({ label, holder: new Holder(world), press: new Track(1), hover: new Track(), name: new Track(), flag: new Track(), x: 0, y: -9, z: 0, r: 0, shown: false, at: { x: 0, y: 0, r: 0 }, fresh: new Track(1) });
  const planets: Planet[] = o.industries.map((def, index) => {
    const p = PLACES[def.id], ring = Math.floor(index / 6), orbit = ORBITS[ring];
    def.label.toggleAttribute('data-side', p.label === 'side');
    def.label.toggleAttribute('data-small', p.label === 'number');
    return { ...newNode(def.label), name: new Track(1), def, index, ring, seat: { x: Math.cos(p.angle) * orbit * STRETCH, z: Math.sin(p.angle) * orbit }, radius: p.radius, big: p.label !== 'number', side: p.label === 'side', gap: GAP[p.label], yaw: p.yaw, front: p.front, sink: new Track(), swell: 0, drive: new Track(), stand: new Track(1), lit: new Track(), fine: null, grow: 1, tag: new Track(1) };
  });
  const biggest = planets.reduce((a, b) => (b.radius > a.radius ? b : a));
  const count = { step: 0, cost: 0, core: 0, common: 0 }, kinds = o.jobs.map((j) => j.kind), firstCommon = kinds.indexOf('common');
  const jobs: Job[] = o.jobs.map((def, index) => {
    const place = jobPlace[def.kind](count[def.kind]++);
    return { ...newNode(def.label), index, kind: def.kind, place, radius: place.radius, dark: false, rise: new Track(), cart: new Track(), arc: new Track(), flash: new Track(), chosen: new Track(), row: new Track(), lit: new Track(), dim: new Track() };
  });
  const mechanism = buildMechanism(world, metals, u, HEART, jobs);
  /** 走る光。trail: 業態 / gold: 問いと収入 / silver: 費用 */
  const trail = new Current(world, u, GLEAM.gold), gold = new Current(world, u, GLEAM.gold), silver = new Current(world, u, GLEAM.silver), stream = new Drift();
  const partOf = (i: number): Part => { const { kind } = jobs[i], n = i - firstCommon; return kind === 'common' ? (n === 0 ? 'bill' : n === 1 ? 'pay' : 'arc') : kind; };
  const stopOf = (i: number): Stop => ({ part: partOf(i), angle: jobs[i].place.angle, distance: jobs[i].place.distance });

  /* ---- 状態 ---- */
  const T = Object.fromEntries((['sun', 'pedestal', 'base', 'pillar', 'lamp', 'inside', 'aside', 'light', 'fill', 'cost', 'core', 'fan', 'tilt', 'any', 'anyJob', 'mast', 'plate', 'body', 'lift', 'content', 'rod', 'clamp', 'rodX', 'rodY', 'track', 'more', 'fixed', 'search', 'lane', 'money', 'gauge', 'walls'] as const).map((k) => [k, new Track()])) as Record<'sun' | 'pedestal' | 'base' | 'pillar' | 'lamp' | 'inside' | 'aside' | 'light' | 'fill' | 'cost' | 'core' | 'fan' | 'tilt' | 'any' | 'anyJob' | 'mast' | 'plate' | 'body' | 'lift' | 'content' | 'rod' | 'clamp' | 'rodX' | 'rodY' | 'track' | 'more' | 'fixed' | 'search' | 'lane' | 'money' | 'gauge' | 'walls', Track>;
  const cam = Object.fromEntries(SHOT_KEYS.map((k) => [k, new Track()])) as Record<keyof Shot, Track>;
  const sway = new Drift(), dial = new Drift(), pulse = new Front(), closing = new Front();
  /** 業種に入る波。続けて替えるときは change の波が、業務の届く順を決める */
  let change: Front | null = null;
  /** 入口が現れる波。held: 盤だけを見せて、arrive を待っている */
  let entry: Front | 'held' | null = null;
  let now = 0, view: EngineView = { at: 'sky' }, hero = biggest, chosen = 0, paused = false;
  let K = 1, lastAct = 0, lastTouch = -1e9, lastPulse = 0;
  const times = new Map<string, number>();
  /** 時刻が来たら行うこと（業種の入れ替え・画面を閉じてから戻る） */
  let queue: { at: number; run(t: number): void }[] = [];
  /** 小さな波 */
  let taps: { x: number; z: number; t: number; strength: number }[] = [];
  /** 盤が開き始めた時刻と、そのときの倍率 */
  let openedAt = -1e9, openedK = 1;
  let tilt = { x: 0, z: 0 };
  let hovered = -1, listed = -1, ringed = -1, searching = false;
  /** 選んだ業態に関わる業務 */
  let lens: readonly number[] | null = null;
  /** お金の流れに並ぶ 5 つの業務と、その渡り方。元の並びに戻る間も残す。T.lane は渡った割合 */
  let lane: { jobs: readonly number[]; trips: Trip[] } | null = null, money = false;
  const captions = o.captions.map((label) => ({ label, show: new Track() }));
  /** 左に「目的と測り方」を開いている */
  let beside = false;
  /** 業種に入った時刻と、そのときの倍率 */
  let enteredAt = -1e9, enteredK = 1;
  const slotOf = (j: Job) => lane?.jobs.indexOf(j.index) ?? -1;
  /** お金の流れに出ない業務 */
  const away = (j: Job) => money && slotOf(j) < 0;
  /** 業務の、盤の上の今の場所と半径。k: 渡った割合 */
  function seatOf(j: Job, k: number) {
    const n = k > 0 ? slotOf(j) : -1;
    if (n < 0) return { x: j.place.x, z: j.place.z, r: j.radius };
    const p = along(lane!.trips[n], k), { x, z } = onDeck(p.angle, p.distance);
    return { x, z, r: j.dark ? j.radius : p.radius };
  }
  const seatNow = (j: Job) => seatOf(j, T.lane.at(now));
  /** 入口の模型を読み始めた */
  let asked = false;
  /** 盤を、業務の球からではなく、左の縁から引き出した */
  let fromEdge = false;

  /* ---- 大きさ ---- */
  let W = 1, H = 1, unit = 1, sky: Shot = { ...SKY_EYE, scale: 405, left: 0, top: 0 };
  let box = { left: 0, right: 0, top: 0, bottom: 0 };
  /** 画面の例を開いたときのカメラ。左の並びの場所を逆算する */
  const sideCamera = newCamera();
  const shotOf = (at: EngineView['at']) => (at === 'sky' ? sky : shots[at === 'industry' && beside ? 'beside' : at](W, H, unit));
  const sizes = new Map<HTMLElement, Size>();
  const sizeOf = (el: HTMLElement): Size => { let s = sizes.get(el); if (!s?.w) sizes.set(el, s = { w: el.offsetWidth, h: el.offsetHeight }); return s; };
  const see = (c: THREE.PerspectiveCamera, s: { scale: number }, x: number, y: number, z: number, r = 0) => seen(c, s.scale, W, H, x, y, z, r);
  const planetSpot = (p: Planet, ball: Seen, foot: Seen): Spot => ({ ...(p.side ? ball : foot), r: p.side ? ball.r : 0, at: p.side ? 'right' : 'below', gap: p.gap * unit });
  /** 業務の名前。下に置くものは、台の手前の縁から測る */
  const jobSpot = (j: Job, c: THREE.PerspectiveCamera, s: { scale: number }): Spot => {
    const { x, z, label } = j.place, ball = see(c, s, x, standing(j.radius), z, j.radius), below = label === 'below';
    return { ...(below ? see(c, s, x, 0, z + j.radius * 0.35) : ball), r: below ? 0 : ball.r, at: label, gap: JOB_GAP[label] * unit };
  };
  /** お金の流れの説明。真ん中だけは球の下、ほかは上 */
  const captionSpot = (n: number, ball: Seen, c: THREE.PerspectiveCamera, s: { scale: number }): Spot => {
    if (n !== UNIT) return { ...ball, at: 'above', gap: CAPTION_GAP.above * unit };
    const { angle, distance, radius } = stationOf(n), { x, z } = onDeck(angle, distance);
    return { ...see(c, s, x, 0, z + radius * 0.35), r: 0, at: 'below', gap: CAPTION_GAP.below * unit };
  };
  /* 大きさを測るのは、次のコマの頭。押した瞬間に測ると、画面の組み直しがそのコマに割り込んで、動き出しが引っかかる */
  let toMeasure: { frame: number; run(): void }[] = [], frames = 0;
  const measureSoon = (run: () => void) => { if (calm || !begun) run(); else toMeasure.push({ frame: frames + 1, run }); };
  function measureNow() {
    frames++;
    if (!toMeasure.length || toMeasure[0].frame >= frames) return;
    const due = toMeasure;
    toMeasure = [];
    for (const m of due) m.run();
  }
  let fixed: Box[] = [], walls: Box[] = [];
  /** 見出しと一覧の四角。中身が変わるたびに測る */
  function measureFixed() {
    const place = (el: HTMLElement): Box => { let x = 0, y = 0; for (let e: HTMLElement | null = el; e && e !== stage; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return [x, y, x + el.offsetWidth, y + el.offsetHeight]; };
    // いまの場面。左の一覧を出している間は、その名前（SkyMap.tsx の data-view）
    const at = stage.dataset.view!, heads = [...o.head.querySelectorAll<HTMLElement>('a, button, h1, p')].filter((e) => e.offsetWidth && (e.dataset.in ?? at).split(' ').includes(at)).map(place);
    walls = at === 'industry' ? [...stage.querySelectorAll<HTMLElement>('[data-wall]')].filter((e) => e.offsetWidth).map(place) : [];
    fixed = at === 'industry' || at === 'screen' ? heads : [...heads, place(o.column)];
  }
  /** 業種の段の左の欄などが替わった。線をいったん戻し、測り直してから消し直す */
  function rebuildWalls(t: number) {
    T.walls.free(t).ease(0, t, 100 * K).ease(1, t + 120 * K, 220 * K);
    if (calm || !begun) measureSoon(measureFixed); else queue.push({ at: t + 110 * K, run: measureFixed });
  }
  /** 入口の球の大きさで決まるもの: 模型の細かさと、触れたときに名前をどこまで大きくしてよいか（ほかの球と名前に当たらない一番大きい倍率） */
  function fitBalls() {
    const c = newCamera();
    aim(c, sky, W, H);
    const all = planets.map((p) => { const ball = see(c, sky, p.seat.x, standing(p.radius), p.seat.z, p.radius), foot = see(c, sky, p.seat.x, 0, p.seat.z); return { p, ball, box: boxOf(sizeOf(p.label), planetSpot(p, ball, foot)) }; });
    // 大きく見える球は、細かい模型にする
    if (!spare && (asked || o.first !== 'inside')) for (const { p, ball } of all) if (ball.r * 2 >= CLOSE) refine(p);
    for (const { p, box: b } of all) p.grow = p.big ? TOUCH.name.find((k) => { const g = grown(b, k, p.side); return !all.some((q) => q.p !== p && (overlaps(g, q.box) || touches(g, q.ball))); }) ?? 1 : 1;
    // 右の端の小さい球は、触れたときの名前を番号の左に出す
    for (const { p, ball } of all) p.label.toggleAttribute('data-flip', !p.big && ball.x > W - 190 * unit);
  }
  /** 名前を k 倍にした四角。下に出すものは上の縁の真ん中、右に出すものは左の縁の真ん中から広がる */
  const grown = (b: Box, k: number, side: boolean): Box => { const w = (b[2] - b[0]) * k, h = (b[3] - b[1]) * k, x = side ? b[0] : (b[0] + b[2] - w) / 2, y = side ? (b[1] + b[3] - h) / 2 : b[1]; return [x, y, x + w, y + h]; };
  const railAt = (y: number, out = new THREE.Vector3(), x = railX(y)) => unproject(sideCamera, W, H, x * unit, H / 2 + y * unit, DEPTH, out);
  function layOut() {
    sizes.clear();
    sky = fitSky(planets.map((p) => ({ ...p.seat, y: standing(p.radius), radius: p.radius, side: p.side, gap: p.gap * unit, size: sizeOf(p.label) })), W, H, unit, o.list.offsetLeft + o.list.offsetWidth) ?? sky;
    fitBalls();
    measureFixed();
    const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = o.panel;
    box = { left: l, right: l + w, top: t, bottom: t + h };
    if (now - lastAct > 1500 || !begun) for (const k of SHOT_KEYS) cam[k].free(now).set(shotOf(view.at)[k], now);
    if (besideOf(view) === 'rail') rodTo(now);
    pace.wake();
  }
  const sizePlate = () => plate.setSize(post.scene.width, post.scene.height, W);
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    W = w; H = h; unit = Math.min(w / 1440, h / 810);
    u.uCss.value.set(w, h);
    u.uS.value = unit;
    texts.setSize(w, h);
    post.setSize(w, h, Math.min(2, Math.max(1, devicePixelRatio)));
    sizePlate();
    aim(sideCamera, shots.screen(w, h, unit), w, h);
    arc.build((x, y) => railAt(y, new THREE.Vector3(), x));
    lastAct = Math.min(lastAct, now - 1501);
    layOut();
  }

  /* ---- 予約の書き方。K（2 回目からの倍率）を、間・長さ・ばねのすべてに掛ける ---- */
  const bounce = (tr: Track, to: number, t: number, stiffness: number, damping: number, k = K, kick = 0) => tr.free(t).spring(to, t, stiffness / k / k, damping / k, kick / k);
  const go = (tr: Track, to: number, t: number, [wait, stiffness, damping]: Bounce, k = K) => { tr.free(t); bounce(tr, to, t + wait * k, stiffness, damping, k); };
  const ease = (tr: Track, to: number, t: number, [wait, ms]: Wait, curve: Curve = OUT, k = K) => tr.free(t).ease(to, t + wait * k, ms * k, curve);
  const fly = (at: EngineView['at'], t: number, b: Bounce, k = K) => { const s = shotOf(at); for (const key of SHOT_KEYS) go(cam[key], s[key], t, b, k); };
  /** 操作を受けた。kind ごとに、2 回目から速くする */
  const act = (t: number, kind?: string) => {
    if (t - lastAct > PACE.forget) times.clear();
    const n = kind ? (times.get(kind) ?? 0) + 1 : 1;
    if (kind) times.set(kind, n);
    K = calm || !begun ? 1e-4 : PACE.steps[Math.min(n, PACE.steps.length) - 1];
    lastAct = t;
    stage.style.setProperty('--k', String(calm || !begun ? 0 : K));
  };
  const tap = (at: { x: number; z: number }, t: number, strength: number) => {
    if (calm) return;
    const same = taps.find((e) => far(e, at) < 0.8 && t - e.t < TAP.again);
    if (same) { same.strength = Math.min(same.strength, strength * 0.5) + strength * 0.25; return; }
    if (taps.length > WAVES - 4) taps.shift();
    taps.push({ x: at.x, z: at.z, t, strength });
  };
  /** 模型の首振りと目盛りの輪。触れている間・画面の例を開いている間・探した球を灯している間は止める */
  const flow = (t: number, ms = IDLE.stop) => { if (calm) ms = 0; /* だんだん止めると、途中の姿で絵が止まり、次に描き直したときに模型が飛ぶ */ stream.to(!paused && !calm ? 1 : 0, t, ms); const on = !paused && !calm && !besideOf(view) && !searching; dial.to(on ? 1 : 0, t, ms); sway.to(on && hovered < 0 && listed < 0 ? 1 : 0, t, ms); };

  /* ---- 場面の移り変わり ---- */
  /** 入口の球と名前と金の球を、盤の下へ引いておく */
  function hold(t: number) {
    entry = 'held';
    for (const p of planets) { p.swell = Infinity; p.sink.free(t).set(1, t); p.stand.free(t).set(0, t); p.name.free(t).set(0, t); p.tag.free(t).set(0, t); }
    for (const k of ['sun', 'pedestal', 'lamp'] as const) T[k].free(t).set(1, t);
  }
  /** 引いておいた物を、中心からの波が届いた順に出す */
  function emerge(t: number) {
    act(t);
    const E = FIRST, front = entry = new Front();
    front.spread(0, 0, t, E.slow);
    go(T.sun, 0, t, E.sun);
    ease(T.pedestal, 0, t, E.stand);
    ease(T.lamp, 0, t, E.lamp);
    for (const p of planets) {
      const at = front.when(Math.max(0, Math.hypot(p.seat.x, p.seat.z) - p.radius));
      p.swell = at + 700;
      bounce(p.sink, 0, at, ...E.planet);
      bounce(p.stand, 1, at, ...E.planet);
      p.name.ease(1, at + E.name[0], E.name[1]);
      p.tag.ease(1, at + E.tag[0], E.tag[1]);
    }
  }
  /** 業務を、波 front が届いた順にせり上げる */
  function raiseJobs(front: Front, from: { x: number; z: number }, t: number, gone: readonly { x: number; z: number; r: number; at: number }[] = []) {
    const delays: number[] = [];
    for (const j of jobs) {
      const at = Math.max(t, front.when(far(j.place, from)));
      delays.push(at - t);
      bounce(j.rise.free(t), 1, at, ...ENTER.job);
      bounce(j.cart.free(t), 1, at, ...ENTER.cart);
      j.arc.free(t).set(0, t);
      j.flash.free(t).set(1, at).ease(0, at + ENTER.flash[0] * K, ENTER.flash[1] * K);
      // 名前は、同じ所にいた業種の球が沈んでから出す
      const [dx, dz] = NAME_AT[j.place.label], spot = { x: j.place.x + dx, z: j.place.z + dz };
      const clear = gone.reduce((m, p) => (far(p, spot) < p.r + 1 ? Math.max(m, p.at) : m), at + ENTER.name[0] * K);
      j.name.free(t).ease(1, clear, ENTER.name[1] * K);
    }
    o.onWave(delays);
  }
  const openArms = (t: number, arms: Bounce, fan: Bounce) => { go(T.cost, 1, t, arms); go(T.core, 1, t, arms); go(T.fan, 1, t, fan); };

  function enter(next: Planet, urls: readonly (string | null)[], t: number) {
    act(t, 'enter');
    enteredAt = t;
    enteredK = K;
    hero = next;
    queue = [];
    change = null;
    backToPlaces(t);
    furnish(urls);
    refine(next);
    const E = ENTER, { seat } = next;
    pulse.spread(seat.x, seat.z, t, K);
    fly('industry', t, E.camera);
    go(next.drive, 1, t, E.drive);
    bounce(next.sink, 0, t, ...HOME.planet);
    ease(next.stand, 0, t, E.seat, DROP);
    ease(next.name, 0, t, E.pressedName);
    ease(next.tag, 0, t, E.pressedName);
    ease(T.sun, 1, t, E.sun, FALL);
    ease(T.pedestal, 1, t, E.pedestal, FALL);
    ease(T.lamp, 1, t, E.lamp);
    go(T.base, 1, t, E.base);
    go(T.pillar, 1, t, E.pillar);
    ease(T.inside, 1, t, E.hills);
    const gone: { x: number; z: number; r: number; at: number }[] = [];
    for (const p of planets) {
      if (p === next) continue;
      // 選んだ球の通り道にある球は、少し先に引き込む
      const inWay = offLine(p.seat, seat, { x: 0, z: 0 }) < p.radius + 0.9 ? E.early : 0;
      const at = Math.max(t, pulse.when(Math.max(0, far(p.seat, seat) - p.radius)) - inWay * K);
      gone.push({ ...p.seat, r: p.radius, at: at + (p.big ? E.leave : E.leaveSmall) * 0.8 * K });
      p.sink.free(t).ease(1, at, (p.big ? E.leave : E.leaveSmall) * K, DROP);
      p.stand.free(t).ease(0, at, (p.big ? E.leave : E.leaveSmall) * K, DROP);
      p.drive.free(t).ease(0, t, 200 * K);
      ease(p.name, 0, t, E.oldNames);
      ease(p.tag, 0, t, E.oldNames);
    }
    raiseJobs(pulse, seat, t, gone);
    openArms(t, E.arm, E.compass);
    // 開いて止まる手前で、2 つの球を小さくはじく
    for (const j of jobs.slice(firstCommon, firstCommon + 2)) j.rise.spring(1, t + (E.compass[0] + 190) * K, E.job[0] / K / K, E.job[1] / K, -E.lock / K);
  }
  /** 業種を続けて替える */
  function swapIndustry(next: Planet, urls: readonly (string | null)[], t: number) {
    act(t, 'change');
    enteredAt = t;
    enteredK = K;
    const E = CHANGE, old = hero;
    hero = next;
    queue = [];
    putOut(t);
    refine(next);
    for (const j of jobs) { ease(j.name, 0, t, E.names); ease(j.rise, 0, t, E.fold, DROP); ease(j.cart, 0, t, E.fold, DROP); j.flash.free(t).set(0, t); }
    ease(T.pillar, 0, t, E.pillar, DROP);
    go(T.pillar, 1, t + 1, E.pillarUp);
    const up = t + E.rise[0] * K;
    ease(old.sink, 1, t, E.sink, DROP);
    old.drive.free(t).set(0, up);
    old.stand.free(t).set(0, t);
    next.sink.free(t).ease(1, t, 60 * K).spring(0, up, E.rise[1] / K / K, E.rise[2] / K);
    next.drive.free(t).set(1, up);
    next.stand.free(t).set(0, t);
    queue.push({ at: t + E.refit * K, run(q) {
      backToPlaces(q);
      openArms(q, ENTER.arm, ENTER.compass);
      furnish(urls);
      change = new Front();
      change.spread(0, 0, q, K);
      raiseJobs(change, { x: 0, z: 0 }, q);
    } });
  }
  /** 前の業種の光と並びをやめる。球がたたまれて見えなくなったら backToPlaces で元の場所へ戻す */
  function putOut(t: number) {
    for (const c of [trail, gold, silver]) c.clear(t, 120);
    lens = null;
    money = false;
    settleLens(t);
    for (const c of captions) c.show.free(t).ease(0, t, 80);
    T.gauge.free(t).ease(0, t, 80);
  }
  function backToPlaces(t: number) {
    lane = null;
    T.lane.free(t).set(0, t);
    T.money.free(t).ease(0, t, 200 * K);
  }
  /** 全業種に戻る。波を外から内へ集め、最後に選んでいた球が元の座へ収まる */
  function home(t: number) {
    act(t, 'home');
    o.onHush();
    const E = HOME, { seat } = hero;
    queue = [];
    change = null;
    putOut(t);
    if (lane) queue.push({ at: t + 520 * K, run: backToPlaces });
    pulse.gather(t, E.gather * K, seat.x, seat.z);
    const k = K * clamp((pulse.end - t) / (E.gather * K), 0.3, 1);
    fly('sky', t, E.camera, k);
    go(T.sun, 0, t, E.sun, k);
    ease(T.pedestal, 0, t, [E.sun[0] - 60, 200], OUT, k);
    ease(T.lamp, 0, t, [E.sun[0], 260], OUT, k);
    ease(T.base, 0, t, E.base, DROP, k);
    ease(T.pillar, 0, t, E.arm, DROP, k);
    ease(T.inside, 0, t, E.hills, OUT, k);
    for (const p of planets) {
      const late = p === hero ? 60 : far(p.seat, seat) * 6;
      if (p === hero) { go(p.drive, 0, t, E.drive, k); bounce(p.sink, 0, t, ...E.planet, k); go(p.stand, 1, t, E.seat, k); } else {
        // 業種を替えた直後で、まだ台の井戸へ沈んでいる球は、沈みきってから元の座へ出す
        const sinking = p.drive.at(t) > 0.5 ? CHANGE.sink[1] * k : 0, at = Math.max(t + sinking, pulse.when(far(p.seat, seat)));
        if (p.drive.to || sinking) p.drive.free(t).set(0, t + sinking);
        bounce(p.sink.free(t), 0, at, ...E.planet, k);
        bounce(p.stand.free(t), 1, at, ...E.planet, k);
      }
      p.name.free(t).ease(1, t + (E.entryNames[0] + late) * k, E.entryNames[1] * k);
      p.tag.free(t).ease(1, t + (E.entryTags[0] + late) * k, E.entryTags[1] * k);
    }
    for (const j of jobs) {
      const at = Math.min(Math.max(t, pulse.when(far(j.place, seat))), t + 330 * k);
      j.rise.free(t).ease(0, at, E.job * k, DROP);
      j.cart.free(t).ease(0, at, E.job * k, DROP);
      j.flash.free(t).ease(0, t, 60);
      ease(j.name, 0, t, E.names, OUT, k);
    }
    ease(T.cost, 0, t, E.arm, DROP, k);
    ease(T.core, 0, t, [E.arm[0] + 50, E.arm[1]], DROP, k);
    ease(T.fan, 0, t, [0, 130], OUT, k);
  }
  /** 左の並びに出す業務と、その段 */
  const rowsNow = () => { const rows = railJobs(kinds, chosen), more = rows.length < jobs.length ? 1 : 0; return { rows, all: rows.length + more }; };
  /** 業務の画面を開く。球が左の弧へ移りながら、右へ盤を引き出す */
  function open(i: number, t: number) {
    act(t, 'open');
    o.onHush();
    const E = OPEN_UP, me = jobs[i];
    chosen = i;
    // 業種を替えている途中なら、業務の入れ替えを先に済ませる
    for (const q of queue) q.run(t);
    queue = [];
    closing.out = false;
    const from = seatNow(me);
    closing.spread(from.x, from.z, t, K / E.wave[1]);
    fly('screen', t, E.camera);
    go(T.aside, 1, t, E.camera);
    ease(T.light, 1, t, E.light);
    ease(T.fill, 1, t, E.fill);
    const { rows, all } = rowsNow();
    for (const j of jobs) {
      const row = rows.indexOf(j.index);
      if (row >= 0) {
        if (j.rise.free(t).to !== 1) bounce(j.rise, 1, t, ...ENTER.job);
        j.row.free(t).set(railY(row, all), t);
        go(j.arc, 1, t, [Math.min(E.arc.most, far(seatNow(j), from) * E.arc.slope), ...E.arc.spring]);
      } else ease(j.rise, 0, t, E.drop, DROP);
      j.cart.free(t).ease(0, Math.min(Math.max(t, closing.when(far(j.place, from))), t + 120 * K), E.mechanism[1] * K, DROP);
      ease(j.name, 0, t, E.names);
      j.chosen.free(t).ease(j === me ? 1 : 0, t, 160 * K);
    }
    go(T.more, 1, t, E.more);
    ease(T.cost, 0, t, E.mechanism, DROP);
    ease(T.core, 0, t, [40, 150], DROP);
    ease(T.fan, 0, t, E.mechanism);
    ease(T.track, 1, t, E.track, LINE);
    ease(T.rod, 1, t, E.rod, LINE);
    go(T.clamp, 1, t, E.clamp);
    drawOut(t, false);
    rodTo(t);
  }
  /** 盤を引き出す。edge: 左の縁から（一覧から開いたとき） */
  function drawOut(t: number, edge: boolean) {
    const E = OPEN_UP;
    fromEdge = edge;
    ease(T.mast, 1, t, E.mast);
    ease(T.plate, 1, t, E.plate, PLATE);
    T.content.free(t).set(1, t);
    T.body.free(t).set(1, t);
    T.lift.free(t).set(0, t);
    openedAt = t;
    openedK = K;
  }
  function pushBack(t: number) {
    const E = SHUT_DOWN;
    ease(T.content, 0, t, E.inside);
    ease(T.plate, 0, t, E.plate, SHUT);
    ease(T.mast, 0, t, E.mast, DROP);
  }
  /** 球を、弧の上のその段に、下から出す */
  const appear = (j: Job, y: number, t: number) => { j.row.free(t).set(y, t); j.arc.free(t).set(1, t); bounce(j.rise.free(t), 1, t, ...ENTER.job); };
  const vanish = (j: Job, t: number) => { ease(j.rise, 0, t, RAIL_SWAP.out, DROP); j.arc.free(t).set(0, t + (RAIL_SWAP.out[1] + 10) * K); };
  /** 盤を開いたまま、左の業務の並びを出し入れする */
  function rail(on: boolean, t: number) {
    const E = RAIL_SWAP, { rows, all } = rowsNow(), to = on ? 1 : 0;
    fromEdge = !on;
    for (const j of jobs) { const row = rows.indexOf(j.index); if (row >= 0) { if (on) appear(j, railY(row, all), t); else vanish(j, t); } }
    if (on) { go(T.more, 1, t, E.more); go(T.clamp, 1, t, E.clamp); rodTo(t); } else { ease(T.more, 0, t, E.out); ease(T.clamp, 0, t, E.out); }
    ease(T.track, to, t, E.line, LINE);
    ease(T.rod, to, t, E.line, LINE);
  }
  /** 棒の根元（選んだ業務の名前の右）と高さ */
  function rodTo(t: number, by?: Bounce) {
    const y = jobs[chosen].row.to;
    if (by) go(T.rodY, y, t, by); else T.rodY.free(t).set(y, t);
    measureSoon(() => {
      const name = o.side.querySelector('[aria-current] span'), x = name ? name.getBoundingClientRect().right - stage.getBoundingClientRect().left + 10 * unit : 300 * unit;
      if (by) go(T.rodX, x, t, by); else T.rodX.free(t).set(x, t);
    });
  }
  /** 次の業務へ。盤は動かさず、棒と留め具が弧に沿って滑り、中身だけが替わる */
  function swap(i: number, t: number) {
    act(t, 'swap');
    const E = SWAP;
    jobs[chosen].chosen.free(t).ease(0, t, 160 * K);
    jobs[i].chosen.free(t).ease(1, t, 120 * K);
    chosen = i;
    const { rows, all } = rowsNow();
    for (const j of jobs) {
      const row = rows.indexOf(j.index);
      if (row < 0) { if (j.arc.to) vanish(j, t); } else if (j.arc.to) go(j.row, railY(row, all), t, E.shift); else appear(j, railY(row, all), t);
    }
    rodTo(t, E.rod);
  }
  /** 盤の中身を替える */
  function turn(t: number) {
    if (lastAct < t) act(t, 'swap');
    const E = SWAP, next = t + E.next[0] * K;
    T.body.free(t).ease(0, t, E.old[1] * K).ease(1, next + 16, E.next[1] * K);
    T.lift.free(t).set(E.rise, next).ease(0, next + 16, E.next[1] * K);
    queue.push({ at: next, run: () => o.onFaded() });
    openedAt = Math.min(openedAt, t - 2000);
  }
  /** raise: 業務の球を、盤の上へ戻す。一覧から入口へ戻るときは、出さずに沈めたままにする */
  function close(t: number, raise: boolean) {
    act(t, 'close');
    o.onHush();
    const E = SHUT_DOWN, me = jobs[chosen];
    queue = [];
    const to = seatNow(me);
    closing.gather(t + 40 * K, E.mechanism * K, to.x, to.z);
    fly('industry', t, E.camera);
    go(T.aside, 0, t, E.camera);
    ease(T.light, 0, t, E.light);
    ease(T.fill, 0, t, E.fill);
    pushBack(t);
    ease(T.more, 0, t, E.more);
    ease(T.track, 0, t, E.track);
    ease(T.rod, 0, t, E.rod);
    ease(T.clamp, 0, t, E.rod);
    if (!raise) return;
    for (const j of jobs) {
      const d = far(seatNow(j), to), at = Math.max(t, closing.when(d));
      j.chosen.free(t).ease(0, t + E.caught[0] * K, 260 * K);
      if (!money || j.kind === 'step') bounce(j.cart.free(t), 1, at, ...ENTER.cart);
      if (away(j)) { if (j.arc.to) vanish(j, t); continue; }
      if (j.arc.to) go(j.arc, 0, t, E.arc); else bounce(j.rise.free(t), 1, at, ...ENTER.job);
      if (!money) j.name.free(t).ease(1, t + (E.names[0] + Math.min(8, d) * 12) * K, E.names[1] * K);
    }
    if (!money) openArms(t, E.arms, E.fan);
    const [at, size, stiffness, damping] = E.caught;
    me.press.free(t).ease(size, t + (at - 40) * K, 60 * K);
    me.press.spring(1, t + (at + 21) * K, stiffness / K / K, damping / K);
  }

  /* ---- 業種の段: 業態・問い・お金の流れ ---- */
  /** 関わる業務を持ち上げ、関わらない業務を沈める。お金の流れの間は、どれも普段の姿 */
  function settleLens(t: number, on = !money) {
    for (const j of jobs) {
      const near = !!lens?.includes(j.index);
      bounce(j.dim, on && lens && !near ? 1 : 0, t, ...LENS.dim);
      bounce(j.lit, on && near ? 1 : 0, t, ...LENS.lit);
    }
  }
  /** 球が光を受け止めて弾む */
  const ring = (j: Job, at: number, kick: number) => { if (!calm) j.press.spring(1, at, TOUCH.settle[0] / K / K, TOUCH.settle[1] / K, kick / K); };
  function choose(next: readonly number[] | null, t: number): number[] {
    if (!next && !lens) return [];
    lens = next;
    if (!next) { act(t, 'lens'); trail.clear(t, LENS.clear); settleLens(t); return []; }
    const quiet = view.at !== 'industry' || money, start = quiet ? t : Math.max(t, enteredAt + LENS.enter * enteredK);
    act(t, 'lens');
    if (quiet) K = 1e-4;
    const way = route(next.map(stopOf)), times = way.stops.map(() => start + LENS.delay * K);
    for (let i = 1; i < times.length; i++) times[i] = times[i - 1] + (LENS.leg[0] + ((way.stops[i] - way.stops[i - 1]) / LENS.leg[1]) * 1000) * K;
    trail.start({ ...way, times: quiet || calm ? times.map((at) => at - PAST) : times, trace: LENS.trace, tail: LENS.tail }, t);
    settleLens(t);
    if (!money) next.forEach((i, n) => { const j = jobs[i]; bounce(j.lit.free(t), 0, t, ...LENS.lit); bounce(j.lit, 1, times[n], ...LENS.lit); if (!quiet) ring(j, times[n], LENS.kick); });
    lastAct = times[times.length - 1];
    const delays = times.map((at) => at - t);
    if (!quiet && !calm) o.onWave(delays);
    return delays;
  }
  /** お金の流れに並び替える */
  function sortMoney(next: readonly number[] | null, t: number) {
    act(t, 'money');
    if (begun && calm) dissolve();
    money = !!next;
    if (next && lane?.jobs.join() !== next.join()) { lane = { jobs: next, trips: tripsOf(next, next.map((i) => ({ ...jobs[i].place, radius: jobs[i].radius }))) }; T.lane.free(t).set(0, t); }
    const E = MONEY, been = clamp(T.lane.at(t)), shown = view.at === 'industry';
    for (const c of [gold, silver]) c.clear(t, 80);
    for (const c of captions) c.show.free(t).ease(0, t, 80 * K);
    if (!next) {
      const ms = E.back * been * K;
      T.lane.free(t).ease(0, t, ms, LINEAR);
      T.gauge.free(t).ease(0, t, 120 * K);
      go(T.money, 0, t, [E.back * been * 0.5, E.fold[1], E.fold[2]]);
      settleLens(t + ms * 0.6);
      if (!shown) return;
      openArms(t, [E.back * been * 0.5, ENTER.arm[1], ENTER.arm[2]], [E.back * been * 0.5 + 170, ENTER.compass[1], ENTER.compass[2]]);
      for (const j of jobs) {
        const at = t + ms * 0.55 + j.place.distance * 30 * K;
        if (slotOf(j) < 0) bounce(j.rise.free(t), 1, at, ...ENTER.job);
        bounce(j.cart.free(t), 1, at, ...ENTER.cart);
        j.name.free(t).ease(1, Math.max(at + ENTER.name[0] * K, t + ms * (slotOf(j) < 0 ? 0 : 0.8)), ENTER.name[1] * K);
      }
      lastAct = t + ms;
      return;
    }
    settleLens(t);
    ease(T.cost, 0, t, E.away, DROP);
    ease(T.core, 0, t, E.away, DROP);
    ease(T.fan, 0, t, E.away);
    for (const j of jobs) {
      ease(j.name, 0, t, E.away);
      if (away(j)) ease(j.rise, 0, t, E.away, DROP);
      if (j.kind !== 'step') ease(j.cart, 0, t, E.away, DROP);
    }
    go(T.money, 1, t, E.fold);
    const start = t + E.go[0] * K, ms = E.go[1] * (1 - been) * K, done = start + ms;
    T.lane.free(t).ease(1, start, ms, LINEAR);
    ease(T.gauge, 1, t, E.gauge);
    // 左の光は 0 → 1 → 2、右の光は 4 → 3 → 2 と、並びの真ん中へ集まる
    for (const [line, order, late] of [[gold, [0, 1, UNIT], 0], [silver, [4, 3, UNIT], E.stagger * K]] as const) {
      const way = route(order.map(stationOf)), from = done + late, run: Run = { ...way, times: way.stops.map((s) => from + (s / E.speed) * 1000 * Math.max(K, calm ? 0 : 0.5)), trace: E.trace, tail: E.tail };
      line.start(calm ? { ...run, times: run.times.map((at) => at - PAST) } : run, t, !calm);
      order.forEach((n, i) => {
        if (n === UNIT && line === silver) return;
        // 真ん中は、遅い方の光が着いてから
        const at = run.times[i] + (n === UNIT ? E.stagger * K : 0);
        bounce(captions[n].show, 1, at, ...E.caption);
        if (shown) ring(jobs[next[n]], at, n === UNIT ? E.land : LENS.kick);
      });
      lastAct = Math.max(lastAct, run.times[2]);
    }
  }
  function askFrom(x: number, y: number, i: number, t: number) {
    act(t, 'ask');
    if (calm) return 0;
    const p = onPlate(camera, W, H, x, y), start = p ? polar(p.x, p.z) : { angle: 200, distance: 8 }, way = route([{ part: 'free', angle: start.angle, distance: Math.min(start.distance, 9) }, stopOf(i)]);
    const ms = clamp((way.length / ASK.speed) * 1000, ...ASK.span) * K;
    gold.start({ ...way, times: [t, t + ms], trace: ASK.trace, tail: ASK.tail }, t);
    ring(jobs[i], t + ms, LENS.kick);
    o.onWave([0, ms]);
    return ms;
  }

  /* ---- 触れる・押す ---- */
  const nodes = (): readonly Node[] => (view.at === 'sky' ? planets : jobs);
  let glowing = -1, glowingIn: readonly Node[] = planets;
  /** 触れた物を明るく大きくし、ほかの物を少し引く */
  function light() {
    const list = nodes(), i = listed >= 0 ? listed : hovered, any = view.at === 'sky' ? T.any : T.anyJob;
    if (i === glowing && list === glowingIn) return;
    const set = (tr: Track, to: number) => tr.free(now).ease(to, now, calm ? 0 : to ? TOUCH.in : TOUCH.out);
    if (glowing >= 0) { set(glowingIn[glowing].hover, 0); if (list !== glowingIn) set(glowingIn === planets ? T.any : T.anyJob, 0); }
    glowing = i;
    glowingIn = list;
    if (i >= 0) set(list[i].hover, 1);
    set(any, i >= 0 ? 1 : 0);
    lastTouch = now;
    hiddenAt = now + 40;
    flow(now);
  }
  /** 大きくなった球や、出てきた名前の札に隠れる名前 */
  let hidden = new Set<Planet>(), hiddenAt = Infinity;
  function findHidden() {
    hiddenAt = Infinity;
    hidden = new Set();
    const p = view.at === 'sky' && glowing >= 0 ? planets[glowing] : null;
    if (!p) return;
    const chip = p.big ? null : p.label.querySelector('span')?.getBoundingClientRect(), own = grown(boxOf(sizeOf(p.label), planetSpot(p, see(camera, shotNow, p.seat.x, standing(p.radius), p.seat.z, p.radius), see(camera, shotNow, p.seat.x, 0, p.seat.z))), p.grow, p.side);
    const spread: Box = chip?.width ? [Math.min(own[0], chip.left), Math.min(own[1], chip.top), Math.max(own[2], chip.right), Math.max(own[3], chip.bottom)] : own;
    for (const q of planets) if (q !== p) { const b = boxOf(sizeOf(q.label), planetSpot(q, q.at, see(camera, shotNow, q.seat.x, 0, q.seat.z))); if (overlaps(b, spread, 2) || touches(b, p.at)) hidden.add(q); }
  }
  function hover(i: number) {
    if (i === hovered) return;
    hovered = i;
    light();
    canvas.style.cursor = i >= 0 ? 'pointer' : 'default';
    o.onHover(i);
  }
  /** 押し下げる: 球が座へ少し沈み、まわりの十字がかたむく */
  function sinkIn(i: number, down: boolean) {
    const list = nodes(), n = list[i];
    if (!n) return;
    lastTouch = now;
    n.press.free(now).ease(down ? TOUCH.down[1] : 1, now, calm ? 0 : down ? TOUCH.down[0] : 160);
    if (besideOf(view)) return;
    if (down) tilt = list === planets ? planets[i].seat : seatNow(jobs[i]);
    T.tilt.free(now).ease(down ? 1 : 0, now, TOUCH.tilt);
  }
  /** 離した時の、はね返り */
  function pop(i: number) {
    const n = nodes()[i];
    T.tilt.free(now).ease(0, now, TOUCH.tilt);
    if (!n) return;
    lastTouch = now;
    if (calm) n.press.free(now).set(1, now); else n.press.free(now).ease(TOUCH.pop[1], now, TOUCH.pop[0]).spring(1, now + TOUCH.pop[0], ...TOUCH.settle);
  }
  /** 当たり。球（半径 24px 以上）を見る。重なれば近い方。名前と行は DOM のボタンが受け取る */
  function nodeAt(x: number, y: number) {
    let best = 1, hit = -1;
    if (besideOf(view)) return hit;
    const list = nodes();
    list.forEach((n, i) => { if (!n.shown || (n.name.to < 0.5 && !(money && list === jobs && !away(jobs[i])))) return; const d = Math.hypot(n.at.x - x, n.at.y - y) / Math.max(REACH, n.at.r + 4); if (d < best) { best = d; hit = i; } });
    return hit;
  }
  let held: { i: number; x: number; y: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; held = { i: nodeAt(e.clientX, e.clientY), x: e.clientX, y: e.clientY }; sinkIn(held.i, true); }, listen);
  addEventListener('pointermove', (e) => hover(e.target === canvas ? nodeAt(e.clientX, e.clientY) : -1), listen);
  stage.addEventListener('pointerleave', () => hover(-1), listen);
  addEventListener('pointercancel', () => { if (held) sinkIn(held.i, false); held = null; }, listen);
  addEventListener('pointerup', (e) => {
    const was = held;
    held = null;
    if (!was) return;
    // 押し下げたときに指していたものを選ぶ（動いている途中でも外さない）
    if (Math.hypot(e.clientX - was.x, e.clientY - was.y) > 12) { sinkIn(was.i, false); return; }
    if (was.i >= 0) { pop(was.i); if (view.at === 'sky') o.onPick(was.i); else o.onPickJob(was.i); return; }
    if (besideOf(view)) { o.onAway(); return; }
    const p = onPlate(camera, W, H, e.clientX, e.clientY);
    if (p) { act(now); tap(p, now, TAP.plate); }
  }, listen);

  /* ---- 時刻 t の姿 ---- */
  let shotNow: Shot = sky;
  /** これより薄い名前は出さない（大きさも測らない） */
  const SEEN = 0.02, NOWHERE: Box = [0, 0, 0, 0];
  const styled = new Map<HTMLElement, Record<string, string>>();
  /** 変わったときだけ書く */
  const css = (el: HTMLElement, key: string, value: string) => { let m = styled.get(el); if (!m) styled.set(el, m = {}); if (m[key] === value) return; m[key] = value; el.style.setProperty(key, value); };
  /** 止まっているときは、px にそろえる */
  const spotOf = () => { const still = calm || now - lastAct > 1500; return (v: number) => (still ? Math.round(v) : v.toFixed(2)); };
  const showLabel = (el: HTMLElement, b: Box, opacity: number, scale = 1) => {
    const on = opacity > SEEN;
    css(el, 'visibility', on ? 'visible' : 'hidden');
    css(el, 'pointer-events', opacity > 0.4 ? 'auto' : 'none');
    if (!on) return;
    css(el, 'opacity', opacity > 0.995 ? '1' : opacity.toFixed(3));
    const at = spotOf();
    css(el, 'transform', `translate(${at(b[0])}px, ${at(b[1])}px)${scale > 1.001 ? ` scale(${scale.toFixed(3)})` : ''}`);
  };
  /** 印を、球のガラスの縁に置く。k: 出ている割合 / dim: 濃さ */
  const showMark = (el: HTMLElement, ball: Seen, k: number, dim: number) => {
    const on = k > SEEN, { x, y } = rimOf(ball), at = spotOf();
    css(el, 'visibility', on ? 'visible' : 'hidden');
    if (!on) return;
    css(el, 'opacity', (k * dim).toFixed(3));
    css(el, 'transform', `translate(${at(x)}px, ${at(y)}px) scale(${popped(k, calm).toFixed(3)})`);
  };
  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3(), eye = new THREE.Vector3(), spot = new THREE.Vector3();
  const turnOf = (i: number, [angle, period]: readonly [number, number], step: number, s: number) => Math.sin((s * Math.PI * 2) / (period + (i % 5) * step)) * angle * (i % 2 ? -1 : 1);

  /** 小旗。球の真上に立てる。名前が球の上に出る業務だけは、台座の右手前に立てる。右の名前とぶつかる 1 番と 4 番の業務は、布を左へ向ける */
  function flag(n: Node, radius: number, shown: number, t: number, side?: { x: number; z: number }, left = false) {
    const k = clamp(n.flag.at(t), 0, 1.2) * clamp(shown);
    if (k < 0.01) return;
    const [more, per] = side ? FLAG.tall.side : FLAG.tall.top, wide = FLAG.wide[0] + radius * FLAG.wide[1], tall = (more + radius * per) * k;
    if (side) balls.flag(side.x + radius * 0.98 + 0.1, 0, side.z + radius * 0.42 + 0.1, wide, tall, left); else balls.flag(n.x, n.y + n.r * 0.985, n.z, wide, tall, left);
  }

  function pose(t: number) {
    const inside = T.inside.at(t), aside = T.aside.at(t), v = (k: keyof typeof T) => T[k].at(t);
    shotNow = Object.fromEntries(SHOT_KEYS.map((k) => [k, cam[k].at(t)])) as unknown as Shot;
    aim(camera, shotNow, W, H);
    camera.matrixWorld.extractBasis(right, up, back);
    const px = (x: number, y: number, z: number, r = 0) => see(camera, shotNow, x, y, z, r);

    /* 波 */
    taps = taps.filter((e) => t - e.t < TAP.life);
    const waves: Wave[] = [
      { x: pulse.x, z: pulse.z, R: pulse.R(t), strength: pulse.out ? 1 : 0.8, turn: true, band: 1 },
      { x: closing.x, z: closing.z, R: closing.R(t), strength: OPEN_UP.wave[0], turn: true, band: OPEN_UP.wave[2] },
      ...(change ? [{ x: 0, z: 0, R: change.R(t), strength: 0.8, turn: true, band: 1 }] : []),
      ...(entry && entry !== 'held' ? [{ x: 0, z: 0, R: entry.R(t), strength: FIRST.wave, turn: true, band: 1 }] : []),
      ...taps.map((e) => ({ x: e.x, z: e.z, R: reach((t - e.t) / 1000), strength: e.strength, turn: false, band: 1 })),
    ];
    field.setWaves(waves.filter((w) => w.R > -1 && w.R < 26));
    const from = { x: pulse.x, z: pulse.z, R: pulse.R(t) }, away = { x: closing.x, z: closing.z, R: closing.R(t) };
    u.uRev.value.set(from.x, from.z, from.R);
    u.uHide.value.set(away.x, away.z, away.R);
    u.uPress.value.set(tilt.x, tilt.z, v('tilt'));

    if (entry) o.onFront(entry === 'held' ? 0 : entry.R(t));

    /* 光と空気 */
    u.uX.value = mix(mix(MOOD.cross[0], MOOD.cross[1], inside), MOOD.cross[2], clamp(aside));
    const fog = scene.fog as THREE.Fog;
    fog.near = mix(MOOD.fog[0][0], MOOD.fog[1][0], inside);
    fog.far = mix(MOOD.fog[0][1], MOOD.fog[1][1], inside);
    post.center.x = mix(mix(sky.left / W, MOOD.center[1], inside), MOOD.center[2], clamp(aside));
    orrery.setSky(mix(MOOD.hills[0], MOOD.hills[1], inside), mix(1, 0.28, clamp(aside)));
    const { key, fill, rim, lamp } = studio, lit = v('light');
    key.intensity = mix(760, 520, lit);
    fill.intensity = 2.8 * v('fill');
    rim.intensity = mix(1.6, 0.6, lit);

    /* 中央 */
    const swayed = sway.at(t) / 1000, dialed = dial.at(t) / 1000, base = v('base'), pillar = v('pillar'), sun = v('sun');
    orrery.setRings(IDLE.dials.map((d) => THREE.MathUtils.degToRad(d * dialed)), inside);
    orrery.setSun(sun, v('pedestal'), field.height(0, 0));
    mechanism.setBase(base, pillar);
    lamp.position.y = mix(MOOD.lampY[0], MOOD.lampY[1], v('lamp'));
    lamp.intensity = mix(MOOD.lamp[0], MOOD.lamp[1], v('lamp')) * mix(0.3, 1, clamp(Math.max(clamp(base) ** 2 * mix(0.45, 1, clamp(pillar)), 1 - sun * 1.4)));

    texts.begin();
    field.clearBalls();
    const k = v('fixed');
    for (const b of fixed) texts.add(b, k);
    for (const b of walls) texts.add(b, v('walls'));
    const halos: Halo[] = [];
    /** 触れている球 */
    let halo: Halo | null = null;

    /* 業種 */
    const any = v('any'), search = v('search') * (1 - clamp(inside)), crane = calm ? 0 : Math.sin((swayed * Math.PI * 2) / IDLE.crane[1]) * IDLE.crane[0];
    for (const p of planets) {
      const drive = p.drive.at(t), sink = p.sink.at(t), press = p.press.at(t), hot = p.hover.at(t), d = clamp(drive), stand = p.stand.at(t), { seat } = p;
      p.shown = sink < 0.995;
      const bob = field.height(seat.x * (1 - d), seat.z * (1 - d), d > 0.01) * (1 - 2 * d) ** 2;
      let r = mix(p.radius, HEART, drive), y = mix(standing(p.radius), standing(HEART), drive) + ENTER.hop * Math.sin(Math.PI * clamp(drive, -0.05, 1.05)) ** 2 + bob * (1 - clamp(sink));
      if (drive > 0.5) r = mix(r, THROUGH, clamp(sink)); // 台の井戸を通る
      if (p.swell && t > p.swell && Math.abs(sink) < 0.002) p.swell = 0;
      if (p.swell) { r = Math.max(0.001, r * (1 - sink)); y = mix(y, 0, sink); } else y = mix(y, -r - 0.06, sink);
      y -= (1 - press) * 0.7 * r;
      r *= (1 + hot * (p === biggest ? TOUCH.grow.hero : p.big ? TOUCH.grow.big : TOUCH.grow.small) * (1 - d)) * (1 + (press - 1) * 0.8);
      p.x = mix(seat.x, 0, drive); p.y = y; p.z = mix(seat.z, 0, drive); p.r = r;
      p.at = px(p.x, y, p.z, r);
      const pushed = clamp((1 - press) * 8), found = p.lit.at(t) * search, lost = (search - found) * (1 - hot), glow = Math.max(hot, pushed, found * LIT.ring) * (1 - drive * 0.75);
      if (p.shown) {
        const dim = mix(TOUCH.lift[0], TOUCH.lift[2], any * (1 - hot) * (1 - inside));
        p.holder.put(p.x, y, p.z, r, mix(p.yaw, p.front, d) + turnOf(p.index, IDLE.sway, 2.3, swayed), crane, Math.max(0, mix(dim, TOUCH.lift[1], hot * (1 - d)) + found * LIT.lift - lost * LIT.sink[0]), true, mix(1, LIT.sink[1], lost) * p.fresh.at(t));
        flag(p, p.radius, (1 - d) * (1 - clamp(sink)), t);
        balls.globe(p.x, y, p.z, r, glow, true);
        field.addBall(p.x, y, p.z, r);
      } else p.holder.hide();
      if (hot > 0.004 && sink < 0.5 && drive < 0.5) halos.push(halo = { ...seat, r: p.radius * 0.9, k: hot * (1 - clamp(sink)) });
      if (stand > 0.01) {
        balls.seat(seat.x, mix(-0.05, 0, stand), seat.z, p.radius);
        const top = drive > 0.02 ? standing(p.radius) - p.radius : y - bob - r;
        balls.post(seat.x, seat.z, 0, Math.min(standing(p.radius) - p.radius, top) * clamp(stand) + (drive > 0.02 ? 0 : bob), 0.025);
      }
      /* 名前。入口の座の位置に付いて動く */
      const show = p.name.at(t), spotNow = planetSpot(p, { ...px(p === hero ? p.x : seat.x, p === hero ? y : standing(p.radius), p === hero ? p.z : seat.z, mix(p.radius, HEART, p === hero ? d : 0)) }, px(p === hero ? p.x : seat.x, 0, p === hero ? p.z : seat.z)), b = boxOf(sizeOf(p.label), spotNow);
      showLabel(p.label, b, show * mix(1, hidden.has(p) ? TOUCH.hit : TOUCH.dim, any * (1 - hot)), mix(1, p.grow, hot));
      texts.add(b, show);
      if (p.def.mark) showMark(p.def.mark, p.at, p.tag.at(t), mix(1, LIT.sink[1], lost));
    }

    /* 業務 */
    const anyJob = v('anyJob'), lane1 = v('lane'), sorted = clamp(v('money'));
    for (const j of jobs) {
      const place = seatOf(j, lane1), full = place.r, slot = money || lane1 > 0 ? slotOf(j) : -1, side = j.place.label, rise = j.rise.at(t), flying = j.arc.at(t), press = j.press.at(t), hot = j.hover.at(t), pick = j.chosen.at(t), cart = j.cart.at(t), a = clamp(flying), bob = field.height(place.x, place.z), near = j.lit.at(t) * (1 - a), quiet = clamp(j.dim.at(t) * (1 - a));
      j.shown = rise > 0.004;
      const rest = mix(-full * 0.9 - 0.02, standing(full), rise) + bob * clamp(rise) * (1 - a) + full * 0.12 * hot * (1 - a) + (near * LENS.rise - quiet * LENS.sink * Math.min(1, full * 2.2)) * clamp(rise);
      const born = mix(ENTER.grow, 1, clamp(rise, 0, 1.2));
      let { x, z } = place, y = rest, r = full * born * (1 + hot * (j.dark ? 2.5 : 1) * TOUCH.grow.job * (1 - a) + near * LENS.grow - quiet * LENS.shrink);
      if (a > 0.001) {
        const row = j.row.at(t);
        railAt(row, spot);
        const small = (j.dark ? RAIL_BALL.dark : RAIL_BALL.r) * unit * pixelAt(shots.screen(W, H, unit).scale, DEPTH);
        x = mix(place.x, spot.x, flying); y = mix(rest, spot.y, flying); z = mix(place.z, spot.z, flying);
        r = mix(full * born, small, flying) * (1 + Math.max(hot * TOUCH.grow.job, pick * (RAIL_BALL.chosen - 1) * a)) * mix(1, clamp(rise), a);
        if (a < 0.999) { // 手前へは、横の動きより早く寄せる（盤や中央の球の後ろに回らないように）
          const deep = (px0: number, py0: number, pz0: number) => -((px0 - camera.position.x) * back.x + (py0 - camera.position.y) * back.y + (pz0 - camera.position.z) * back.z);
          const q = mix(deep(place.x, rest, place.z), DEPTH, 1 - (1 - a) ** OPEN_UP.depth) / deep(x, y, z);
          eye.copy(camera.position);
          x = eye.x + (x - eye.x) * q; y = eye.y + (y - eye.y) * q; z = eye.z + (z - eye.z) * q; r *= q;
          // 中央の球の外周から 24u 外を回る
          const at = px(x, y, z, r), way = Math.sin(Math.PI * a), need = hero.at.r + at.r + OPEN_UP.clear * unit * Math.min(1, way * 4), dx = at.x - hero.at.x, dy = at.y - hero.at.y, dist = Math.hypot(dx, dy) || 1;
          if (dist < need) { const m = (need / dist - 1) * Math.min(1, way * 4) * (r / at.r), ox = dx * m, oy = dy * m; x += right.x * ox - up.x * oy; y += right.y * ox - up.y * oy; z += right.z * ox - up.z * oy; }
        }
      }
      r *= 1 + (press - 1) * 0.8;
      y -= (1 - press) * 0.5 * r;
      j.x = x; j.y = y; j.z = z; j.r = r;
      j.at = px(x, y, z, r);
      const cast = a < 0.15;
      if (j.shown && !j.dark) {
        j.holder.put(x, y, z, r, 0.25 + turnOf(j.index, IDLE.swayJob, 0.7, swayed), 0, mix(mix(TOUCH.jobLift[0], TOUCH.jobLift[2], anyJob * (1 - hot) * (1 - a)), TOUCH.jobLift[1], Math.max(hot, pick)) + near * 0.12 - quiet * 0.18 * (1 - hot), cast, j.fresh.at(t), quiet * (1 - hot));
        balls.globe(x, y, z, r, clamp(Math.max(hot, pick, j.flash.at(t) * 0.9, (1 - press) * 8, near * 0.42)), cast, quiet * (1 - hot));
        flag(j, full, rise * (1 - a * 4), t, side === 'above' && slot < 0 ? place : undefined, j.index === 0 || j.index === 3);
        field.addBall(x, y, z, r);
      } else { j.holder.hide(); if (j.shown) balls.smoke(x, y, z, r, cast); }
      const lamp = Math.max(hot * (1 - a), near * LENS.ring);
      if (lamp > 0.004 && a < 0.3 && rise > 0.5) { const h: Halo = { x: place.x, z: place.z, r: j.dark ? 0.34 : full * 0.9, k: Math.min(1, lamp), cool: j.dark }; halos.push(h); if (hot > 0.004) halo = { ...h, k: hot * (1 - a) }; }
      mechanism.setCart(j.index, cart, j.dark);
      // 支柱は、球が弧へ飛んだ後も、台車と一緒に沈む。並び替えの間は、球に付いて動く
      const held = slot < 0 ? cart : clamp(rise) * (1 - smooth(0, 0.3, a));
      if (held > 0.01) {
        const sunk = mix(-0.22, 0, held), stem = standing(full) - full;
        balls.post(place.x, place.z, 0.02 + sunk, Math.max(0, (a > 0.02 ? stem : Math.min(stem + full * 0.1, y - bob - r * 0.9)) - 0.02) * clamp(held), 0.03);
        if (cart > 0.01 && j.kind === 'common' && j.index >= firstCommon + 2) balls.seat(j.place.x, mix(-0.05, 0, cart), j.place.z, j.radius * 0.9);
      }
      const show = j.name.at(t);
      if (show <= SEEN) { showLabel(j.label, NOWHERE, 0); continue; }
      const b0 = boxOf(sizeOf(j.label), jobSpot(j, camera, shotNow)), drop = (1 - show) * ENTER.nameUp * unit, b: Box = [b0[0], b0[1] + drop, b0[2], b0[3] + drop];
      showLabel(j.label, b, show * mix(1, 0.62, anyJob * (1 - hot)));
      texts.add(b, show);
    }
    /* 並びの最後の「ほか」の小さな球 */
    const more = v('more');
    if (more > 0.01) {
      const { all } = rowsNow(), size = RAIL_BALL.dark * unit * pixelAt(shots.screen(W, H, unit).scale, DEPTH);
      railAt(railY(all - 1, all), spot);
      balls.smoke(spot.x, spot.y - (1 - more) * size * 1.4, spot.z, size * clamp(more, 0, 1.2), false);
    }
    balls.flush();
    orrery.setHalos(halos);
    /* 走る光・計器・お金の流れの説明 */
    const here = clamp(1 - aside * 1.6) * clamp(inside), [spark, chill] = studio.sparks, drift = (stream.at(t) / 1000) * MONEY.stream;
    const heads = [trail.pose(t, here * clamp(1 - sorted * 2), unit, drift), gold.pose(t, here, unit, drift)], lead = heads[0].glow > heads[1].glow ? heads[0] : heads[1], other = silver.pose(t, here, unit, drift);
    for (const [light, head] of [[spark, lead], [chill, other]] as const) { light.intensity = head.glow * GLEAM.lamp[0]; light.position.copy(head.at).setY(head.at.y + GLEAM.lamp[3]); }
    gauge.set(v('gauge') * here, clamp(captions[UNIT].show.at(t)), paused || calm ? 0.25 : 0.25 + 0.25 * Math.sin((t / 1000) * 2.1));
    captions.forEach(({ label, show }, n) => {
      const k = lane ? clamp(show.at(t)) * here : 0;
      if (k <= SEEN) { showLabel(label, NOWHERE, 0); return; }
      const j = jobs[lane!.jobs[n]], b = boxOf(sizeOf(label), captionSpot(n, j.at, camera, shotNow));
      showLabel(label, b, k * mix(1, 0.62, anyJob * (1 - j.hover.at(t))));
      texts.add(b, k);
    });
    if (halo) { u.uHot.value.set(halo.x, halo.z, halo.k); if (halo.cool) u.uHotC.value.set(0.62, 0.8, 1.15); else u.uHotC.value.set(1, 0.72, 0.3); } else u.uHot.value.z = 0;
    { const c = smooth(0, 0.35, hero.drive.at(t)) * (1 - clamp(aside)); u.uCen.value.set(hero.x * c, hero.z * c); }

    mechanism.setArms(v('cost'), v('core'), v('fan'));
    mechanism.setRails(from, away, sorted);
    const y0 = railY(0, 0), y1 = railY(9, 0), mid = clamp((jobs[chosen].row.to - y0) / (y1 - y0)), grownArc = v('track');
    arc.draw(mid * (1 - grownArc), mid + (1 - mid) * grownArc);
    posePanel(t);

    const kept = ringed >= 0 && !besideOf(view) ? nodes()[ringed] : null;
    o.ring.hidden = !kept?.shown;
    if (kept) { const q = kept.at.r + 6; css(o.ring, 'width', `${(q * 2).toFixed(1)}px`); css(o.ring, 'height', `${(q * 2).toFixed(1)}px`); css(o.ring, 'transform', `translate(${(kept.at.x - q).toFixed(1)}px, ${(kept.at.y - q).toFixed(1)}px)`); }
  }

  /** 画面の例の盤: 細い真鍮の柱が立ち、柱からガラスを右へ引き出す。大きさは最初から最後の大きさで、見せる窓だけを広げる */
  const rim = document.createElement('div');
  rim.className = 'dxm-rim';
  o.panel.after(rim);
  function posePanel(t: number) {
    const mast = T.mast.at(t), pulled = T.plate.at(t), { panel, side } = o, me = jobs[chosen].at, opened = !!besideOf(view), root = fromEdge ? box.left - EDGE * unit : me.x + me.r + 3 * unit, rootY = fromEdge ? (box.top + box.bottom) / 2 : me.y;
    const there = mast > 0.0005, done = pulled > 0.9995 && mast > 0.9995;
    css(panel, 'visibility', there ? 'visible' : 'hidden');
    panel.inert = !opened;
    if (there) {
      const e = Math.min(root, box.left + 60 * unit), left = Math.max(mix(e, box.left - EDGE * unit, pulled), Math.min(e, box.right - 10)), to = Math.max(left + 3 * unit, mix(e, box.right, pulled)), top = mix(rootY, box.top, mast), bottom = mix(rootY, box.bottom, mast), round = Math.min(4 * unit, (to - left) / 2);
      css(panel, '--window', done ? 'none' : `inset(${(top - box.top).toFixed(1)}px ${(box.right - to).toFixed(1)}px ${(box.bottom - bottom).toFixed(1)}px ${(left - box.left).toFixed(1)}px round ${round.toFixed(1)}px)`);
      css(panel, '--pane', clamp(mast * 14).toFixed(3));
      const w = smooth(0.1, 0.8, pulled), tone = (a: number, b: number) => Math.round(mix(a, b, w));
      css(rim, 'visibility', done ? 'hidden' : 'visible');
      css(rim, 'opacity', (clamp(mast * 14) * (1 - smooth(0.93, 1, pulled))).toFixed(3));
      css(rim, 'transform', `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`);
      css(rim, 'width', `${(to - left).toFixed(1)}px`);
      css(rim, 'height', `${(bottom - top).toFixed(1)}px`);
      css(rim, 'border-radius', `${round.toFixed(1)}px`);
      css(rim, 'border-color', `rgba(${tone(255, 200)}, ${tone(196, 219)}, ${tone(92, 252)}, .95)`);
      const d = (t - openedAt) / openedK, part = (wait: number, ms: number) => OUT(clamp((d - wait) / ms)), content = T.content.at(t), body = T.body.at(t), E = OPEN_UP;
      css(panel, '--head', (part(...E.head) * content * body).toFixed(3));
      css(panel, '--sheet', ((opened ? part(E.sheet[0], E.sheet[1]) : clamp((to - left) / (SHUT_DOWN.paper * unit))) * body).toFixed(3));
      css(panel, '--cut', `${done ? 0 : Math.max(0, box.right - to).toFixed(1)}px`);
      css(panel, '--rise', `${(T.lift.at(t) * unit).toFixed(2)}px`);
      for (let i = 0; i < 4; i++) css(panel, `--foot-${i}`, (part(E.foot[0] + i * E.foot[2], E.foot[1]) * content * body).toFixed(3));
    } else css(rim, 'visibility', 'hidden');
    const rod = T.rod.at(t), hold = T.clamp.at(t), y = H / 2 + T.rodY.at(t) * unit, x = T.rodX.at(t);
    css(side, '--rod', rod.toFixed(4));
    css(side, '--rod-x', `${x.toFixed(2)}px`);
    css(side, '--rod-y', `${y.toFixed(2)}px`);
    css(side, '--rod-w', `${Math.max(0, box.left - EDGE * unit + 1 - x).toFixed(2)}px`);
    css(side, '--clamp', clamp(hold * 3).toFixed(3));
    css(side, '--clamp-x', `${(box.left - (26 + (1 - hold) * 16) * unit).toFixed(2)}px`);
  }

  /* ---- 描く ---- */
  const hiddenInPlate = [orrery.sky, arc.group, trail.mesh, gold.mesh, silver.mesh, gauge.mesh];
  let fresh = true;
  function render(shadows: boolean, mirror: boolean) {
    texts.draw(renderer);
    // 影の絵が無いまま読まないよう、最初に 1 回作る
    if (fresh) { fresh = false; mirror = true; renderer.shadowMap.needsUpdate = true; renderer.setRenderTarget(post.scene); renderer.render(scene, camera); }
    if (shadows) renderer.shadowMap.needsUpdate = true;
    u.uPx.value = pixelAt(shotNow.scale, 1) * 1.2;
    plate.prepare(camera, W, mirror, hiddenInPlate);
    u.uFc.value = W / post.scene.width;
    post.render(scene, camera);
  }
  const pixel = new Uint8Array(4);
  const pace = new Pace({
    size: () => ({ width: W, height: H }),
    setQuality(ratio) { if (post.setScale(ratio / renderer.getPixelRatio())) sizePlate(); },
    render,
    finish() { const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); },
  });
  let frame = 0, last = 0;
  function tick(q: number) {
    frame = requestAnimationFrame(tick);
    const ms = last ? q - last : 16;
    last = q;
    now += Math.min(50, ms);
    measureNow();
    ferry.work();
    while (queue.length && queue[0].at <= now) queue.shift()!.run(now);
    if (!calm && !paused && !besideOf(view) && now - Math.max(lastAct, lastPulse, lastTouch) > IDLE.pulse[0]) { lastPulse = now; tap({ x: 0, z: 0 }, now, IDLE.pulse[1]); }
    if (now >= hiddenAt) findHidden();
    pose(now);
    pace.frame(now - lastAct < (calm ? 60 : 1600) || now - lastTouch < (calm ? 60 : 700) || taps.length > 0 || queue.length > 0, !calm && !paused && !besideOf(view), ms);
  }
  /** 「視差効果を減らす」: 前の絵を 1 枚とって重ね、溶かす */
  function dissolve() {
    const ghost = document.createElement('canvas');
    render(false, false);
    ghost.width = canvas.width;
    ghost.height = canvas.height;
    ghost.getContext('2d')?.drawImage(canvas, 0, 0);
    ghost.setAttribute('aria-hidden', 'true');
    canvas.after(ghost);
    ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DISSOLVE, fill: 'forwards' }).onfinish = () => ghost.remove();
  }

  /* ---- 描画面が失われたとき ---- */
  let waiting = 0;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(frame); if (!disposed) waiting = window.setTimeout(o.onLost, 5000); }, listen);
  canvas.addEventListener('webglcontextrestored', () => {
    if (disposed) return;
    clearTimeout(waiting);
    studio.light();
    texts.forget();
    fresh = true;
    pace.wake();
    last = 0;
    if (begun && frame) frame = requestAnimationFrame(tick);
  }, listen);

  /* ---- 模型 ---- */
  /** 模型を読んで球に入れる。描き始めた後は、コマごとに少しずつ */
  async function fit(n: Node, url: string, still: () => boolean, first = false) {
    const model = await loader.load(url, first), put = () => { if (disposed || !still()) return; n.holder.set(model); pace.wake(); };
    if (disposed) return;
    if (begun) ferry.add(model.root, () => { if (!first && !calm && !filled.has(n)) { n.fresh.free(now).set(0, now).ease(1, now + 1, FIRST.late); lastTouch = now; } filled.add(n); put(); }); else { filled.add(n); put(); }
  }
  /** 細い回線では、全部の球に小さい模型が入ってから、細かい模型を読む */
  let spare = o.slow;
  /** 模型の入った球 */
  const filled = new Set<Node>();
  /** 細かい模型に差し替える。大きく見える球は入口から、ほかは業種に入るとき */
  function refine(p: Planet) {
    const first = view.at !== 'sky';
    p.fine ??= (first && spare && !filled.has(p) ? fit(p, p.def.model, () => true, true).catch(() => { /* 細かい方を待つ */ }) : Promise.resolve()).then(() => fit(p, p.def.fine, () => true, first)).catch(() => { p.fine = null; }).finally(check);
  }
  let furnished: readonly (string | null)[] | null = null, toFill = 0;
  /** 業種に合わせて、業務の球の中身を入れ替える */
  function furnish(urls: readonly (string | null)[]) {
    if (furnished === urls) return;
    furnished = urls;
    toFill = urls.filter(Boolean).length;
    jobs.forEach((j, i) => {
      const url = urls[i];
      j.dark = url === null;
      j.radius = j.dark ? DARK_RADIUS : j.place.radius;
      j.holder.set(null);
      filled.delete(j);
      if (url) fit(j, url, () => furnished === urls, true).catch(() => { /* 模型が無くても、球と名前で使える */ }).finally(() => { if (furnished === urls) { toFill--; check(); } });
    });
  }
  /** 入口の模型を読む。業種へ直に来た人には、その業種を見せてから */
  const seated = new Set<Planet>();
  function furnishSky() {
    if (asked) return;
    asked = true;
    fitBalls();
    for (const p of [...planets].sort((a, b) => b.seat.z - a.seat.z)) void (async () => {
      await p.fine;
      // 1 体が読めなくても、ほかの惑星と文字は出す
      if (!p.fine) await fit(p, p.def.model, () => !p.fine).catch(() => { /* 球だけを出す */ });
      seated.add(p);
      if (disposed) return;
      o.onProgress();
      check();
    })();
  }
  /** いまの場面の模型がそろったら、描き始めてよい */
  let begun = false, fill: () => void = () => {};
  const full = new Promise<void>((done) => { fill = done; });
  if (spare) void full.then(() => { spare = false; if (!disposed) fitBalls(); });
  function check() { if (view.at === 'sky' ? seated.size === planets.length : !toFill && filled.has(hero)) fill(); }

  /** 全部の材質を先に組む。模型を待つ間に済ませ、最初のコマで止まらないようにする */
  async function warm() {
    pose(now);
    const all: [THREE.Object3D, boolean][] = [], primed = [...planets, ...jobs].map((n) => n.holder.prime());
    scene.traverse((x) => { all.push([x, x.visible]); x.visible = true; });
    renderer.setRenderTarget(post.scene);
    const built = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    await built;
    if (disposed) return;
    render(true, true);
    for (const [x, was] of all) x.visible = was;
    for (const undo of primed) undo();
  }
  async function begin() {
    await Promise.all([warm(), Promise.race([full, o.cut])]);
    if (disposed) return;
    resize();
    // 業種や画面へ直に来たら、入る動きを終えた姿から始める
    now += 100;
    while (queue.length) queue.shift()!.run(now);
    begun = true;
    pose(now);
    pace.pick();
    if (o.first === 'wave' && !calm && view.at === 'sky') { hold(now); pose(now); render(true, true); render(true, true); } // 床に写る影は 1 コマ遅れるので、球を引いた後の影になるまで描く
    // 描く準備が GPU で終わるまで見せない（長くて 3 秒）
    const gl = renderer.getContext() as WebGL2RenderingContext, fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), until = performance.now() + 3000;
    gl.flush();
    while (fence && performance.now() < until && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((next) => setTimeout(next, 8));
    if (fence) gl.deleteSync(fence);
    if (disposed) return;
    o.onReady();
  }
  T.fixed.set(1, 0);
  T.walls.set(1, 0);
  resize(); // 球の大きさを決めてから、模型を選ぶ
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  document.fonts?.addEventListener('loadingdone', () => { if (W > 1) layOut(); }, listen);
  // 検査の道具（design-proposals/_tools/dxmap-check.mjs）に、落ち着いたときの球の位置と半径を渡す
  stage.addEventListener('dxmap:measure', (e) => {
    const { detail } = e as CustomEvent<{ fit?: Shot; balls?: { x: number; y: number; r: number; label: { box: Box; text: string } | null }[] }>, c = newCamera(), s = shotOf(view.at);
    detail.fit = sky;
    aim(c, s, W, H);
    if (view.at === 'sky') {
      detail.balls = planets.map((p) => { const ball = see(c, s, p.seat.x, standing(p.radius), p.seat.z, p.radius); return { ...ball, label: { box: boxOf(sizeOf(p.label), planetSpot(p, ball, see(c, s, p.seat.x, 0, p.seat.z))), text: p.label.textContent ?? '' } }; });
      return;
    }
    // 最後の 1 つは、中央の惑星
    const work = jobs.filter((j) => !away(j)).map((j) => {
      const { x, z, r } = seatOf(j, money ? 1 : 0), ball = see(c, s, x, standing(r), z, r), n = money ? slotOf(j) : -1, label = n < 0 ? j.label : captions[n].label;
      return { ...ball, label: { box: boxOf(sizeOf(label), n < 0 ? jobSpot(j, c, s) : captionSpot(n, ball, c, s)), text: label.textContent ?? '' } };
    });
    detail.balls = [...work, { ...see(c, s, 0, standing(HEART), 0, HEART), label: null }];
  }, listen);

  // 呼ぶ側が、最初の場面を setView で伝えてから始める
  queueMicrotask(() => { if (disposed) return; if (o.first !== 'inside') furnishSky(); begin().catch((e: unknown) => { if (import.meta.env.DEV) console.error(e); if (!disposed) o.onLost(); }); });
  return {
    arrive() {
      if (frame || disposed) return;
      if (entry === 'held') now += 1; // 引いておいた時刻と同じだと、引く前の姿から動き出す
      if (entry === 'held') { if (view.at === 'sky') emerge(now); else { entry = null; for (const p of planets) p.swell = 0; } } // 波を待つ間に業種へ入った。膨らむ用意を片付ける（残すと、後で球が沈まずに縮む）
      last = 0;
      frame = requestAnimationFrame(tick);
      furnishSky();
    },
    setView(next) {
      const prev = view, was = besideOf(prev), is = besideOf(next);
      if (prev === next) return;
      view = next;
      if (prev.at === 'sky' && next.at === 'sky' && !was && !is) { if (begun) { measureSoon(measureFixed); pace.wake(); } return; } // 左の一覧だけが替わった
      if (begun && calm) dissolve();
      hovered = listed = ringed = -1;
      light();
      // 見出しと一覧の出し入れ（sky-map.css）を、盤が閉じるのに合わせて待たせる
      stage.style.setProperty('--late', !was || is ? '0ms' : prev.at === 'screen' && next.at === 'sky' ? `${SHUT_DOWN.home}ms` : `${SHUT_DOWN.head}ms`);
      o.onHover(-1);
      canvas.style.cursor = 'default';
      check();
      if (next.at === 'sky') {
        if (prev.at === 'screen') { close(now, was === 'rail'); queue.push({ at: now + SHUT_DOWN.home * K, run: home }); } else if (prev.at === 'industry') home(now); else act(now, !is ? 'close' : was ? 'swap' : 'open');
        if (is && !(was && prev.at === 'sky')) drawOut(now, true); else if (!is && was && prev.at === 'sky') pushBack(now);
      } else {
        const target = planets[next.industry];
        if (prev.at === 'sky') { enter(target, next.jobs, now); if (was && !is) pushBack(now); } else if (prev.industry !== next.industry) { if (prev.at === 'screen') close(now, true); swapIndustry(target, next.jobs, now); }
        if (next.at === 'screen') {
          if (prev.at !== 'screen') open(next.job, now); else if (prev.industry !== next.industry || prev.job !== next.job) swap(next.job, now); else act(now, 'swap');
          if (is === 'list' ? was !== 'list' : was === 'list' && prev.at === 'screen') rail(is === 'rail', now);
        } else if (prev.at === 'screen' && prev.industry === next.industry) close(now, true);
      }
      if (prev.at !== next.at || was !== is || next.at === 'industry') { measureSoon(measureFixed); T.fixed.free(now).set(0, now).ease(1, now + 60 * K, 200 * K); T.walls.free(now).set(0, now).ease(1, now + 60 * K, 200 * K); }
      flow(now, is ? 300 : undefined);
    },
    prepare(i, urls) {
      if (!begun) return;
      for (const url of [planets[i].def.fine, ...urls]) if (url) loader.load(url).then(({ root }) => { if (!disposed) ferry.add(root); }).catch(() => { /* 入るときにもう一度読む */ });
    },
    relabel() {
      const all = [...jobs, ...captions];
      for (const j of all) sizes.delete(j.label);
      measureSoon(() => { for (const j of all) sizeOf(j.label); });
      pace.wake();
    },
    turn() { turn(now); },
    setLens(next) { pace.wake(); return choose(next, now); },
    ask(x, y, i) { pace.wake(); return askFrom(x, y, i, now); },
    hush() { gold.clear(now, 80); o.onHush(); for (const j of jobs) j.press.free(now); },
    setMoney(next) { if (!next && !money) return; pace.wake(); sortMoney(next, now); rebuildWalls(now); },
    setBeside(on) {
      if (on === beside) return;
      beside = on;
      if (view.at !== 'industry') return;
      if (begun && calm) dissolve();
      act(now, 'beside');
      const s = shotOf('industry');
      for (const key of SHOT_KEYS) ease(cam[key], s[key], now, BESIDE, PLATE);
      rebuildWalls(now);
      pace.wake();
    },
    setWalls() { rebuildWalls(now); },
    setLit(ids) {
      const on = new Set(ids), ms = calm ? 0 : LIT.ms;
      searching = !!ids;
      T.search.free(now).ease(ids ? 1 : 0, now, ms);
      for (const p of planets) { if (ids) p.lit.free(now).ease(on.has(p.index) ? 1 : 0, now, ms); p.label.toggleAttribute('data-off', !!ids && !on.has(p.index)); }
      lastTouch = now;
      pace.wake();
      flow(now);
    },
    setFlags(industries, work) {
      const put = (n: Node, up: boolean) => { if (n.flag.to === (up ? 1 : 0)) return; lastTouch = now; if (up && !calm) n.flag.free(now).spring(1, now, ...FLAG.up); else n.flag.free(now).ease(up ? 1 : 0, now, calm ? 0 : FLAG.down); };
      planets.forEach((p) => put(p, industries.includes(p.index)));
      jobs.forEach((j) => put(j, work.includes(j.index)));
      pace.wake();
    },
    knockJob(i) { pop(i); act(now); if (!besideOf(view)) tap(seatNow(jobs[i]), now, TAP.closed); },
    highlight(i, keyboard = false) { ringed = keyboard ? i : -1; if (i === listed) return; listed = i; light(); },
    press(i, down) { if (down) sinkIn(i, true); else pop(i); },
    jobBall(i) { const { shown, at } = jobs[i]; return shown ? { x: at.x, y: at.y, r: at.r } : null; },
    setPaused(p) { if (p === paused) return; paused = p; lastPulse = lastTouch = now; pace.wake(); flow(now); },
    dispose() {
      disposed = true;
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(waiting);
      scene.traverse((x) => {
        if (!(x instanceof THREE.Mesh)) return;
        x.geometry.dispose();
        for (const m of [x.material].flat() as THREE.Material[]) m.dispose();
        if (x instanceof THREE.InstancedMesh) x.dispose();
      });
      for (const n of [...planets, ...jobs]) n.holder.dispose();
      loader.dispose();
      // three.js が全体で共有する DFG LUT を手放す（理由は stage.ts の dispose と同じ。残すと前のレンダラーがメモリに残る）
      (renderer.properties.get(metals.gold) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value?.dispose();
      for (const x of [plate, texts, post, studio, ferry]) x.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      canvas.remove();
      rim.remove();
    },
  };
}
