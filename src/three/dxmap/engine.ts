/* DX マップの 3D。React（SkyMap.tsx）から状態を受け取って動かす。文字は DOM のボタンで、位置だけをここで決める。
   three.js ごと dynamic import で読む。React 側からは型だけを import する。 */

import * as THREE from 'three';
import { clamp, damp } from '../motion';
import { BOB, CAMERA, DRIFT, ENTER, FLY, GROW, HOME, PLANET, PRESS, REPEAT, SPRINGS, TURN, WAVE, easeFly, easeShift, panelClosing, panelOpening } from './choreography';
import { createFinish } from './finish';
import { createLabels, toScreen, type Spot } from './labels';
import { createMetals } from './materials';
import { buildOrrery, buildRing } from './orrery';
import { CORE_RING, DARK_RADIUS, ORBITS, PLACES, STRETCH, jobPlace } from './placement';
import { createBallFactory, standing, type GlassBall } from './planets';
import { Spring } from './spring';
import { setUpStudio } from './studio';
import { WAVE_SPEED, Waves } from './waves';

/** jobs: 業務ごとの模型の URL（空の文字は、模型の無いガラスの球）。null は画面の無い業務（暗い球） */
export type EngineView =
  | { at: 'sky' }
  | { at: 'industry'; industry: number; jobs: readonly (string | null)[] }
  | { at: 'screen'; industry: number; jobs: readonly (string | null)[]; job: number };

export interface EngineIndustry { /** 入口で読む模型と、業種に入ったときに読む細かい模型 */ model: string; fine?: string; label: HTMLElement }
export interface EngineJob { kind: 'step' | 'cost' | 'core' | 'common'; label: HTMLElement }

export interface EngineOptions {
  stage: HTMLElement;
  /** 左の業種の一覧。名前をこの上に重ねない */
  rail: HTMLElement;
  industries: EngineIndustry[];
  jobs: EngineJob[];
  /** 「視差効果を減らす」。途中の動きを見せない */
  calm: boolean;
  onPick(industry: number): void;
  onPickJob(job: number): void;
  /** 触れている業種。無ければ -1 */
  onHover(industry: number): void;
  /** 画面を開いているときに、惑星の側の何も無い所を押した */
  onAway(): void;
  /** 模型が 1 つ読めるたび */
  onProgress(): void;
  onReady(): void;
  onLost(): void;
  /** 音。波が広がるとき（強さ）と、業務が開くとき（何番目か、何秒後か） */
  onWave(strength: number): void;
  onChime(index: number, delay: number): void;
}

export interface Engine {
  setView(view: EngineView): void;
  /** 画面の無い業務を押したときの手ごたえ */
  knockJob(index: number): void;
  /** 業務の球の、画面での位置。画面の例は、ここから開く */
  jobAt(index: number): { x: number; y: number };
  /** 一覧や名前で触れているもの（-1 で消す） */
  highlight(index: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const spring = (kind: keyof typeof SPRINGS, value = 0) => new Spring(value, ...SPRINGS[kind]);

/** 触れる・押すの動きを持つ球。業種と業務で共通 */
interface Node { ball: GlassBall; label: HTMLElement; press: Spring; glow: Spring; px: number }
interface PlanetNode extends Node { def: EngineIndustry; orbit: number; angle: number; radius: number; side: number; named: boolean; push: Spring; fine: boolean }
interface JobNode extends Node {
  index: number; x: number; z: number; radius: number; distance: number; dark: boolean;
  /** 画面を開いたときの、左の並びでの位置 */
  arcX: number; arcZ: number;
  line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  show: Spring;
}
interface Shot { p: THREE.Vector3; t: THREE.Vector3; x: number; y: number; panel: number }

const LINE_POINTS = 16;
/** 業種の名前を球の右に置くとき、球の中心より上げる高さ */
const RAISE = 13;
/** 当たりの一番小さい半径（px） */
const REACH = 26;

export function createEngine(o: EngineOptions): Engine | null {
  let renderer: THREE.WebGLRenderer;
  // canvas は毎回作る。前に手放した WebGL の文脈（forceContextLoss）は、同じ canvas では戻らない
  const canvas = document.createElement('canvas');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  } catch { return null; }
  const { stage, calm } = o;
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  const abort = new AbortController();
  const listen = { signal: abort.signal };
  let disposed = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.autoUpdate = false;
  let pixelRatio = Math.min(devicePixelRatio, 2);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 90);
  const studio = setUpStudio(renderer, scene), keyAt = studio.key.position.clone();
  const metals = createMetals(), waves = new Waves();
  const orrery = buildOrrery(scene, waves, metals), balls = createBallFactory(scene, orrery.mirror, metals);
  const finish = createFinish(renderer, scene, camera);

  let now = 0, view: EngineView = { at: 'sky' }, paused = false, entered = 0;
  /** ひとりでに行き来する動きの、進んだ時間と勢い */
  let flowTime = 0, flow = o.calm ? 0 : 1, idleFor = 0;
  /** 触れている業種（または業務）と、一覧・名前で触れているもの */
  let hovered = -1, listed = -1;
  /** 今いる業種の惑星と、その足元 */
  let home: PlanetNode | null = null;
  const center = vec();

  const emit = (at: THREE.Vector3, strength: number) => { idleFor = 0; if (calm) return; waves.emit(at, strength); o.onWave(strength); };
  const newNode = (label: HTMLElement): Node => ({ ball: balls.create(), label, press: spring('knock', 1), glow: spring('glow'), px: 0 });

  /* ---- 業種 ---- */
  const planets: PlanetNode[] = o.industries.map((def, i) => {
    const place = PLACES[i];
    def.label.toggleAttribute('data-side', place.label === 'side');
    return { ...newNode(def.label), def, orbit: ORBITS[Math.floor(i / 6)], angle: place.angle, radius: place.radius, side: place.label === 'side' ? 1 : 0, named: place.label !== 'none', push: spring('push'), fine: false };
  });
  const dragged = spring('drag');
  const spinAt = () => Math.sin((flowTime / DRIFT.period) * Math.PI * 2) * DRIFT.swing + dragged.value;
  const orbitAt = (p: PlanetNode, spin = spinAt()) => {
    const a = p.angle + spin / (1 + p.orbit * 0.2);
    return vec(Math.cos(a) * p.orbit * STRETCH, 0, Math.sin(a) * p.orbit);
  };

  /* ---- 業務 ---- */
  const count = { step: 0, cost: 0, core: 0, common: 0 };
  const jobs: JobNode[] = o.jobs.map((def, index) => {
    const at = jobPlace[def.kind](count[def.kind]++);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: LINE_POINTS }, () => vec())), new THREE.LineBasicMaterial({ color: 0x9cbcf0, transparent: true }));
    line.frustumCulled = false;
    line.visible = def.kind === 'step' || def.kind === 'common';
    scene.add(line);
    return { ...newNode(def.label), index, ...at, distance: Math.hypot(at.x, at.z), dark: false, arcX: at.x, arcZ: at.z, line, show: spring('job') };
  });
  const arc = spring('arc'), awaySpring = spring('away'), insideSpring = spring('job');
  const ringMetal = metals.brass.clone(), coreRing = buildRing(CORE_RING, 1.4, ringMetal);
  scene.add(coreRing);
  const springs = [arc, awaySpring, insideSpring, dragged, ...planets.flatMap((p) => [p.push, p.press, p.glow]), ...jobs.flatMap((j) => [j.show, j.press, j.glow])];
  const near = (x: number, z: number) => vec(center.x + x, 0, center.z + z);
  const jobSpot = (j: JobNode) => { const s = clamp(arc.value, 0, 1); return near(j.x + (j.arcX - j.x) * s, j.z + (j.arcZ - j.z) * s); };

  /** 画面を開くと、同じ小ささにそろって左に並ぶ */
  const jobRadius = (j: JobNode, side: number) => (j.dark ? DARK_RADIUS : j.radius + (0.27 - j.radius) * side);

  /* ---- カメラ ---- */
  const wide = () => Math.max(1, CAMERA.aspect / (stage.clientWidth / stage.clientHeight));
  const shot: Shot = { p: vec(), t: vec(), x: 0, y: 0, panel: 0 };
  let flight: { from: Shot; at: number; duration: number } | null = null;
  function goal(): Shot {
    const { position, target, shift } = view.at === 'sky' ? CAMERA.sky : CAMERA.industry, open = view.at === 'screen';
    const t = vec(...target), p = vec(...position).sub(t).multiplyScalar(wide()).add(t);
    if (view.at !== 'sky') { p.add(center); t.add(center); }
    return { p, t, x: open ? CAMERA.panelShift : shift[0], y: shift[1], panel: open ? 1 : 0 };
  }
  const settle = () => { const g = goal(); shot.p.copy(g.p); shot.t.copy(g.t); shot.x = g.x; shot.y = g.y; shot.panel = g.panel; flight = null; };
  const fly = (duration: number) => {
    if (calm) { settle(); return; }
    flight = { from: { ...shot, p: shot.p.clone(), t: shot.t.clone() }, at: now, duration };
  };
  function advanceShot() {
    if (!flight) return;
    const g = goal(), { from } = flight, x = (now - flight.at) / flight.duration, k = easeFly(x);
    const s = g.panel > from.panel ? easeShift(x) : k;
    shot.p.lerpVectors(from.p, g.p, k);
    shot.t.lerpVectors(from.t, g.t, k);
    shot.x = from.x + (g.x - from.x) * s;
    shot.y = from.y + (g.y - from.y) * s;
    shot.panel = from.panel + (g.panel - from.panel) * (g.panel ? panelOpening(x) : panelClosing(x));
    if (x >= 1) settle();
  }
  function aim(cam: THREE.PerspectiveCamera, s: Shot) {
    const w = stage.clientWidth, h = stage.clientHeight;
    cam.position.copy(s.p);
    cam.lookAt(s.t);
    cam.setViewOffset(w, h, s.x * w, s.y * h, w, h);
    cam.updateMatrixWorld();
  }

  /* ---- 画面を開いたとき: 業務を左の弧に並べる ---- */
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(vec(0, 1, 0), 0), level = new THREE.Plane(), ndc = new THREE.Vector2();
  function layArc() {
    const w = stage.clientWidth, h = stage.clientHeight, cam = camera.clone();
    aim(cam, goal());
    jobs.forEach((j, i) => {
      const k = (i / (jobs.length - 1)) * 2 - 1, y = h * (0.605 + k * 0.36), x = w * (0.12 + 0.065 * Math.sqrt(Math.max(0, 1 - k * k * 0.86)));
      ray.setFromCamera(ndc.set((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
      // 球の中心が弧に乗るように、中心の高さの面と交わる所を求める
      const p = vec();
      if (ray.ray.intersectPlane(level.set(floor.normal, -standing(jobRadius(j, 1))), p)) { j.arcX = p.x - center.x; j.arcZ = p.z - center.z; }
    });
  }

  /* ---- 名前 ---- */
  const labels = createLabels(stage, () => (view.at === 'sky' ? o.rail.offsetLeft + o.rail.offsetWidth : 0), calm);
  const scratch = vec();
  /** 1440×810 で決めた 1px が、いまの画面で何 px か。theme.css の --dx-px と同じ値（.dxm の文字は 15px 分） */
  let unit = 1;
  const screenOf = (at: THREE.Vector3) => toScreen(at, camera, stage, scratch);
  const viewScale = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2));
  const pxOf = (size: number, p: THREE.Vector3) => (size * stage.clientHeight) / (viewScale * camera.position.distanceTo(p));
  /** 名前を、台座の下か球の右に置く。raise: 右に置くときに、球の中心より上げる高さ */
  function spotOf(at: THREE.Vector3, foot: THREE.Vector3, px: number, side: number, raise = 0): Spot {
    const c = screenOf(at), f = screenOf(foot);
    return { x: f.x + (c.x - f.x) * side, y: f.y + (c.y - raise * unit - f.y) * side, radius: px, side, gap: (side ? 12 : 11) * unit };
  }

  /* ---- 1 フレーム ---- */
  function drawPlanets(inside: number) {
    const inSky = view.at === 'sky', sway = Math.sin((turnTime / TURN.period) * Math.PI * 2) * TURN.swing, crane = Math.sin((turnTime / TURN.cranePeriod) * Math.PI * 2) * TURN.crane;
    for (const p of planets) {
      const foot = orbitAt(p), isHome = p === home, gone = isHome ? 0 : clamp(p.push.value, 0, 1);
      const lift = waves.height(foot) * BOB.planet;
      if (gone > 0.001) foot.addScaledVector(foot.clone().sub(center).setY(0).normalize(), gone * PLANET.retreat);
      const radius = isHome ? p.radius + (PLANET.open - p.radius) * inside : p.radius;
      p.ball.put(foot.x, foot.z, radius, lift, Math.max(0, p.press.value * (1 + p.glow.value * GROW) * (1 - gone)));
      p.ball.glow(isHome ? p.glow.value * (1 - inside * 3) : p.glow.value);
      p.ball.pose(TURN.rest + sway * Math.cos(p.angle), crane);
      p.px = pxOf(radius, p.ball.center);
      if (!p.named) { p.label.style.visibility = 'hidden'; continue; }
      const opacity = isHome ? (inSky ? 1 - clamp(inside * 1.5, 0, 1) : 0) : inSky ? 1 - clamp(gone * 1.5, 0, 1) : 1 - clamp(gone * 6, 0, 1);
      labels.place(p.label, spotOf(p.ball.center, foot, p.px, p.side, RAISE), opacity, inSky && Math.abs(dragged.value) < 0.05);
    }
  }

  function drawJobs(inside: number, side: number) {
    const rim = PLANET.open * 1.02;
    for (const j of jobs) {
      const s = j.show.value, foot = jobSpot(j), dx = foot.x - center.x, dz = foot.z - center.z, far = Math.hypot(dx, dz);
      const radius = jobRadius(j, side);
      // 生まれるときは、最後の位置の少し内側から出る
      const reach = 0.88 + 0.12 * Math.min(1, s);
      foot.set(center.x + dx * reach, 0, center.z + dz * reach);
      j.ball.put(foot.x, foot.z, radius, waves.height(foot) * BOB.job * (1 - side * 0.6), Math.max(0, s) * j.press.value * (1 + j.glow.value * GROW));
      j.ball.glow(Math.max(j.glow.value, view.at === 'screen' && view.job === j.index ? side : 0));
      j.ball.pose(TURN.rest + Math.sin((turnTime / TURN.period) * Math.PI * 2 + j.index) * TURN.swing, 0);
      j.px = pxOf(radius, j.ball.center);
      if (j.line.visible) {
        // 線は、惑星のガラスの外から、業務の台座の手前まで
        const at = j.line.geometry.attributes.position, from = Math.min(rim, far), to = Math.max(from, (far - radius * 1.1) * clamp(s, 0, 1));
        for (let i = 0; i < LINE_POINTS; i++) {
          const d = (from + ((to - from) * i) / (LINE_POINTS - 1)) / far, v = near(dx * d, dz * d);
          at.setXYZ(i, v.x, 0.02 + Math.max(0, waves.height(v)) * BOB.line, v.z);
        }
        at.needsUpdate = true;
        j.line.material.opacity = s < 0.02 ? 0 : (j.dark ? 0.16 : 0.42 + 0.5 * j.glow.value) * (1 - side * 0.7);
      }
      labels.place(j.label, spotOf(j.ball.center, foot, j.px, side), clamp(s * 2.5 - 1.5, 0, 1), true);
    }
    coreRing.visible = inside > 0.01;
    coreRing.position.set(center.x, 0, center.z);
    coreRing.scale.setScalar(Math.max(0.001, inside));
  }

  let frame = 0, last = 0, turnTime = 0, slowFor = 0, drawn = 0;
  function tick(t: number) {
    frame = requestAnimationFrame(tick);
    const raw = last ? (t - last) / 1000 : 1 / 60, dt = Math.min(0.04, raw);
    last = t;
    easeLoad(raw);
    now += dt;
    if (!paused && !calm) turnTime += dt;
    for (let k = 0; k < 2; k++) for (const s of springs) s.step(dt / 2, now, calm);
    // 惑星に触れている間だけ、ゆっくり止まる
    const inSky = view.at === 'sky';
    flow = damp(flow, inSky && !drag && hovered < 0 && listed < 0 && !paused && !calm ? 1 : 0, 3 / DRIFT.ease, dt);
    if (inSky) flowTime += dt * flow;
    idleFor += dt;
    if (inSky && !paused && !calm && idleFor > WAVE.idleEvery) { idleFor = 0; waves.emit(vec(), WAVE.idle); }
    waves.tick(now);
    draw();
  }
  function draw() {
    advanceShot();
    aim(camera, shot);
    const fog = scene.fog as THREE.Fog, distance = shot.p.distanceTo(shot.t);
    fog.near = distance * 0.78;
    fog.far = distance * 1.51;
    stage.style.setProperty('--panel', shot.panel.toFixed(4));

    const away = clamp(awaySpring.value, 0, 1), inside = Math.max(0, insideSpring.value), side = clamp(arc.value, 0, 1);
    labels.begin();
    orrery.update(away, side, center);
    studio.key.position.copy(keyAt).addScaledVector(center, away);
    studio.key.target.position.copy(center).multiplyScalar(away);
    drawPlanets(inside);
    drawJobs(inside, side);
    // 影は 1 コマおきに描き直す（ゆっくりした動きでは差が見えず、描く量が大きく減る）
    if (drawn++ % 2 === 0) renderer.shadowMap.needsUpdate = true;
    finish.render();
  }
  /** 描くのが追いつかない端末では、解像度を段階的に下げる */
  function easeLoad(raw: number) {
    slowFor = raw > 1 / 40 && raw < 0.2 ? slowFor + raw : Math.max(0, slowFor - raw * 2);
    if (slowFor < 1.2 || pixelRatio <= 0.8) return;
    slowFor = 0;
    pixelRatio = Math.max(0.8, pixelRatio * 0.8);
    fit();
  }
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    finish.setSize(w, h, pixelRatio);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    fit();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    unit = parseFloat(getComputedStyle(stage).fontSize) / 15;
    labels.forget();
    if (view.at === 'screen') layArc();
    if (!flight) settle();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  document.fonts?.addEventListener('loadingdone', labels.forget, listen);

  /* ---- 触れる・押す・回す ---- */
  let drag: { x: number; moved: number; from: number; node: Node | null } | null = null;
  const nodes = (): readonly Node[] => (view.at === 'sky' ? planets : jobs);
  const nodeAt = (x: number, y: number) => {
    let best = 1, hit = -1;
    nodes().forEach((n, i) => {
      const c = screenOf(n.ball.center), d = Math.hypot(c.x - x, c.y - y) / Math.max(REACH, n.px);
      if (d < best) { best = d; hit = i; }
    });
    return hit;
  };
  function lightUp() {
    const active = nodes();
    for (const list of [planets, jobs]) list.forEach((n, i) => n.glow.to(list === active && (i === hovered || i === listed) ? 1 : 0, now));
  }
  function hover(i: number) {
    if (i === hovered) return;
    hovered = i;
    lightUp();
    canvas.style.cursor = i >= 0 ? 'pointer' : view.at === 'sky' ? 'grab' : 'default';
    o.onHover(view.at === 'sky' ? i : -1);
  }
  stage.addEventListener('pointerleave', () => hover(-1), listen);
  canvas.addEventListener('pointerdown', (e) => {
    const node = nodes()[nodeAt(e.clientX, e.clientY)] ?? null;
    node?.press.to(PRESS.down);
    drag = { x: e.clientX, moved: 0, from: dragged.value, node };
  }, listen);
  addEventListener('pointermove', (e) => {
    if (!drag) { hover(e.target === canvas ? nodeAt(e.clientX, e.clientY) : -1); return; }
    const d = e.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.abs(d));
    if (view.at !== 'sky' || drag.moved <= 5) return;
    dragged.hold(drag.from - d * 0.006);
  }, listen);
  const release = () => { const was = drag; drag = null; was?.node?.press.to(1); dragged.to(0); return was; };
  addEventListener('pointercancel', release, listen);
  addEventListener('pointerup', (e) => {
    const was = release();
    if (!was || was.moved > 5) return;
    // 押し下げたときに指していたものを選ぶ（動いている途中でも外さない）
    if (was.node) {
      was.node.press.kick(PRESS.kick);
      const i = nodes().indexOf(was.node);
      if (i >= 0) { if (view.at === 'sky') o.onPick(i); else o.onPickJob(i); }
      return;
    }
    const p = vec();
    ray.setFromCamera(ndc.set((e.clientX / stage.clientWidth) * 2 - 1, 1 - (e.clientY / stage.clientHeight) * 2), camera);
    if (ray.ray.intersectPlane(floor, p)) emit(p, WAVE.touch);
    if (view.at === 'screen') o.onAway();
  }, listen);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!disposed) o.onLost(); }, listen);
  // 検査の道具（design-proposals/_tools/dxmap-check.mjs）に、球の位置と半径を渡す。sway（−1〜1）を渡すと、行き来のその端まで流れたときの位置を返す
  stage.addEventListener('dxmap:measure', (e) => {
    const { detail } = e as CustomEvent<{ sway?: number; balls?: { x: number; y: number; r: number; label: { box: readonly number[]; text: string } | null }[] }>;
    if (view.at !== 'sky') { detail.balls = jobs.map((j) => ({ ...screenOf(j.ball.center), r: j.px, label: null })); return; }
    detail.balls = planets.map((p) => {
      const foot = orbitAt(p, (detail.sway ?? 0) * DRIFT.swing), at = foot.clone().setY(p.ball.center.y), r = pxOf(p.radius, at);
      return { ...screenOf(at), r, label: p.named ? { box: labels.boxOf(p.label, spotOf(at, foot, r, p.side, RAISE)), text: p.label.textContent ?? '' } : null };
    });
  }, listen);

  /* ---- 読み込み ---- */
  /** 業種に入るとき、細かい模型に差し替える */
  function refine(p: PlanetNode) {
    if (p.fine || !p.def.fine) return;
    p.fine = true;
    balls.load(p.def.fine).then(async (model) => {
      if (disposed) return;
      await finish.compile(model);
      if (!disposed) p.ball.setModel(model);
    }).catch(() => { p.fine = false; });
  }
  let furnished: readonly (string | null)[] | null = null;
  /** 業種に合わせて、業務の球の中身を入れ替える */
  function furnish(urls: readonly (string | null)[]) {
    if (furnished === urls) return;
    furnished = urls;
    labels.forget();
    jobs.forEach((j, i) => {
      const url = urls[i];
      j.dark = url === null;
      j.ball.setDark(j.dark);
      j.ball.setModel(null);
      if (url) balls.load(url).then((m) => { if (!disposed && furnished === urls) j.ball.setModel(m); }).catch(() => { /* 模型が無くても、球と名前で使える */ });
    });
  }
  settle();
  let begun = false;
  /** 描き始める。模型がそろう前に業種を選んだら、そろうのを待たない（残りは読めた順に現れる） */
  function begin() {
    if (begun || disposed) return;
    begun = true;
    finish.compile(scene).then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      if (view.at === 'sky') emit(vec(), WAVE.arrive);
      o.onReady();
    }).catch((e: unknown) => { if (import.meta.env.DEV) console.error(e); if (!disposed) o.onLost(); });
  }
  Promise.all(planets.map(async (p) => {
    // 1 体が読めなくても、ほかの惑星と文字は出す
    const model = await balls.load(p.def.model).catch(() => null);
    if (disposed) return;
    o.onProgress();
    if (model && begun) await finish.compile(model);
    if (model && !disposed && !p.fine) p.ball.setModel(model);
  })).then(begin);

  return {
    setView(next) {
      const prev = view;
      view = next;
      if (next.at !== 'sky') begin();
      listed = -1;
      hovered = -1;
      lightUp();
      o.onHover(-1);
      canvas.style.cursor = next.at === 'sky' ? 'grab' : 'default';
      if (next.at !== 'sky') furnish(next.jobs);
      if (next.at === 'industry' && prev.at === 'sky') {
        const k = entered++ ? REPEAT : 1, target = planets[next.industry];
        home = target;
        dragged.hold(dragged.value);
        center.copy(orbitAt(target));
        refine(target);
        target.push.to(0);
        target.press.kick(PRESS.kick);
        emit(center, WAVE.enter);
        fly(FLY.enter * k);
        awaySpring.to(1, now);
        insideSpring.to(1, now + ENTER.jobAppear(CORE_RING, WAVE_SPEED) * k);
        for (const p of planets) if (p !== target) p.push.to(1, now + ENTER.planetLeave(orbitAt(p).distanceTo(center), WAVE_SPEED) * k);
        for (const j of jobs) { const wait = ENTER.jobAppear(j.distance, WAVE_SPEED) * k; j.show.to(1, now + wait); o.onChime(j.index, wait); }
      } else if (next.at === 'sky' && prev.at !== 'sky') {
        emit(center.clone(), WAVE.home);
        for (const j of jobs) j.show.to(0, now + HOME.jobFold(j.distance));
        for (const p of planets) p.push.to(0, now + HOME.planetReturn(orbitAt(p).distanceTo(center)));
        awaySpring.to(0, now + HOME.heart);
        insideSpring.to(0, now);
        dragged.to(0);
        arc.to(0, now);
        fly(FLY.home);
      } else if (next.at === 'screen') {
        const j = jobs[next.job], first = prev.at !== 'screen';
        if (prev.at === 'screen' && prev.job === next.job) return;
        j.press.kick(PRESS.kick);
        emit(jobSpot(j), WAVE.job);
        o.onChime(next.job, 0);
        if (first) { layArc(); arc.to(1, now); fly(FLY.open); }
      } else if (next.at === 'industry' && prev.at === 'screen') {
        arc.to(0, now + 0.1);
        fly(FLY.close);
      }
    },
    knockJob(i) { const j = jobs[i]; j.press.kick(PRESS.kick); emit(jobSpot(j), WAVE.dark); },
    jobAt(i) { return screenOf(jobs[i].ball.center); },
    highlight(i) { if (i === listed) return; listed = i; lightUp(); },
    setPaused(p) { paused = p; },
    dispose() {
      disposed = true;
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse((x) => {
        if (!(x instanceof THREE.Mesh || x instanceof THREE.Line)) return;
        x.geometry.dispose();
        for (const m of [x.material].flat() as THREE.Material[]) m.dispose();
        if (x instanceof THREE.InstancedMesh) x.dispose();
      });
      // three.js が全体で共有する DFG LUT を手放す（理由は stage.ts の dispose と同じ。残すと前のレンダラーがメモリに残る）
      (renderer.properties.get(metals.gold) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value?.dispose();
      studio.dispose();
      finish.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
