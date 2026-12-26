/* DX マップの 3D。React（SkyMap.tsx）から状態を受け取って動かす。文字は DOM のボタンで、位置だけをここで決める。
   three.js ごと dynamic import で読む。React 側からは型だけを import する。 */

import * as THREE from 'three';
import { clamp } from '../motion';
import { CAMERA, DRIFT, ENTER, FLY, HOME, JOB_ORBIT, PLANET, REPEAT, SPRINGS, WAVE, easeFly, easeShift, panelClosing, panelOpening } from './choreography';
import { bakeEnvironment } from './materials';
import { createPlanetFactory, type Planet } from './planets';
import { ORBITS, STRETCH, buildSky, hash, ring } from './sky';
import { Spring } from './spring';
import { WAVE_SPEED, Waves } from './waves';

export type EngineView = { at: 'sky' } | { at: 'industry' } | { at: 'screen'; job: number };

export interface EngineIndustry { lit: boolean; open: boolean; lite: string; full?: string; label: HTMLElement }
export interface EngineJob { kind: 'step' | 'cost' | 'core' | 'common'; lit: boolean; label: HTMLElement }

export interface EngineOptions {
  stage: HTMLElement;
  /** 左の業種の一覧。この幅だけ、星系を右へ寄せる */
  rail: HTMLElement;
  industries: EngineIndustry[];
  jobs: EngineJob[];
  /** 「視差効果を減らす」。途中の動きを見せない */
  calm: boolean;
  onPick(industry: number): void;
  onHover(industry: number): void;
  /** 画面を開いているときに、星の側の何も無い所を押した */
  onAway(): void;
  onReady(): void;
  onLost(): void;
  /** 音。波が広がるとき（強さ）と、業務が開くとき（何番目か、何秒後か） */
  onWave(strength: number): void;
  onChime(index: number, delay: number): void;
}

export interface Engine {
  setView(view: EngineView): void;
  /** 中身の無い業種・業務を押したときの手ごたえ */
  knockIndustry(index: number): void;
  knockJob(index: number): void;
  /** 一覧で触れている業種を光らせる（-1 で消す） */
  highlight(index: number): void;
  setPaused(paused: boolean): void;
  dispose(): void;
}

const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const spring = (kind: keyof typeof SPRINGS, value = 0) => new Spring(value, ...SPRINGS[kind]);

interface PlanetNode { body: Planet; def: EngineIndustry; orbit: number; angle: number; radius: number; grow: number; push: Spring; knock: Spring; glow: Spring; px: number }
interface JobNode {
  def: EngineJob; index: number;
  x: number; z: number; distance: number; size: number;
  /** 画面を開いたときの左の並びでの位置 */
  arcX: number; arcZ: number;
  star: THREE.Mesh | null; line: THREE.Line<THREE.BufferGeometry, THREE.LineBasicMaterial> | null;
  show: Spring; knock: Spring;
}
interface LabelState { w: number; h: number; mode: string; opacity: number }
interface Shot { p: THREE.Vector3; t: THREE.Vector3; shift: number; panel: number }

const LINE_POINTS = 14;

export function createEngine(o: EngineOptions): Engine | null {
  let renderer: THREE.WebGLRenderer;
  // canvas は毎回作る。前に手放した WebGL の文脈（forceContextLoss）は、同じ canvas では戻らない
  const canvas = document.createElement('canvas');
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch { return null; }
  const { stage, calm } = o;
  canvas.setAttribute('aria-hidden', 'true');
  stage.prepend(canvas);
  const abort = new AbortController();
  const listen = { signal: abort.signal };
  let disposed = false;

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(getComputedStyle(stage).backgroundColor);
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  let pixelRatio = Math.min(devicePixelRatio, 2);
  const uPx = { value: pixelRatio };
  renderer.setPixelRatio(pixelRatio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.1, 120);
  const waves = new Waves();
  const sky = buildSky(scene, waves, uPx);
  const factory = createPlanetFactory(bakeEnvironment(renderer));

  let now = 0, spin = 0, view: EngineView = { at: 'sky' }, viewSince = -9;
  let paused = false, pointerInside = false, entered = 0, hovered = -1, listed = -1;
  /** 今いる業種の惑星の位置 */
  const center = vec();

  const emit = (at: THREE.Vector3, strength: number) => { if (calm) return; waves.emit(at, strength); o.onWave(strength); };

  /* ---- 惑星 ---- */
  const planets: PlanetNode[] = o.industries.map((def, i) => {
    const body = factory.create(def.lit), orbit = Math.floor(i / 6), size = def.open ? PLANET.open : def.lit ? PLANET.lit : PLANET.dim;
    scene.add(body.group);
    return {
      body, def, orbit: ORBITS[orbit], radius: size.radius, grow: size.grow, px: 0,
      angle: ((i % 6) / 6) * Math.PI * 2 + orbit * 0.52 + 0.35 + (hash(i, 4, 1) - 0.5) * 0.25,
      push: spring('push'), knock: spring('knock', 1), glow: spring('glow'),
    };
  });
  const home = planets.find((p) => p.def.open)!;
  /** 文字が重なるときに残す順（開ける業種 → 明るい星 → 暗い星） */
  const byPriority = [...planets].sort((a, b) => Number(b.def.open) - Number(a.def.open) || Number(b.def.lit) - Number(a.def.lit));
  const orbitAt = (p: PlanetNode) => {
    const a = p.angle + spin / (1 + p.orbit * 0.2);
    return vec(Math.cos(a) * p.orbit * STRETCH, 0, Math.sin(a) * p.orbit);
  };

  /* ---- 業務 ---- */
  const starGeo = new THREE.SphereGeometry(1, 48, 32);
  const starMat = {
    lit: new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.6, emissive: 0xffb84d, emissiveIntensity: 0.6 }),
    dim: new THREE.MeshStandardMaterial({ color: 0x8ea6c8, roughness: 0.6, emissive: 0x3a5f96, emissiveIntensity: 0.45 }),
  };
  const kindIndex = { step: 0, common: 0 };
  const jobs: JobNode[] = o.jobs.map((def, index) => {
    let x = 0, z = 0;
    const size = def.kind === 'core' ? 0 : !def.lit ? JOB_ORBIT.dimSize : JOB_ORBIT[def.kind].size;
    if (def.kind === 'cost') z = JOB_ORBIT.cost.radius;
    if (def.kind === 'step' || def.kind === 'common') {
      const n = kindIndex[def.kind]++;
      const a = THREE.MathUtils.degToRad(def.kind === 'step' ? 126 - n * 72 : 144 - n * 36), r = JOB_ORBIT[def.kind].radius;
      x = Math.cos(a) * r * JOB_ORBIT.stretch; z = -Math.sin(a) * r;
    }
    const star = size ? new THREE.Mesh(starGeo, def.lit ? starMat.lit : starMat.dim) : null;
    let line: JobNode['line'] = null;
    if (def.kind === 'step' || def.kind === 'common') {
      line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: LINE_POINTS }, () => vec())), new THREE.LineBasicMaterial({ color: 0x8db7f0, transparent: true }));
      line.frustumCulled = false;
      scene.add(line);
    }
    if (star) scene.add(star);
    return { def, index, x, z, distance: Math.hypot(x, z), size, arcX: x, arcZ: z, star, line, show: spring('job'), knock: spring('knock', 1) };
  });
  const arc = spring('arc');
  const costRing = ring(0xffd67a, 0, () => vec());
  scene.add(costRing);
  const springs = [arc, ...planets.flatMap((p) => [p.push, p.knock, p.glow]), ...jobs.flatMap((j) => [j.show, j.knock])];
  const near = (x: number, z: number) => vec(center.x + x, 0, center.z + z);

  /* ---- カメラ ---- */
  const railWidth = () => o.rail.offsetWidth + o.rail.offsetLeft;
  const shot: Shot = { p: vec(), t: vec(), shift: 0, panel: 0 };
  let flight: { from: Shot; at: number; duration: number } | null = null;
  function goal(): Shot {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (view.at === 'sky') {
      const f = Math.max(1, CAMERA.sky.fit / ((w - railWidth()) / h)), [x, y, z] = CAMERA.sky.position;
      return { p: vec(x, y * f, z * f), t: vec(...CAMERA.sky.target), shift: -railWidth() / w / 2, panel: 0 };
    }
    const f = Math.max(1, CAMERA.industry.fit / camera.aspect), [x, y, z] = CAMERA.industry.position, open = view.at === 'screen';
    return { p: vec(x, y * f, z * f).add(center), t: vec(...CAMERA.industry.target).add(center), shift: open ? CAMERA.panelShift : 0, panel: open ? 1 : 0 };
  }
  const settle = () => { const g = goal(); shot.p.copy(g.p); shot.t.copy(g.t); shot.shift = g.shift; shot.panel = g.panel; flight = null; };
  const fly = (duration: number) => {
    if (calm) { settle(); return; }
    flight = { from: { p: shot.p.clone(), t: shot.t.clone(), shift: shot.shift, panel: shot.panel }, at: now, duration };
  };
  function advanceShot() {
    if (!flight) return;
    const g = goal(), { from } = flight, x = (now - flight.at) / flight.duration, k = easeFly(x);
    shot.p.lerpVectors(from.p, g.p, k);
    shot.t.lerpVectors(from.t, g.t, k);
    shot.shift = from.shift + (g.shift - from.shift) * (g.panel > from.panel ? easeShift(x) : k);
    shot.panel = from.panel + (g.panel - from.panel) * (g.panel ? panelOpening(x) : panelClosing(x));
    if (x >= 1) settle();
  }

  /* ---- 画面を開いたとき: 業務を左の弧に並べる ---- */
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(vec(0, 1, 0), 0), ndc = new THREE.Vector2();
  function layArc() {
    const w = stage.clientWidth, h = stage.clientHeight, cam = camera.clone(), g = goal();
    cam.position.copy(g.p); cam.lookAt(g.t); cam.setViewOffset(w, h, CAMERA.panelShift * w, 0, w, h); cam.updateMatrixWorld();
    const list = jobs.filter((j) => j.def.kind !== 'core');
    list.forEach((j, i) => {
      const k = (i / (list.length - 1)) * 2 - 1, y = h * (0.545 + k * 0.415), x = w * (0.115 + 0.075 * Math.sqrt(Math.max(0, 1 - k * k * 0.86)));
      ray.setFromCamera(ndc.set((x / w) * 2 - 1, 1 - (y / h) * 2), cam);
      const p = vec();
      if (ray.ray.intersectPlane(floor, p)) { j.arcX = p.x - center.x; j.arcZ = p.z - center.z; }
    });
  }

  /* ---- 文字 ---- */
  const labels = new Map<HTMLElement, LabelState>();
  const forgetSizes = () => labels.forEach((l) => { l.w = 0; });
  const projected = vec();
  type Box = readonly [number, number, number, number];
  /** alongside: 0 は星の下、1 は星の右 */
  function place(el: HTMLElement, at: THREE.Vector3, opacity: number, gap: number, taken: Box[], keep: boolean, alongside = 0) {
    const w = stage.clientWidth, h = stage.clientHeight;
    let l = labels.get(el);
    if (!l) labels.set(el, l = { w: 0, h: 0, mode: '', opacity: 0 });
    const mode = stage.dataset.view ?? '';
    if (!l.w || l.mode !== mode) { l.w = el.offsetWidth; l.h = el.offsetHeight; l.mode = mode; }
    projected.copy(at).project(camera);
    const x = ((projected.x + 1) / 2) * w, y = ((1 - projected.y) / 2) * h, s = alongside;
    const left = (x - l.w / 2) * (1 - s) + (x + gap + 6) * s, top = (y + gap) * (1 - s) + (y - l.h / 2) * s;
    const box: Box = [left, top, left + l.w, top + l.h];
    if (opacity > 0.02) {
      const hidden = !keep && (box[0] < railWidth() || taken.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]));
      if (hidden) opacity = 0; else taken.push(box);
    }
    l.opacity += (opacity - l.opacity) * (keep || calm ? 1 : 0.2);
    const visible = l.opacity > 0.02;
    el.style.visibility = visible ? 'visible' : 'hidden';
    el.style.opacity = String(Math.min(1, l.opacity));
    el.style.pointerEvents = l.opacity > 0.4 ? 'auto' : 'none';
    if (visible) el.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
  }

  /* ---- 1 フレーム ---- */
  const viewScale = 2 * Math.tan(THREE.MathUtils.degToRad(CAMERA.fov / 2));
  const pxOf = (size: number, p: THREE.Vector3) => (size * stage.clientHeight) / (viewScale * camera.position.distanceTo(p));

  function drawPlanets(taken: Box[], inside: number) {
    const inSky = view.at === 'sky';
    const order = inSky ? [...byPriority].sort((a, b) => b.glow.target - a.glow.target) : byPriority;
    for (const p of order) {
      const at = orbitAt(p), pos = at.clone(), away = p === home ? 0 : p.push.value;
      if (away > 0.001) { const d = pos.clone().sub(center).setY(0); pos.addScaledVector(d.normalize(), away * PLANET.retreat); }
      pos.y += waves.height(at) * 0.7;
      const size = p.radius * Math.max(0.001, p.knock.value) * (1 + p.glow.value * p.grow) * (p === home ? 1 + PLANET.enter * inside : Math.max(0.001, 1 - away));
      p.px = pxOf(size, pos);
      p.body.group.position.copy(pos);
      p.body.group.scale.setScalar(size);
      p.body.group.visible = away < 0.99;
      p.body.halo.material.opacity = Math.max(0, p.glow.value) * 0.9 * (p === home ? Math.max(0, 1 - inside * 3) : 1);
      p.body.halo.scale.setScalar(0.8 + 0.2 * p.glow.value);
      p.body.pose(0.25 + Math.sin(turnTime * 0.12 + p.angle) * 0.28, Math.sin(turnTime * 0.3) * 0.45);
      const opacity = p === home ? (inSky ? 1 - clamp(inside * 1.5, 0, 1) : 0) : 1 - clamp(away * 1.5, 0, 1);
      place(p.def.label, pos, opacity, p.px + 2, taken, inSky && p.glow.target > 0);
    }
  }

  function drawJobs(taken: Box[], inside: number, side: number) {
    for (const j of jobs) {
      const s = j.show.value, x = j.x + (j.arcX - j.x) * side, z = j.z + (j.arcZ - j.z) * side;
      const opacity = clamp(s * 1.6 - 0.6, 0, 1);
      if (j.def.kind === 'core') { place(j.def.label, near(0, 0.95), opacity * (1 - side), -8, taken, true); continue; }
      const pos = near(x * s, z * s);
      pos.y += waves.height(near(x, z)) * 0.45 * (1 - side * 0.6);
      const size = Math.max(0.001, j.size * Math.min(1.25, s) * j.knock.value * (1 - side * 0.3));
      j.star?.position.copy(pos);
      j.star?.scale.setScalar(size);
      if (j.line) {
        const line = j.line.geometry.attributes.position;
        for (let i = 0; i < LINE_POINTS; i++) {
          const k = i / (LINE_POINTS - 1), v = near(x * s * k, z * s * k);
          line.setXYZ(i, v.x, waves.height(v) * 0.35, v.z);
        }
        line.needsUpdate = true;
        j.line.visible = s > 0.01;
        j.line.material.opacity = (j.def.lit ? 0.8 : 0.28) * (1 - side * 0.6);
      }
      place(j.def.label, pos, opacity, pxOf(size, pos) + 1, taken, true, side);
    }
    const r = JOB_ORBIT.cost.radius * Math.max(0, inside), points = costRing.geometry.attributes.position;
    for (let i = 0; i <= 180; i++) {
      const a = (i / 90) * Math.PI, v = near(Math.cos(a) * r * 1.12, Math.sin(a) * r);
      points.setXYZ(i, v.x, waves.height(v) * 0.35, v.z);
    }
    points.needsUpdate = true;
    costRing.visible = inside > 0.01;
    costRing.material.opacity = clamp(inside, 0, 1);
  }

  const cost = jobs.find((j) => j.def.kind === 'cost')!;
  const others = planets.filter((p) => p !== home);
  let frame = 0, last = 0, turnTime = 0, slowFor = 0;
  function tick(t: number) {
    frame = requestAnimationFrame(tick);
    const raw = last ? (t - last) / 1000 : 1 / 60, dt = Math.min(0.04, raw);
    last = t;
    easeLoad(raw);
    now += dt;
    if (!paused && !calm) turnTime += dt;
    for (let k = 0; k < 2; k++) for (const s of springs) s.step(dt / 2, now, calm);
    if (view.at === 'sky' && !drag && !pointerInside && !paused && !calm && now - viewSince > DRIFT.after) spin += dt * DRIFT.speed;
    waves.tick(now);
    advanceShot();
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.position.copy(shot.p);
    camera.lookAt(shot.t);
    camera.setViewOffset(w, h, shot.shift * w, 0, w, h);
    camera.updateMatrixWorld();
    stage.style.setProperty('--panel', shot.panel.toFixed(4));

    const away = others.reduce((sum, p) => sum + p.push.value, 0) / others.length, inside = Math.max(0, cost.show.value), side = clamp(arc.value, 0, 1);
    const taken: Box[] = [];
    sky.update(away, side, center);
    drawPlanets(taken, inside);
    drawJobs(taken, inside, side);
    renderer.render(scene, camera);
  }
  /** 描くのが追いつかない端末では、解像度を段階的に下げる */
  function easeLoad(raw: number) {
    slowFor = raw > 1 / 40 && raw < 0.2 ? slowFor + raw : Math.max(0, slowFor - raw * 2);
    if (slowFor < 1.2 || pixelRatio <= 0.8) return;
    slowFor = 0;
    pixelRatio = uPx.value = Math.max(0.8, pixelRatio * 0.8);
    renderer.setPixelRatio(pixelRatio);
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    forgetSizes();
    if (view.at === 'screen') layArc();
    if (!flight) settle();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  document.fonts?.ready.then(forgetSizes);

  /* ---- 触れる・押す・回す ---- */
  let drag: { x: number; moved: number; spin: number } | null = null;
  const planetAt = (x: number, y: number) => {
    if (view.at !== 'sky') return -1;
    let best = 1, hit = -1;
    planets.forEach((p, i) => {
      projected.copy(p.body.group.position).project(camera);
      const d = Math.hypot(((projected.x + 1) / 2) * stage.clientWidth - x, ((1 - projected.y) / 2) * stage.clientHeight - y) / Math.max(24, p.px);
      if (d < best) { best = d; hit = i; }
    });
    return hit;
  };
  const lightUp = () => planets.forEach((p, i) => p.glow.to(i === hovered || i === listed ? 1 : 0, now));
  function hover(i: number) {
    if (i === hovered) return;
    hovered = i;
    lightUp();
    canvas.style.cursor = i >= 0 ? 'pointer' : view.at === 'sky' ? 'grab' : 'default';
    o.onHover(i);
  }
  stage.addEventListener('pointerenter', () => { pointerInside = true; }, listen);
  stage.addEventListener('pointerleave', () => { pointerInside = false; hover(-1); }, listen);
  canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, moved: 0, spin }; }, listen);
  addEventListener('pointermove', (e) => {
    if (drag) {
      const d = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(d));
      if (view.at === 'sky' && drag.moved > 5) spin = drag.spin - d * 0.006;
    } else hover(e.target === canvas ? planetAt(e.clientX, e.clientY) : -1);
  }, listen);
  addEventListener('pointercancel', () => { drag = null; }, listen);
  addEventListener('pointerup', (e) => {
    const tapped = drag && drag.moved <= 5;
    drag = null;
    if (!tapped) return;
    const i = planetAt(e.clientX, e.clientY);
    if (i >= 0) { o.onPick(i); return; }
    const p = vec();
    ray.setFromCamera(ndc.set((e.clientX / stage.clientWidth) * 2 - 1, 1 - (e.clientY / stage.clientHeight) * 2), camera);
    if (ray.ray.intersectPlane(floor, p)) emit(p, WAVE.touch);
    if (view.at === 'screen') o.onAway();
  }, listen);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!disposed) o.onLost(); }, listen);

  /* ---- 読み込み ---- */
  let fullAsked = false;
  function loadFull() {
    if (fullAsked || !home.def.full) return;
    fullAsked = true;
    factory.load(home.def.full, true).then(async (model) => {
      if (disposed) return;
      await renderer.compileAsync(model, camera, scene);
      if (!disposed) home.body.setModel(model);
    }).catch(() => { fullAsked = false; });
  }
  settle();
  Promise.all(planets.map(async (p) => {
    // 1 体が読めなくても、ほかの惑星と文字は出す
    const model = await factory.load(p.def.lite, p.def.lit).catch(() => null);
    if (model && !disposed && !(p === home && fullAsked)) p.body.setModel(model);
  }))
    .then(() => (disposed ? null : renderer.compileAsync(scene, camera)))
    .then(() => {
      if (disposed) return;
      frame = requestAnimationFrame(tick);
      emit(vec(), WAVE.arrive);
      o.onReady();
    })
    .catch(() => { if (!disposed) o.onLost(); });

  return {
    setView(next) {
      const prev = view;
      view = next;
      viewSince = now;
      hover(-1);
      if (next.at === 'industry' && prev.at === 'sky') {
        loadFull();
        const k = entered++ ? REPEAT : 1;
        center.copy(orbitAt(home));
        home.knock.knock();
        emit(center, WAVE.enterLit);
        fly(FLY.enter * k);
        for (const p of others) p.push.to(1, now + ENTER.planetLeave(orbitAt(p).distanceTo(center), WAVE_SPEED));
        for (const j of jobs) { const wait = ENTER.jobAppear(j.distance, WAVE_SPEED) * k; j.show.to(1, now + wait); o.onChime(j.index, wait); }
      } else if (next.at === 'sky' && prev.at !== 'sky') {
        emit(center.clone(), WAVE.home);
        for (const j of jobs) j.show.to(0, now + HOME.jobFold(j.distance));
        for (const p of others) p.push.to(0, now + HOME.planetReturn(orbitAt(p).distanceTo(center)));
        arc.to(0, now);
        fly(FLY.home);
      } else if (next.at === 'screen') {
        const j = jobs[next.job], first = prev.at !== 'screen';
        if (prev.at === 'screen' && prev.job === next.job) return;
        j.knock.knock();
        emit(first ? near(j.x, j.z) : near(j.arcX, j.arcZ), WAVE.job);
        o.onChime(next.job, 0);
        if (first) { layArc(); arc.to(1, now); fly(FLY.open); }
      } else if (next.at === 'industry' && prev.at === 'screen') {
        arc.to(0, now + 0.1);
        fly(FLY.close);
      }
    },
    knockIndustry(i) { planets[i].knock.knock(); emit(orbitAt(planets[i]), planets[i].def.lit ? WAVE.enterLit : WAVE.enterDim); },
    knockJob(i) { const j = jobs[i], arcOpen = view.at === 'screen'; j.knock.knock(); emit(near(arcOpen ? j.arcX : j.x, arcOpen ? j.arcZ : j.z), WAVE.jobDim); },
    highlight(i) { if (i === listed) return; listed = i; lightUp(); if (i >= 0 && planets[i] === home) loadFull(); },
    setPaused(p) { paused = p; },
    dispose() {
      disposed = true;
      abort.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      scene.traverse((x) => {
        if (!(x instanceof THREE.Mesh || x instanceof THREE.Line || x instanceof THREE.Points || x instanceof THREE.Sprite)) return;
        x.geometry.dispose();
        for (const m of [x.material].flat() as THREE.Material[]) { if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose(); m.dispose(); }
      });
      // three.js が全体で共有する DFG LUT を手放す（理由は stage.ts の dispose と同じ。残すと前のレンダラーがメモリに残る）
      (renderer.properties.get(starMat.lit) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value?.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
