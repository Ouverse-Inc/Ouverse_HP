/* 読み込みの門番。素材を読み、読んだ量で輪（Ring.tsx）を灯し、そろったら入口を開ける。
   状態は html の属性に置く。HTML に書き込んだ最初の画面（shell.tsx）から React の画面へ替わっても、輪が途切れない。
     data-enter 着き方 / data-gate 輪（wait: まだ見せない・on: 見せている・full: 満ちた） / data-type 書体がそろうまで字を出さない（wait: 全部・thin: 細い字だけ） / --lit 灯った目の数 */

import { SHELL_ID, type Bound } from './page';

/** 着き方。ring: 輪を見せて、波で始める / quiet: 同じタブで戻ってきたか、一覧から始まる。入口の絵から薄く替える / link: 業種や画面へ直に来た / flat: 3D を使えない端末（手のひらの版の絵） */
export type Enter = 'ring' | 'quiet' | 'link' | 'flat';
export interface Gate {
  readonly enter: Enter;
  readonly palm: boolean;
  /** 業種・画面の例・一覧へ直に着く人の行き先。無ければ入口から */
  readonly bound: Bound | null;
  /** 読み終えるのを待つのをやめる時 */
  readonly cut: Promise<void>;
  /** この門番の仕事が終わったか（入口が開いた・輪をやめた） */
  readonly over: boolean;
  /** 先に読み始める物。並びの順に、when の後に読む。読む量には、すぐに数える。light: 細い回線で、代わりに読む物 */
  plan(urls: readonly string[], when: Promise<unknown>, light?: readonly string[]): void;
  /** 細い回線か（when までの速さで決める）。light の物を先に、少しずつ読む */
  readonly slow: boolean;
  /** 読む。first: 順番を待っている物より先に */
  read(url: string, first?: boolean): Promise<ArrayBuffer>;
  /** 最初に見せる字の書体（と、入口では logo の絵）がそろったら、字を一度に出す */
  type(logo?: string): Promise<void>;
  /** 3D の部品（JS）まで読めた */
  coded(): void;
  /** 3D の用意ができた。輪を見せていれば満たし、show（3D を見せ始める）を呼ぶ。返すのは、波を出してよい時 */
  open(show: () => void): Promise<void>;
  /** 輪をやめる（読み終える前に業種を選んだ・ページを離れた） */
  leave(): void;
  /** 3D が落ちたか、ページの部品（JS）が届かない。絵のまま出す */
  fail(): void;
  /** React が始まる前に押された業種。無ければ -1 */
  pick: number;
  /** 入口が開いて、読む物が無くなるまで待たせておく仕事（shell.tsx が入れる）。1 回だけ動く */
  rest?: () => void;
}
declare global { interface Window { dxmGate?: Gate } }

/** palm: 手のひらの版か / from: 数え始める時刻 / bound: 行き先（page.ts の boundOf）。shell.tsx は、この関数を文字にして HTML に書き込む（外の値を使わない） */
export function openGate(palm: boolean, from: number, bound: Bound | null): Gate {
  /** 輪を見せ始めるまで・見せたら消さない時間・待つのをやめる時間・満ちて明るくなる時間・書体を待つ時間（ms） */
  const WAIT = 400, HOLD = 800, CUT = 6000, FULL = 200, TYPE = 2500;
  /** 大きさの見当（読んでみるまで分からない物）: 模型 1 つと、JS の合計 */
  const SIZE = 100e3, CODE = 320e3;
  /** 一度に読む数 [ふつう, 細い回線]。JS を読むのにこれより長くかかったら（ms）、待つのをやめる時までに細かい模型はそろわない */
  const LANES = [6, 2], SLOW = 900;
  const root = document.documentElement, store = 'dxm-seen', after = (ms: number) => new Promise<void>((done) => { setTimeout(done, Math.max(0, ms)); });
  let seen = false;
  try { seen = !!sessionStorage.getItem(store); } catch { /* 覚えられない端末では、毎回はじめて来たことにする */ }
  /** 3D を読んでよいか。手のひらの版は、節約の設定と、GPU の遅い端末では、絵のまま使う */
  const able = () => {
    if (!palm) return true;
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return false;
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  };
  const enter: Enter = !able() ? 'flat' : bound ? (bound.list ? 'quiet' : 'link') : seen || new URLSearchParams(location.search).has('go') ? 'quiet' : 'ring';

  /* ---- 読んだ量 ---- */
  const parts = new Map<string, { got: number; size: number }>(), files = new Map<string, Promise<ArrayBuffer>>();
  let code = 0, most = 0, shown = 0, left = false, slow = false, busy = 0, line: { url: string; run(): void }[] = [];
  const paint = (lit: number) => { root.style.setProperty('--lit', String(lit)); for (const el of document.querySelectorAll('.dxm-gate')) el.setAttribute('aria-valuenow', String(Math.round((lit / 24) * 100))); };
  /** 最後の 1 目は、3D の用意ができるまで残す */
  function count() {
    if (left) return;
    let got = code, size = CODE;
    for (const p of parts.values()) { got += Math.min(p.got, p.size); size += p.size; }
    most = Math.max(most, got / size);
    paint(Math.min(23, Math.floor(most * 24)));
  }
  const part = (url: string) => { let p = parts.get(url); if (!p) parts.set(url, p = { got: 0, size: SIZE }); return p; };
  async function load(url: string) {
    const p = part(url), answer = await fetch(url), length = Number(answer.headers.get('content-length'));
    if (!answer.ok) throw new Error(`読めません（${answer.status}）`);
    if (length) p.size = length;
    const chunks: Uint8Array<ArrayBuffer>[] = [], reader = answer.body!.getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); p.got += value.length; count(); }
    p.got = p.size;
    count();
    return new Blob(chunks).arrayBuffer();
  }
  /** 先に読む物を、順番の列に並べる。JS を読み終えた時か、3D が最初の物を頼んだ時の、早い方に 1 回だけ */
  let list = () => {};
  const relax = () => { if (left && !busy && !line.length) { const rest = gate.rest; gate.rest = undefined; rest?.(); } };
  function next() { while (busy < LANES[slow ? 1 : 0] && line.length) { busy++; line.shift()!.run(); } }
  /** 列に並べる。読み終えた物は、受け取られるまで持っておく */
  function ask(url: string) {
    part(url);
    const got = new Promise<ArrayBuffer>((done, fail) => { line.push({ url, run: () => { load(url).then(done, (e) => { files.delete(url); fail(e); }).finally(() => { busy--; next(); relax(); }); } }); });
    got.catch(() => { /* 受け取る側が、もう一度読む */ });
    files.set(url, got);
    return got;
  }
  const watch = typeof PerformanceObserver === 'function' ? new PerformanceObserver((list) => { for (const e of list.getEntries() as PerformanceResourceTiming[]) if (/\.js$/.test(e.name) && code < CODE) code = Math.min(CODE, code + e.encodedBodySize); count(); }) : null;
  watch?.observe({ type: 'resource', buffered: true });

  /* ---- 輪 ---- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.dataset.enter = enter;
  delete root.dataset.gate;
  root.style.setProperty('--lit', '0');
  if (enter === 'ring') {
    root.dataset.gate = 'wait';
    void after(from + WAIT - performance.now()).then(() => { if (left || root.dataset.gate !== 'wait') return; root.dataset.gate = 'on'; shown = performance.now(); });
  }
  const gate: Gate = {
    enter, palm, bound, pick: -1, cut: after(from + CUT - performance.now()),
    get over() { return left; },
    get slow() { list(); return slow; },
    plan(urls, when, light = urls) {
      const at = performance.now();
      for (const url of urls) part(url);
      list = () => {
        list = () => {};
        slow = performance.now() - at > SLOW;
        const order = slow ? light : urls;
        for (const url of urls) if (!order.includes(url)) parts.delete(url);
        for (const url of order) ask(url);
        next();
      };
      void when.then(() => list());
    },
    read(url, first) {
      list();
      const got = files.get(url) ?? ask(url);
      if (first) line = [...line.filter((e) => e.url === url), ...line.filter((e) => e.url !== url)];
      files.delete(url);
      next();
      return got;
    },
    type(logo) {
      root.dataset.type = 'wait';
      // 直に着いた人の見出しには、細い字も logo も無い。見出しを先に出し、細い字は届いてから出す
      const thin = () => document.fonts.load('400 16px "OV Sans JP"', '業'), end = () => { delete root.dataset.type; }, show = () => { if (!bound) { end(); return; } root.dataset.type = 'thin'; void Promise.race([thin(), after(TYPE)]).then(end, end); };
      const drawn = logo && !bound && new Promise<unknown>((done) => { const image = new Image(); image.crossOrigin = 'anonymous'; image.onload = image.onerror = done; image.src = logo; });
      return Promise.race([Promise.all([drawn, ...[['600 16px "OV Sans JP"', bound ? '農業' : '業'], ['500 16px "OV Sans JP"', '業'], ['450 16px "OV Archivo"', 'DX']].map(([font, text]) => document.fonts.load(font, text)), !bound && thin()]), after(TYPE)]).then(show, show);
    },
    coded() { code = CODE; count(); },
    async open(show) {
      if (shown && !left) await after(shown + HOLD - performance.now());
      try { sessionStorage.setItem(store, '1'); } catch { /* 次も、はじめて来たことになる */ }
      if (left || !shown) { show(); gate.leave(); return; }
      left = true;
      root.dataset.gate = 'full';
      paint(24);
      show();
      if (!calm) await after(FULL);
      gate.leave();
    },
    leave() { left = true; watch?.disconnect(); delete root.dataset.gate; setTimeout(relax, 1000); },
    // 後から届いて始め直すときも、輪は出さない
    fail() { try { sessionStorage.setItem(store, '1'); } catch { /* 次も、はじめて来たことになる */ } gate.leave(); root.dataset.enter = 'flat'; },
  };
  return gate;
}

/** この訪問の門番。HTML に書き込んだ最初の画面が始めていれば、引き継ぐ */
export function claimGate(palm: boolean, bound: Bound | null): Gate {
  // 画面が描かれる前に React がやり直すことがあるので、終わるまで同じ物を返す
  const old = window.dxmGate;
  if (old && !old.over && old.palm === palm) return old;
  old?.leave();
  const gate = window.dxmGate = openGate(palm, performance.now(), bound);
  // 部品が遅れて届いた。その間に押された業種は引き継ぐ
  if (old && document.getElementById(SHELL_ID)) { gate.pick = old.pick; gate.rest = old.rest; old.rest = undefined; }
  void gate.type();
  return gate;
}
