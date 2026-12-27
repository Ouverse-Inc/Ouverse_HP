/* スマホ・タブレットの惑星儀。24 業種の球が 1 つの輪に載り、選んでいる球が手前へ出る。
   画面での位置は layout()（CSS の --R・--foot と同じ値）で決め、遠近は変えずに、写した絵を拡大して合わせる。
   文字は DOM。ここは絵と、球の位置だけを受け持つ */

import * as THREE from 'three';
import { EYES, HERO, HERO_AT, LOOP, placeOf } from '../gate';
import { createLoader, type Model, type Read } from '../loader';
import { popped, rimOf } from '../mark';
import { createMetals } from '../metals';
import { SPACE } from '../palette';
import { bakeRoom } from '../studio';
import { clamp, Drift, mix, Track } from '../time';
import { addLights, createRailMaterial, createShapes, makeBall, makeBase, makeGrid, makeMountains, makePlate, makeRail, makeRing, makeShadows, makeSprites, makeSun, rad, standing, type Path } from './parts';
import { WAVE_SPEED, Waves } from './waves';

/** 構図と手ざわりの値 */
const SKY = {
  fov: EYES.palm.fov, eye: EYES.palm.at, look: EYES.palm.look,
  /** 光を当てる所・マス目の中心の z */
  plate: 3, grid: 1.5,
  /** 内の輪・業種の載る輪・手前へ出る距離・輪の向き（度）。金の球が手前の球の真後ろに来ないように、右奥へずらす */
  inner: LOOP.inner, ring: LOOP.ring, face: HERO.turn,
  /** 手前の球の半径 */
  hero: HERO.r,
  sun: { r: 1.06, y: 1.36, sunk: -1.2 },
  /** 指を、手前の球の半径の何倍動かすと、隣の業種になるか */
  step: 1.5,
  /** 放した速さの何秒ぶん先まで回るか・一度に回る数 */
  fling: 0.2, far: 9,
};
/** ばね [強さ, 抑え] */
const SPRING = { turn: [62, 15.6], press: [420, 22], sink: [46, 13.5], rise: [90, 15], glow: [120, 20], gone: [90, 17] } as const;
/** 押し込んだときの大きさと、放したときに足す速さ */
const PRESS = { size: 0.925, kick: 2.4 };
/** 業種に入る・入口へ戻る動き（ms）。base・rail・sink は始まり、leave は波が着くまでの時間の何倍で退くか */
const OPEN = { fly: 1020, wait: 60, sink: 20, base: 140, rail: 300, grow: 620, leave: 0.34, home: 850, back: 60, each: 35, again: 0.7 };
/** 入口が現れる動き。輪が明るくなった後、波が手前の球の足元から広がる。swell: 球がふくらむばね / each: 波が着くまでの時間の何倍で、球が出るか */
const FIRST = { swell: [74, 14], wave: 0.9, each: 0.34, sun: 60, life: 1700 } as const;
/** 金の球の写り込み: 傾ける角度（PC の版の見下ろす角度 30 度との差）と、にじみの代わりに足す明るさ */
const GOLD = { tilt: 10, veil: ['.046, .023, .003', '.068, .047, .008'] } as const;
/** 業種の印。球が上がり始めてから出るまで・業種に入るときに消える・戻るときに出るまで（ms） / least: 遠い球での大きさ（手前の球を 1 として） */
const MARK = { wait: 300, ms: 240, gone: 90, back: 430, least: 18 / 34 };
/** 触っていない間も動かす時間と、動きが収まるのを待つ時間（ms） */
const IDLE = 6000, REST = 1200, LATE = 300;
/** 動く間・止まった後の細かさの上限と、遅いときに下げてよい所（動く間）。mid・low は、記憶の少ない端末 */
const DPR = { high: { move: 3, still: 3, least: 1.5 }, mid: { move: 1.5, still: 2, least: 1 }, low: { move: 1, still: 1.5, least: 1 } } as const;
const inOut = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2), outCubic = (x: number) => 1 - (1 - clamp(x)) ** 3;

export type Tier = keyof typeof DPR;
/** 手前の球の置き場所（px）: 中心の x・足元の y・半径 */
export interface Spot { x: number; foot: number; R: number }
export interface Layout { width: number; height: number; sky: Spot; industry: Spot; /** 台から業務の並びへ伸びるレール */ rail: { path: Path; width: number } | null }
interface Options {
  canvas: HTMLCanvasElement; count: number; start: number; tier: Tier;
  /** 動きを減らす */ calm: boolean;
  modelUrl(i: number): string; atlasUrl: string;
  /** 業種の印。無い業種は null */ marks: readonly (HTMLElement | null)[];
  /** ファイルを読む */ read: Read;
  /** 入口の始め方（用意ができた時に聞く）。wave: 盤だけを見せておき、arrive で波が広がって球が現れる / still: 球がそろった姿から */ first(): 'wave' | 'still';
  /** 模型を待つのをやめる時 */ cut: Promise<void>;
  /** 手前に来ている番号（小数。24 を超えることも、負のこともある） */ onMove(position: number): void;
  /** 入口の波の先端の半径。0 は、波を待っている */ onFront(radius: number): void;
  onLost(): void;
}

/** 遠くの球の絵を texture に読む。色はそのまま（透ける所を先に掛けない） */
async function loadAtlas(texture: THREE.Texture<ImageBitmap>, url: string, read: Read) {
  texture.image = await createImageBitmap(new Blob([await read(url)], { type: 'image/webp' }), { imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  texture.flipY = false;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
}

export type Sky = Awaited<ReturnType<typeof createSky>>;
export async function createSky({ canvas, count: N, start, tier, calm, modelUrl, atlasUrl, marks, read, first, cut, onMove, onFront, onLost }: Options) {
  const loader = createLoader(read), atlas = new THREE.Texture<ImageBitmap>(), drawn = loadAtlas(atlas, atlasUrl, read);
  const wrap = (d: number) => ((((d + N / 2) % N) + N) % N) - N / 2, wrapN = (i: number) => ((Math.round(i) % N) + N) % N;
  /** 輪の上の位置。d: 手前から何番目か（小数） */
  const place = (d: number) => {
    const p = placeOf(d);
    return { ...p, yaw: 0.22 - Math.cos(p.a - rad(SKY.face)) * 0.5 };
  };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  renderer.debug.checkShaderErrors = false;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.25;
  const room = bakeRoom(renderer), scene = new THREE.Scene(), metals = createMetals(GOLD.veil), waves = new Waves(), shapes = createShapes(), rings = [...SKY.inner, SKY.ring];
  scene.background = new THREE.Color(SPACE);
  scene.fog = new THREE.Fog(SPACE, 15.5, 36);
  scene.environment = room.texture;
  scene.environmentIntensity = 0.55;
  addLights(scene, [0, 0, SKY.plate]);
  // 金の球は、PC の版を見下ろす角度で写り込みを見る。この版は目が低く、そのままだと上の光の板が写らず、鈍い
  metals.gold.envMap = room.texture;
  metals.gold.envMapIntensity = 0.55;
  metals.gold.envMapRotation.x = rad(GOLD.tilt);
  const plate = makePlate([0, 0, SKY.plate]), grid = makeGrid(waves, SKY.grid), hills = makeMountains(), sun = makeSun(scene, metals, metals.gold, SKY.sun.r, SKY.sun.y);
  const ringMetals = rings.map((r, i) => { const m = (i % 2 ? metals.steel : metals.brass).clone(); m.transparent = true; scene.add(makeRing(r, m)); return m; });
  scene.add(plate, grid.mesh, hills.group);
  const shadows = makeShadows(scene, N), sprites = makeSprites(scene, atlas, N), base = makeBase(scene, metals, SKY.hero), railMaterial = createRailMaterial();
  /** 3D で描く球。手前と両隣だけ。ほかは絵 */
  const slots = Array.from({ length: 3 }, () => ({ ball: makeBall(scene, shapes, metals, rings, sun.inGlass), i: -1, fade: 0 }));
  let rail: ReturnType<typeof makeRail> | null = null;

  const camera = new THREE.PerspectiveCamera(SKY.fov, 1, 0.1, 90);
  camera.position.set(SKY.eye[0], SKY.eye[1], SKY.eye[2]);
  camera.lookAt(SKY.look[0], SKY.look[1], SKY.look[2]);
  camera.updateMatrixWorld();
  const zoom = 1 / Math.tan(rad(SKY.fov / 2)), v = new THREE.Vector3(), { x: heroX, z: heroZ } = HERO_AT;
  const depthOf = (x: number, y: number, z: number) => -v.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z;
  const hero = { depth: depthOf(heroX, standing(SKY.hero), heroZ), at: new THREE.Vector3(heroX, standing(SKY.hero), heroZ).project(camera), foot: new THREE.Vector3(heroX, 0, heroZ).project(camera) };

  /* ---- 状態。時計 now は、描いている間だけ進む（ms） ---- */
  let now = 0, last = 0, frame = 0, until = 0, ready = false, hidden = false, still = false, disposed = false, opened = 0;
  let stage: 'sky' | 'industry' = 'sky', target = start, dragging = false, grabbed = start, box: Layout | null = null;
  const position = new Track(start), press = new Track(1), sunk = new Track(0), rise = new Track(0), glow = new Track(0), fly = new Track(0), grown = new Track(0), turn = new Drift(), gone = Array.from({ length: N }, () => new Track(1)), tags = gone.map(() => new Track(1));
  let idle = 0;
  /** 遠くの球の絵の濃さ。描き始めた後に届いたら、薄く替える */
  const far = new Track(0);
  drawn.then(() => { if (ready) { far.ease(1, now, LATE); wake(LATE); } else far.set(1, now); }, () => { if (!disposed) onLost(); });
  /** 入口が現れる波の始まった時刻。held: 盤だけを見せて待っている */
  let entry: number | 'held' | null = null;
  turn.to(0, 0, 0);
  const spring = (t: Track, to: number, [k, c]: readonly [number, number], at = now, kick = 0) => { if (calm) t.set(to, at); else t.spring(to, at, k, c, kick); };

  const density = { ...DPR[tier] } as { move: number; still: number; least: number }, ratio = () => Math.min(devicePixelRatio, still ? density.still : density.move);
  function size() { if (!box) return; renderer.setPixelRatio(ratio()); renderer.setSize(box.width, box.height, false); }
  function wake(ms: number) {
    until = Math.max(until, now + ms);
    if (still) { still = false; if (ratio() !== renderer.getPixelRatio()) size(); }
    if (!frame && ready && !hidden && !disposed) { last = 0; frame = requestAnimationFrame(tick); }
  }
  /** 触っていない間のゆっくりした動きを、あと少し続ける */
  function drift() { if (!calm) { idle = now + IDLE; turn.to(1, now, 450); } wake(REST); }

  /** 画面の割り付けに合わせて、写した絵を拡大してずらす。k: 0 入口 〜 1 業種 */
  let scale = 1;
  function frameTo(k: number) {
    if (!box) return;
    const at = ({ x, foot, R }: Spot) => { const s = (R * hero.depth) / (SKY.hero * zoom); return { s, x: x - hero.at.x * s, y: foot + hero.foot.y * s }; }, a = at(box.sky), b = at(box.industry);
    scale = a.s * (b.s / a.s) ** k;
    camera.setViewOffset(scale * 2, scale * 2, scale - mix(a.x, b.x, k), scale - mix(a.y, b.y, k), box.width, box.height);
  }
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  /** 画面の px を、盤の上の位置へ */
  function onPlate(x: number, y: number, k = fly.at(now)) {
    if (!box) return null;
    frameTo(k);
    ray.setFromCamera(new THREE.Vector2((x / box.width) * 2 - 1, 1 - (y / box.height) * 2), camera);
    const p = ray.ray.intersectPlane(floor, new THREE.Vector3());
    frameTo(fly.at(now));
    return p;
  }

  /* ---- 模型。手前に来るものと、その両隣だけを読む ---- */
  const models = new Map<number, Model | null>();
  function want(i: number) {
    const k = wrapN(i);
    if (!models.has(k)) models.set(k, null);
    return loader.load(modelUrl(k)).then((m) => { if (!models.get(k)) { models.set(k, m); wake(600); } });
  }
  const quietly = (p: Promise<unknown>) => { p.catch(() => { /* 読めない間は、絵のまま */ }); };
  /** i 番と両隣の模型。業種へ直に来た人には、その業種を見せてから両隣を読む */
  let arrived = false;
  function around(i: number) { if (!arrived) { quietly(want(i)); return; } const beside = () => { quietly(want(i + 1)); quietly(want(i - 1)); }; void want(i).then(beside, beside); }

  /* ---- 業種の印 ---- */
  interface Ball { x: number; y: number; r: number; depth: number }
  /** 球の、画面での中心と半径（px） */
  function shotOf(x: number, y: number, z: number, r: number): Ball {
    const depth = depthOf(x, y, z);
    v.set(x, y, z).project(camera);
    return { x: ((v.x + 1) / 2) * (box?.width ?? 0), y: ((1 - v.y) / 2) * (box?.height ?? 0), r: (r * zoom * scale) / depth, depth };
  }
  const written = new Map<HTMLElement, string>();
  /** 印を球の縁に置く。手前の球に触れる所では消す */
  function putMarks(balls: readonly Ball[]) {
    if (!box) return;
    const gold = shotOf(0, mix(SKY.sun.y, SKY.sun.sunk, clamp(sunk.at(now))), 0, SKY.sun.r);
    marks.forEach((el, i) => {
      if (!el) return;
      const ball = balls[i], { x, y } = rimOf(ball), size = clamp(ball.r / box!.sky.R, MARK.least, 1), half = 17 * size, k = tags[i].at(now) * clamp(gone[i].at(now));
      const open = [...balls, gold].reduce((m, b) => (b === ball || b.depth > ball.depth ? m : Math.min(m, clamp((Math.hypot(b.x - x, b.y - y) - b.r - half) / (half * 0.4)))), 1), shown = k * open;
      const style = shown < 0.02 || x < -half || x > box!.width + half ? 'visibility: hidden' : `visibility: visible; opacity: ${shown.toFixed(3)}; transform: translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(size * popped(k, calm)).toFixed(3)})`;
      if (written.get(el) !== style) { written.set(el, style); el.style.cssText = style; }
    });
  }

  /* ---- 1 コマ ---- */
  const order = Array.from({ length: N }, (_, i) => i);
  function pose(dt: number) {
    const at = position.at(now), away = clamp(sunk.at(now)), /** 入口では、盤の明るさを落とさない（読み込みの盤から、そのまま替わる） */ dim = entry === null ? away : 0, born = entry === null ? undefined : entry === 'held' ? 0 : clamp((now - entry - 40) / 160), pushed = press.at(now), lit = clamp(glow.at(now)), drawnTo = clamp(far.at(now)), sway = Math.sin((turn.at(now) / 9000) * Math.PI) * 0.2, balls: Ball[] = [], d = order.map((_, i) => wrap(i - at)), near = d.map((x) => Math.abs(x) < 1.62);
    frameTo(fly.at(now));
    for (const s of slots) if (s.i >= 0 && !near[s.i]) { s.i = -1; s.ball.root.visible = s.ball.twin.visible = false; }
    // 遠い球から描く
    [...order].sort((a, b) => Math.abs(d[b]) - Math.abs(d[a])).forEach((i, n) => {
      const p = place(d[i]), main = Math.abs(d[i]) < 0.5, here = clamp(gone[i].at(now), 0, 1.2), model = models.get(i);
      let slot = slots.find((s) => s.i === i);
      if (!slot && near[i] && model) { slot = slots.find((s) => s.i < 0); if (slot) { slot.i = i; slot.ball.setModel(model); slot.fade = calm ? 0 : 1; } }
      const up = waves.height(p.x, p.z) * 0.2 * (1 - away * 0.5) - (main ? (1 - pushed) * 0.9 : 0), k = here * (main ? pushed : 1), slide = entry === null ? here : 1, x = p.x * (1 + (1 - slide) * 0.22), z = p.z + (main ? 0 : (slide - 1) * 0.8); // 入口では、印のある所でふくらむ
      balls[i] = shotOf(x, (standing(p.r) + up) * Math.min(1, k), z, p.r * k);
      if (slot) {
        slot.ball.put(x, z, p.r, up, k, p.yaw + sway * (0.4 + 0.6 * p.front));
        slot.ball.light(main ? lit * p.front * 0.8 : 0, main ? clamp((1 - pushed) / 0.08) : 0, main ? born : undefined);
        slot.fade = Math.max(0, slot.fade - dt / 260);
      }
      sprites.put(n, i, x, z, p.r * k, (slot ? slot.fade ** 1.5 : 1) * drawnTo, up);
      shadows.put(n, x, z, Math.max(0.0001, p.r * Math.min(1, k) * (slot ? 1 : drawnTo)));
    });
    sprites.done();
    shadows.done();
    putMarks(balls);
    sun.put(mix(SKY.sun.y, SKY.sun.sunk, away), away, entry === null ? { x: heroX, z: heroZ } : { x: 0, z: 0 });
    if (entry !== null) onFront(entry === 'held' ? 0 : ((now - entry) / 1000) * WAVE_SPEED);
    if (typeof entry === 'number' && now - entry > FIRST.life) entry = null;
    grid.uniforms.uRest.value = mix(1, 0.62, dim);
    grid.uniforms.uHot.value.set(heroX, heroZ, lit * 0.8);
    for (const m of ringMetals) m.opacity = mix(1, 0.4, dim);
    hills.lines.color.setScalar(mix(1, 0.7, away));
    base.put(heroX, heroZ, clamp(rise.at(now), 0, 1.06));
    rail?.grow(clamp(grown.at(now)));
  }
  const draw = () => renderer.render(scene, camera);

  /** 描いた数・遅れた数・一番長い間（検査で読む） */
  const seen = { frames: 0, late: 0, longest: 0 };
  let slow = 0;
  function count(raw: number) {
    if (raw >= 500) return;
    seen.frames++;
    if (raw > 34) seen.late++;
    seen.longest = Math.max(seen.longest, raw);
    // 遅い状態が続いたら、細かさを 1 段下げる。動きの途中では変えない
    slow = raw > 1000 / 42 && now <= until ? slow + raw : Math.max(0, slow - raw * 2);
    if (slow < 800 || ratio() <= density.least || dragging || Math.abs(position.at(now) - target) > 0.01 || Math.abs(fly.at(now) - fly.to) > 0.001) return;
    slow = 0;
    density.move = Math.max(density.least, ratio() - 0.5);
    density.still = Math.max(1.5, Math.min(devicePixelRatio, density.still) - 0.5);
    size();
  }
  /** 描く輪は 1 本だけ。描いている間は frame を -1 にして、途中の wake() がもう 1 本始めないようにする */
  function tick(t: number) {
    frame = -1;
    const raw = last ? t - last : 1000 / 60, quiet = !dragging && now > until;
    // 触っていない間は、1 秒に 30 コマ
    if (quiet && last && raw < 29) { frame = requestAnimationFrame(tick); return; }
    last = t;
    const dt = Math.min(50, raw);
    now += dt;
    count(raw);
    if (now > idle) turn.to(0, now, 450);
    waves.tick(now / 1000);
    pose(dt);
    onMove(position.at(now));
    draw();
    if (dragging || now <= Math.max(until, idle + REST)) { frame = requestAnimationFrame(tick); return; }
    // 動きが終わったら止まる。止まった絵の方を細かくする端末では、描き直す
    still = true;
    if (ratio() !== renderer.getPixelRatio()) { size(); draw(); }
    frame = last = 0;
  }

  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); frame = 0; ready = false; onLost(); };
  canvas.addEventListener('webglcontextlost', lost);
  const emit = (x: number, z: number, strength: number) => { if (!calm) waves.emit(x, z, strength); };

  const sky = {
    seen,
    get position() { return position.at(now); },
    get target() { return wrapN(target); },
    get running() { return !!frame; },
    layout(next: Layout) {
      box = next;
      size();
      rail?.dispose();
      rail = next.rail && makeRail(scene, railMaterial, next.rail.path, next.rail.width, (x, y) => onPlate(x, y, 1));
      if (ready) { pose(0); draw(); wake(50); }
    },
    /** 手前と両隣の模型と、遠くの球の絵まで読めたら、描き始める。間に合わなければ、手前の 1 つで始める。inside: 業種の中から始めるので、手前の 1 つだけ待つ */
    async begin(inside: boolean) {
      const main = want(target).catch(() => { /* 読めなければ、絵の球のまま */ });
      await Promise.race([Promise.allSettled(inside ? [main] : [main, want(target + 1), want(target - 1), drawn]), cut.then(() => main)]);
      if (disposed) return;
      // 業種に入るときに初めて出る台とレールも、ここで 1 度描いておく
      const warm = makeRail(scene, railMaterial, [[0, 0], [1, 1]], 1, () => new THREE.Vector3());
      waves.tick(0);
      pose(0);
      base.put(heroX, heroZ, 1);
      warm.grow(1);
      await renderer.compileAsync(scene, camera);
      if (disposed) return;
      draw();
      warm.dispose();
      for (const s of slots) s.fade = 0;
      if (first() === 'wave' && !calm && !inside) { entry = 'held'; for (const g of [...gone, ...tags]) g.set(0, now); sunk.set(1, now); }
      pose(0);
      draw();
      ready = true;
    },
    /** 盤が見えたとき */
    arrive() {
      arrived = true;
      if (stage === 'industry') { around(target); return; }
      if (entry === 'held') {
        entry = now += 1; // 引いておいた時刻と同じだと、引く前の姿から動き出す
        emit(heroX, heroZ, FIRST.wave);
        gone.forEach((g, i) => { const p = place(wrap(i - position.at(now))), from = now + (Math.hypot(p.x - heroX, p.z - heroZ) / WAVE_SPEED) * 1000 * FIRST.each; spring(g, 1, FIRST.swell, from); tags[i].ease(1, from + MARK.wait, MARK.ms); });
        spring(sunk, 0, SPRING.sink, now + FIRST.sun);
        wake(FIRST.life);
      } else if (first() !== 'wave') emit(0, 0, 0.8);
      spring(glow, 1, SPRING.glow);
      around(target);
      drift();
    },
    drift,

    /* ---- 指で回す ---- */
    grab() { if (stage !== 'sky') return; grabbed = position.at(now); position.set(grabbed, now); dragging = true; wake(REST); },
    drag(dx: number) { if (dragging && box) position.set(grabbed - dx / (SKY.step * box.sky.R), now); },
    /** speed: 指の速さ（px/秒） */
    release(speed: number) {
      if (!dragging || !box) return;
      dragging = false;
      const at = position.at(now), kick = clamp(-speed / (SKY.step * box.sky.R), -30, 30);
      target = Math.round(at + clamp(kick * SKY.fling, -SKY.far, SKY.far));
      position.set(at, now);
      spring(position, target, SPRING.turn, now, kick);
      around(target);
      drift();
    },
    /** i 番の業種を手前へ。近いときはばね、遠いときは輪を回す */
    to(i: number, jump = false) {
      dragging = false;
      const at = position.at(now), d = wrap(i - at), far = Math.abs(d) > 2.2, ms = 420 + 55 * Math.abs(d);
      target = Math.round(at + d);
      if (jump || calm) position.set(target, now);
      else if (far) position.ease(target, now, ms, inOut);
      else spring(position, target, SPRING.turn);
      around(target);
      drift();
      if (far) wake(ms + 200);
    },
    /** 目盛りを指でなぞる間。at は 0〜23 の小数 */
    scrub(to: number) { dragging = true; const at = position.at(now), next = at + wrap(to - at) * 0.5; position.set(next, now); target = Math.round(next); wake(REST); },
    scrubEnd(i: number) { sky.to(i); },

    /* ---- 押す ---- */
    press(down: boolean) { spring(press, down ? PRESS.size : 1, SPRING.press); wake(REST); },
    ripple(x: number, y: number) { const p = onPlate(x, y); if (p) emit(p.x, p.z, 0.5); wake(1800); },
    /** 画面の (x, y) にある業種。無ければ -1 */
    hit(x: number, y: number) {
      if (!box) return -1;
      let best = 1, found = -1;
      frameTo(fly.at(now));
      for (const i of order) {
        const p = place(wrap(i - position.at(now))), h = standing(p.r), depth = depthOf(p.x, h, p.z);
        v.set(p.x, h, p.z).project(camera);
        const far = Math.hypot(((v.x + 1) / 2) * box.width - x, ((1 - v.y) / 2) * box.height - y) / Math.max(24, (p.r * zoom * scale) / depth + 4);
        if (far < best) { best = far; found = i; }
      }
      return found;
    },

    /* ---- 段の移り変わり ---- */
    /** 業種に入る。波が手前の球の足元から広がり、ほかの球と金の球が退いて、台が上がり、レールが伸びる */
    open(jump = false) {
      const k = opened++ ? OPEN.again : 1, skip = jump || calm;
      stage = 'industry';
      dragging = false;
      entry = null;
      for (const t of tags) if (skip) t.set(0, now); else t.ease(0, now, MARK.gone);
      if (skip) {
        gone.forEach((g, i) => g.set(i === wrapN(target) ? 1 : 0, now));
        for (const t of [sunk, rise, fly, grown]) t.set(1, now);
      } else {
        emit(heroX, heroZ, 1.1);
        press.spring(1, now, ...SPRING.press, PRESS.kick);
        gone.forEach((g, i) => { const d = wrap(i - target), p = place(d); if (Math.round(d)) spring(g, 0, SPRING.gone, now + ((Math.hypot(p.x - heroX, p.z - heroZ) / WAVE_SPEED) * 1000) * OPEN.leave * k); else spring(g, 1, SPRING.gone); /* 波を待つ間に押されたら、手前の球もまだ出ていない */ });
        spring(sunk, 1, SPRING.sink, now + OPEN.sink);
        spring(rise, 1, SPRING.rise, now + OPEN.base * k);
        grown.set(0, now).ease(1, now + OPEN.rail * k, OPEN.grow * k, outCubic);
        fly.ease(1, now + OPEN.wait * k, OPEN.fly * k, inOut);
      }
      spring(glow, 1, SPRING.glow);
      around(target);
      drift();
      if (!skip) wake(2200);
    },
    close(jump = false) {
      stage = 'sky';
      tags.forEach((t, i) => { if (jump || calm) t.set(1, now); else t.ease(1, now + Math.max(MARK.back, OPEN.back + Math.abs(wrap(i - target)) * OPEN.each + MARK.wait), MARK.ms); });
      if (jump || calm) { for (const g of gone) g.set(1, now); for (const t of [sunk, rise, fly]) t.set(0, now); } else {
        emit(heroX, heroZ, 0.8);
        gone.forEach((g, i) => { if (wrapN(target) !== i) spring(g, 1, SPRING.gone, now + OPEN.back + Math.abs(wrap(i - target)) * OPEN.each); });
        spring(sunk, 0, SPRING.sink, now + OPEN.back);
        spring(rise, 0, SPRING.rise);
        fly.ease(0, now, OPEN.home, inOut);
      }
      grown.set(0, now);
      drift();
      wake(1800);
    },
    /** 見えている間だけ描く */
    show(on: boolean) {
      if (hidden === !on) return;
      hidden = !on;
      if (hidden) { cancelAnimationFrame(frame); frame = last = 0; } else wake(100);
    },

    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ratio: renderer.getPixelRatio() }),
    /** 絵を撮るとき（design-proposals/_tools/dxmap-pocket.mjs）: 手前の球だけ・模型の入っていない手前の球・手前の球の無い盤 */
    still(what: 'hero' | 'empty' | 'rest') {
      glow.set(1, now);
      pose(0);
      const main = slots.find((s) => s.i === wrapN(target))?.ball;
      if (what !== 'rest') {
        scene.background = null;
        if (what === 'empty') main?.setModel({ root: new THREE.Group() });
        for (const o of scene.children) if (!(o instanceof THREE.Light) && o !== main?.root) o.visible = false;
      } else if (main) main.root.visible = main.twin.visible = false;
      draw();
    },
    ready: (i: number) => want(i),
    /** 描ける。見せるのは、読み込みの盤を彫り終えてから */
    get begun() { return ready; },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Sprite)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat() as THREE.Material[]) { (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose(); }
        if (o instanceof THREE.InstancedMesh) o.dispose();
      });
      loader.dispose();
      atlas.dispose();
      room.dispose();
      // three.js が全体で共有する DFG LUT を手放す（理由は stage.ts の dispose と同じ）
      (renderer.properties.get(metals.gold) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value?.dispose();
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
  return sky;
}
