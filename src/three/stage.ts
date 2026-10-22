/* =========================================================
   Stage — 1 つの WebGL コンテキスト（画面に出さない canvas）で描き、
   ページ内の各領域の 2D canvas へ drawImage で写す。
   どの領域も別の 2D canvas に写すので、ほかの領域を描いてもヒーローの絵が欠けない。

   - 各シーンは、画面の 1 画面手前に来たときに作る（起動時に全部は作らない）。作ったらシェーダーを非同期で準備する。
   - primary のビュー（ヒーロー）が組み上がるまで、ほかのシーンは作らない（組み上げの動きが引っかからないように）。
   - 毎フレームの DOM の読み取りは、スクロール・リサイズのあと最初のフレームで 1 回だけまとめて行う。
   - 止まっている領域（登場が済み、動きが止まり、カーソルも無い）は描き直さない。全部止まっていればループも止める。
   - 画面外の領域・タブが非表示のときは描かない。遅い端末では解像度を段階的に下げる。

   このファイルは three.js ごと dynamic import で読む（loadStage.ts）。React 側からは直接 import しない。
   ========================================================= */

import * as THREE from 'three';
import { createKit, getReveal } from './kit';
import { clamp } from './motion';
import { BUILDERS } from './scenes';
import type { SceneApi, SceneHandle, SceneKind, Stage, StageInput, StageOptions, StageView, ViewOptions } from './types';

interface View extends StageView {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  s: SceneHandle | null;
  api: SceneApi;
  cap?: number;
  track: HTMLElement;
  prewarm: boolean;
  visible: boolean;
  started: boolean;
  /** 1 回でも描いた */
  live: boolean;
  /** 描画の px */
  w: number;
  h: number;
  /** シェーダーの準備が済んだ（prewarm のときだけ false になる） */
  ready?: boolean;
  /** compileAsync の結果（シーンを作ったときに始める） */
  prog?: Promise<unknown>;
  /** compileAsync が済んだ。済むまでは描かない（描くとシェーダーの準備を主スレッドで待ち、長く止まるため） */
  compiled?: boolean;
  /** 準備が済んだら 1 回描く、を予約した */
  drawQueued?: boolean;
  /** 速いスクロールで、作る前に通り過ぎた */
  skipped?: boolean;
  pendingSize?: boolean;
  /** canvas の大きさを変えたので、絵が消えている */
  blank?: boolean;
  forceShadow?: boolean;
  rect?: DOMRect;
  trackRect?: DOMRect;
  lastSO?: number;
  lastPr?: number;
  removed?: boolean;
}

export function createStage({ dprCap = 1.75, reducedMotion = false, low = false, scrollLinked = true, heroTransmission = false, onContextLost }: StageOptions = {}): Stage | null {
  const glCanvas = document.createElement('canvas'); // 画面には出さない
  glCanvas.width = glCanvas.height = 2;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  if (!renderer.getContext()) return null;
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;           // 影は形が動いたときだけ描き直す
  renderer.setClearColor(0x000000, 0);
  renderer.setScissorTest(true);
  // シェーダーのエラーを調べる問い合わせ（getProgramInfoLog など）は、シェーダーの準備が終わるまで主スレッドを止める。開発中だけ行う
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  // ガラスの裏の描画（transmission）の解像度: GPU のある PC は等倍（屈折がギザギザの帯にならないように）、スマホのヒーローは 0.5 倍
  renderer.transmissionResolutionScale = low ? 0.5 : 1;
  let soft = false;
  // GPU が無く CPU で描いている環境（SwiftShader など）: 解像度を下げて速さを優先する
  try {
    const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    if (/swiftshader|llvmpipe|software/i.test(name)) { soft = true; dprCap = Math.min(dprCap, low ? 1.5 : 1); renderer.transmissionResolutionScale = 0.45; }
  } catch { /* 名前が取れなくても続ける */ }
  const kit = createKit(renderer, { low, transmission: !low, heroTransmission: heroTransmission && !soft });
  const views: View[] = [];
  const pointer = { x: -1, y: -1, active: false };
  let raf = 0, last = 0, quality = 1, slow = 0, running = false, disposed = false;
  let still = reducedMotion, linked = scrollLinked, glW = 2, glH = 2;
  let rectsDirty = true;
  const minQuality = soft ? 0.8 : 0.65;

  // 環境光 2 枚（共通と金）は、レンダラーを作るタスクのあと、1 枚ずつ別のタスクで焼く（同じタスクで続けると主スレッドが長く止まるため）。
  // StageProvider は prepared を待ってからシーンを足す（ヒーローを作るタスクとも分ける）。
  // それより先にシーンを作るときは、その場で焼く（kit.env・kit.m.gold を読んだとき）
  let prepTimer = 0;
  const prepared = new Promise<void>((resolve) => {
    const steps = [() => kit.prepareEnv(), () => kit.prepareGold()];
    const next = () => {
      const f = steps.shift();
      if (!f || disposed) { resolve(); return; }
      prepTimer = window.setTimeout(() => { if (!disposed) f(); next(); }, 0);
    };
    next();
  });

  /* ---- ほかのシーンを作り始める時期（primary のビューが組み上がるまで待つ） ---- */
  let buildGate = true, gateHolder: View | null = null, gateArmed = false, gateDone = false, gateTimer = 0;
  function openBuildGate() {
    if (buildGate || disposed) return;
    buildGate = true; clearTimeout(gateTimer); pump();
  }
  function holdGate(v: View) {
    if (gateDone) return;
    gateHolder = v; buildGate = false;
    clearTimeout(gateTimer);
    // 組み上げが始まらないとき（ページの途中から開いたなど）でも、いつかは開く
    gateTimer = window.setTimeout(openBuildGate, still ? 900 : 8000);
  }
  function checkGate(v: View) {
    if (buildGate || v !== gateHolder || !v.s) return;
    if (v.s.isSettled()) {
      if (!gateDone) { gateDone = true; clearTimeout(gateTimer); gateTimer = window.setTimeout(openBuildGate, 300); }
    } else if (v.started && !gateArmed) {
      gateArmed = true; clearTimeout(gateTimer); gateTimer = window.setTimeout(openBuildGate, 6000);
    }
  }

  /* ---- シーンを作る（遅延） ---- */
  function build(v: View) {
    if (v.s || v.removed) return v.s;
    const s = BUILDERS[v.kind](kit, v.api);
    v.s = s;
    s.setStill?.(still);
    size(v);
    // シェーダーの準備（KHR_parallel_shader_compile があれば主スレッドを止めずに進む）。済むまでは描かない
    v.compiled = false;
    const prog = v.prog = compile(v).then(() => { v.compiled = true; wake(); });
    if (v.prewarm) {
      v.ready = false;
      const go = () => {
        if (v.ready || v.removed) return;
        v.ready = true;
        if (v.visible && !v.started && !still) { v.started = true; s.start(); }
        wake();
      };
      prog.then(() => { warm(v); go(); });
      window.setTimeout(go, 1600);
    } else prog.then(() => idle(() => warm(v)));
    if (v.skipped) { v.skipped = false; v.started = true; s.start(); s.settle(); drawWhenReady(v); }
    return s;
  }
  // 全部の部品を出した状態で 1 回だけ描いておく（画面には写さない）。ガラスの裏の描画用の画像と影の準備が、
  // 最初に部品が現れた瞬間に走って動きが止まるのを防ぐ
  // 止めているとき（still）は要らない（完成した形を drawWhenReady で 1 回描くので、同じ準備がそこで済む）
  function warm(v: View) {
    if (!v.s || v.live || !v.w || v.removed || disposed || still) return;
    const hidden: THREE.Object3D[] = [];
    v.s.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    renderer.shadowMap.needsUpdate = true;
    renderer.setViewport(0, 0, v.w, v.h); renderer.setScissor(0, 0, v.w, v.h);
    renderer.render(v.s.scene, v.s.camera);
    hidden.forEach((o) => { o.visible = false; });
    v.forceShadow = true;
  }
  function compile(v: View): Promise<unknown> {
    if (!v.s) return Promise.resolve();
    const hidden: THREE.Object3D[] = [];
    v.s.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    const done = renderer.compileAsync(v.s.scene, v.s.camera).catch(() => {});
    hidden.forEach((o) => { o.visible = false; });
    return done;
  }
  // 1 画面手前に来た領域を、空き時間に 1 つずつ作る
  const queue: View[] = [];
  let queueBusy = false;
  const idle = (f: () => void) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => f(), { timeout: 900 });
    else setTimeout(f, 60);
  };
  function pump() {
    if (queueBusy || !buildGate || disposed) return;
    const v = queue.shift();
    if (!v) return;
    queueBusy = true;
    idle(() => { queueBusy = false; if (disposed) return; if (!v.s && !v.removed) build(v); pump(); });
  }
  function enqueue(v: View) { if (!v.s && !v.removed && !queue.includes(v)) { queue.push(v); pump(); } }
  const nearIO = new IntersectionObserver((entries) => {
    for (const en of entries) { const v = views.find((x) => x.host === en.target); if (v && en.isIntersecting) enqueue(v); }
  }, { rootMargin: '100% 0px' });

  // 画面に入った・出たときの処理（シーンを作ったあと）
  function applyVisibility(v: View, was: boolean) {
    const s = v.s;
    if (!s) return;
    if (v.visible && v.pendingSize) size(v);
    if (v.visible && still) { v.started = true; v.ready = true; s.start(); s.settle(); drawWhenReady(v); return; }
    if (v.visible && !v.started && v.ready !== false) { v.started = true; s.start(); }
    // 画面外に出たら止める。登場の途中なら完成した形にしておく
    if (!v.visible && was && !s.isSettled()) { s.settle(); drawWhenReady(v); }
    else if (!v.visible && v.blank) drawWhenReady(v);
  }
  // 準備より先に画面に入った領域を、次のタスクで作る（1 つのタスクで作るシーンは 1 つまで）
  function buildSoon(v: View) {
    window.setTimeout(() => {
      if (disposed || v.removed || v.s) return;
      build(v);
      if (v.visible) { applyVisibility(v, false); wake(); }
    }, 0);
  }
  const io = new IntersectionObserver((entries) => {
    let built = false;
    for (const en of entries) {
      const v = views.find((x) => x.host === en.target);
      if (!v) continue;
      const was = v.visible;
      v.visible = en.isIntersecting;
      rectsDirty = true;
      // 速いページ内移動などで、準備より先に画面に入ったとき
      if (v.visible && !v.s) {
        if (built) { buildSoon(v); continue; }
        build(v); built = true;
      }
      applyVisibility(v, was);
    }
    wake();
  }, { rootMargin: '120px 0px' });

  function ensureGL(w: number, h: number) {
    if (w <= glW && h <= glH) return;
    glW = Math.max(glW, w); glH = Math.max(glH, h);
    renderer.setSize(glW, glH, false);
  }
  function size(v: View) {
    if (!v.s) return;
    // 画面外の領域は、見えるまで大きさを変えない（変えると canvas が空になり、最後の絵が消えるため）
    if (!v.visible && v.live) { v.pendingSize = true; return; }
    v.pendingSize = false;
    const r = v.canvas.getBoundingClientRect();
    let dpr = Math.min(window.devicePixelRatio || 1, v.cap || dprCap) * quality;
    // 大きすぎる領域は描画の画素数に上限を設ける（GPU のメモリ不足で文脈が失われないように）
    const area = Math.max(1, r.width * r.height);
    if (area * dpr * dpr > 3.2e6) dpr = Math.sqrt(3.2e6 / area);
    const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
    if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; v.blank = true; }
    v.w = w; v.h = h;
    ensureGL(w, h);
    if (r.width > 0 && r.height > 0) {
      v.s.resize(r.width, r.height, w, h);
      const rv = getReveal(v.s.scene); if (rv) rv.uAspect.value = r.width / r.height;
    }
  }
  function resizeAll() { rectsDirty = true; views.forEach(size); views.filter((v) => v.visible && v.s).forEach(drawWhenReady); }
  const ro = new ResizeObserver(() => { if (disposed) return; resizeAll(); wake(); });

  /* ---- 入力: 矩形はスクロール・リサイズのあとに 1 回だけ読み、配列に持つ ---- */
  function readRects() {
    if (!rectsDirty) return;
    rectsDirty = false;
    for (const v of views) {
      if (!v.visible) continue;
      v.rect = v.canvas.getBoundingClientRect();
      v.trackRect = v.track === v.canvas ? v.rect : v.track.getBoundingClientRect();
    }
  }
  function input(v: View): StageInput {
    const r = v.rect || v.canvas.getBoundingClientRect();
    const sr = v.trackRect || r;
    const inside = pointer.active && pointer.x >= r.left && pointer.x <= r.right && pointer.y >= r.top && pointer.y <= r.bottom;
    const vh = window.innerHeight || 1;
    return {
      inside,
      calm: !linked,
      nx: inside ? ((pointer.x - r.left) / r.width) * 2 - 1 : 0,
      ny: inside ? ((pointer.y - r.top) / r.height) * 2 - 1 : 0,
      // スクロールに連動する値（「視差効果を減らす」の人が動きを再生したときは 0 のまま）
      scrollOut: linked ? clamp(-sr.top / (vh * 0.9), 0, 1) : 0,
      progress: clamp((vh - sr.top) / (sr.height + vh), 0, 1),
    };
  }
  function draw(v: View) {
    const s = v.s;
    if (!s || !v.ctx) return;
    renderer.shadowMap.needsUpdate = !!v.forceShadow || s.shadowDirty !== false;
    v.forceShadow = false;
    renderer.setViewport(0, 0, v.w, v.h);
    renderer.setScissor(0, 0, v.w, v.h);
    renderer.render(s.scene, s.camera);
    v.ctx.globalCompositeOperation = 'copy';
    v.ctx.drawImage(glCanvas, 0, glH - v.h, v.w, v.h, 0, 0, v.w, v.h);
    v.blank = false;
    v.live = true;
  }
  function renderOnce(v: View) {
    if (!v.s || v.removed || disposed) return;
    if (!v.w) size(v);
    rectsDirty = true; readRects();
    v.s.update(0, input(v)); v.forceShadow = true; draw(v);
    checkGate(v);
  }
  // シェーダーの準備が済んでから 1 回描く（済んでいればすぐ描く）。準備の途中で描くと、その準備を主スレッドで待つため
  function drawWhenReady(v: View) {
    if (v.compiled !== false || !v.prog) { renderOnce(v); return; }
    if (v.drawQueued) return;
    v.drawQueued = true;
    v.prog.then(() => { v.drawQueued = false; renderOnce(v); });
  }
  /** 領域が画面に出ている（先読みの余白だけに入っているときは false） */
  const onScreen = (v: View) => !!v.rect && v.rect.bottom > 0 && v.rect.top < innerHeight;

  function tick(now: number) {
    raf = 0;
    if (document.hidden || still || disposed) { last = 0; return; }
    // 画面に出ている立体がどれもゆっくり動くだけなら 30fps に落とす（画面外の領域は描かないので数えない）
    if (last && now - last < 1000 / 32 && views.every((v) => !v.visible || !v.s || !onScreen(v) || v.s.idle || v.s.frozen)) { raf = requestAnimationFrame(tick); return; }
    const dt = last ? Math.min(0.4, (now - last) / 1000) : 1 / 60;
    last = now;
    readRects();
    let any = false;
    for (const v of views) {
      const s = v.s;
      if (!v.visible || !s || v.ready === false || v.compiled === false) continue;
      // 先読みの余白（120px）に入っただけで、まだ画面に出ていない領域は描かない（1 回描いてあれば。動きは画面に出てから進める）。
      // 上端がちょうど画面の下端にある領域（ヒーローの高さが画面と同じとき）も画面外として扱う
      if (v.live && !onScreen(v)) continue;
      const inp = input(v);
      // 止まっている領域は描き直さない（スクロールで分解図や地形のカメラが動くときは描く）
      if (s.frozen && !inp.inside && Math.abs(inp.scrollOut - (v.lastSO ?? -1)) < 1e-4 && Math.abs(inp.progress - (v.lastPr ?? -1)) < 1e-4) continue;
      v.lastSO = inp.scrollOut; v.lastPr = inp.progress;
      any = true;
      s.update(dt, inp);
      draw(v);
      checkGate(v);
    }
    // 遅い端末では解像度を段階的に下げる（24fps を下回る状態が約 1.5 秒続くたびに 1 → 0.8 → 0.65）
    if (any && quality > minQuality) {
      slow = dt > 1 / 24 ? slow + dt : Math.max(0, slow - dt * 0.5);
      if (slow > 1.5) { slow = 0; quality = Math.max(minQuality, quality === 1 ? 0.8 : 0.65); resizeAll(); }
    }
    if (any) raf = requestAnimationFrame(tick); else last = 0; // 全部止まっていればループも止める（スクロール・マウスで再開）
  }
  function wake() { if (running && !raf && !still && !document.hidden && !disposed) raf = requestAnimationFrame(tick); }

  // 速いスクロールで通り過ぎた領域は、完成した形を 1 回だけ描いておく
  let skipRaf = 0, maxY = 0;
  const checkSkipped = () => {
    skipRaf = 0;
    if (disposed) return;
    for (const v of views) {
      if (v.started || v.visible) continue;
      if (v.host.getBoundingClientRect().top + scrollY < maxY + innerHeight) {
        if (!v.s) { v.skipped = true; enqueue(v); continue; }
        v.started = true; v.s.start(); v.s.settle(); v.live = false; size(v); drawWhenReady(v);
      }
    }
  };
  const onScroll = () => {
    rectsDirty = true; wake();
    maxY = Math.max(maxY, scrollY);
    if (!skipRaf && views.some((v) => !v.started)) skipRaf = requestAnimationFrame(checkSkipped);
  };
  const onLost = (e: Event) => { e.preventDefault(); running = false; cancelAnimationFrame(raf); raf = 0; onContextLost?.(); };
  const onMove = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.active = e.pointerType !== 'touch'; if (pointer.active) wake(); };
  const onLeave = () => { pointer.active = false; wake(); };
  const onVis = () => { if (!document.hidden) { last = 0; wake(); } };
  const onResize = () => { rectsDirty = true; wake(); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('resize', onResize);
  glCanvas.addEventListener('webglcontextlost', onLost);
  document.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', onVis);

  /** DFG LUT を探して dispose する（共通の材料のうち、描いたことのあるものの uniforms に入っている） */
  function disposeSharedLUT() {
    for (const mat of [kit.m.porcelain, kit.m.navy, kit.m.cobalt, kit.m.tick, kit.m.metal]) {
      const lut = (renderer.properties.get(mat) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }).uniforms?.dfgLUT?.value;
      if (lut) { lut.dispose(); return; }
    }
  }

  /** シーンの GPU の資源を解放する（共通の形・材料は残す） */
  function disposeScene(s: SceneHandle) {
    s.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry && !kit.isShared(mesh.geometry)) mesh.geometry.dispose();
      const mats = ([] as THREE.Material[]).concat((mesh.material as THREE.Material | THREE.Material[] | undefined) ?? []);
      mats.forEach((mm) => { if (!kit.isShared(mm)) mm.dispose(); });
      if ((o as THREE.DirectionalLight).isDirectionalLight) (o as THREE.DirectionalLight).dispose();
    });
  }

  const stage: Stage = {
    prepared,
    // host: 領域の要素（中に canvas がある）。api: シーンから知らせる値。opt.track: 進み具合を測る要素（既定は canvas）
    add(host, kind: SceneKind, api = {}, opt: ViewOptions = {}) {
      if (disposed) return null;
      const canvas = host.querySelector('canvas');
      if (!canvas || !BUILDERS[kind]) return null;
      const v: View = {
        host, kind, canvas, ctx: canvas.getContext('2d'), s: null, api, cap: opt.cap, track: opt.track || canvas,
        prewarm: !!opt.prewarm, visible: false, started: false, live: false, w: 0, h: 0,
      };
      views.push(v);
      if (opt.primary) holdGate(v);
      if (opt.eager) build(v);
      nearIO.observe(host); io.observe(host); ro.observe(canvas);
      return v;
    },
    // React の後片付け（unmount、StrictMode の 2 回目の effect、HMR）から呼ぶ
    remove(view) {
      const v = view as View;
      if (disposed || v.removed) return;
      v.removed = true;
      nearIO.unobserve(v.host); io.unobserve(v.host); ro.unobserve(v.canvas);
      const qi = queue.indexOf(v); if (qi >= 0) queue.splice(qi, 1);
      const i = views.indexOf(v); if (i >= 0) views.splice(i, 1);
      if (v.s) { disposeScene(v.s); v.s = null; }
      if (gateHolder === v) { gateHolder = null; openBuildGate(); }
    },
    start() { running = true; wake(); },
    stop() { running = false; cancelAnimationFrame(raf); raf = 0; },
    // 「視差効果を減らす」/「動きを再生」の切り替え
    setReducedMotion(on) {
      if (on === still || disposed) return;
      still = on;
      views.forEach((v) => v.s?.setStill?.(still));
      if (still) {
        cancelAnimationFrame(raf); raf = 0;
        views.forEach((v) => {
          if (!v.s) return;
          if (v.visible || v.started) { v.started = true; v.ready = true; v.s.settle(); }
          if (v.visible) drawWhenReady(v);
        });
      } else {
        views.forEach((v) => { if (v.visible && v.s?.replay) v.s.replay(); });
        last = 0; wake();
      }
    },
    // スクロールに連動する動き（ヒーローの分解図・地形のカメラ）を使うか
    setScrollLinked(on) { linked = on; rectsDirty = true; wake(); },
    // GPU の資源とイベントをすべて解放する。StrictMode で 2 回作られても、WebGL の文脈が残らないようにする
    dispose() {
      if (disposed) return;
      stage.stop();
      disposed = true;
      clearTimeout(gateTimer); clearTimeout(prepTimer); cancelAnimationFrame(skipRaf);
      io.disconnect(); nearIO.disconnect(); ro.disconnect();
      removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); removeEventListener('resize', onResize);
      glCanvas.removeEventListener('webglcontextlost', onLost);
      document.removeEventListener('pointerleave', onLeave); document.removeEventListener('visibilitychange', onVis);
      views.forEach((v) => { if (v.s) disposeScene(v.s); v.s = null; v.removed = true; });
      views.length = 0; queue.length = 0;
      // three.js の DFG LUT（標準・物理の材料が使う 16×16 の表）は、モジュール全体で 1 枚を共有するテクスチャ。
      // レンダラーごとに dispose のリスナーが足され、renderer.dispose() では外れない。ページを移るたびに前のレンダラー
      // （WebGL の文脈・canvas）がメモリに残るので、ここで表を dispose し、このレンダラーのリスナーを外す（次のレンダラーは作り直す）
      disposeSharedLUT();
      kit.dispose();
      renderer.dispose();
      // 文脈が途中で失われていたら、拡張が取れないので呼ばない（three.js が警告を出すため）
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
    },
  };
  return stage;
}
