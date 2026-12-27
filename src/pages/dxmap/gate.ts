/* 読み込みの門番。素材を読み、読んだ量で盤（dial.ts）を彫り進め、そろったら入口を開ける。
   状態は html の属性に置く。HTML に書き込んだ最初の画面（shell.tsx）から React の画面へ替わっても、盤が途切れない。
     data-enter 着き方 / data-gate 盤（wait: まだ見せない・on: 見せている・full: 満ちた） / data-type 書体がそろうまで字を出さない（wait: 全部・thin: 細い字だけ） / --lit 灯った業種の数 */

import { FIRST } from './data';
import { boxOf, engrave, raiseDial, sheetOf, type Dial } from './dial';
import { SHELL_ID, type Bound } from './page';

/** 着き方。ring: 盤を見せて、波で始める / quiet: 同じタブで戻ってきたか、一覧から始まる。入口の絵から薄く替える / link: 業種や画面へ直に来た / flat: 3D を使えない端末（手のひらの版の絵） */
export type Enter = 'ring' | 'quiet' | 'link' | 'flat';
/** [住所, 送る量（KB）, 圧縮を戻した量（KB。圧縮して送る物だけ）] */
export type Sized = readonly [url: string, size: number, full?: number];
export interface Gate {
  readonly enter: Enter;
  readonly palm: boolean;
  /** 業種・画面の例・一覧へ直に着く人の行き先。無ければ入口から */
  readonly bound: Bound | null;
  /** 読み終えるのを待つのをやめる時 */
  readonly cut: Promise<void>;
  /** この門番の仕事が終わったか（入口が開いた・盤をやめた） */
  readonly over: boolean;
  /** 先に読み始める物。並びの順に、when の後に読む。読む量には、すぐに数える。light: 細い回線で、代わりに読む物 */
  plan(files: readonly Sized[], when: Promise<unknown>, light?: readonly Sized[]): void;
  /** 3D の JS を、届いた分ずつ数えながら読む。import() は solid を待ってから（同じ物を二度読まない）。
      Safari は、記憶を残さない設定だと fetch で読んだ物を import() に使い回さない。shell.tsx が modulepreload で読むので、ここでは量を数えるだけ */
  code(files: readonly Sized[]): Promise<unknown>;
  solid: Promise<unknown>;
  /** 細い回線か（when までの速さで決める）。light の物を先に、少しずつ読む */
  readonly slow: boolean;
  /** 読む。first: 順番を待っている物より先に */
  read(url: string, first?: boolean): Promise<ArrayBuffer>;
  /** 最初に見せる字の書体（と、入口では logo の絵）がそろったら、字を一度に出す */
  type(logo?: string): Promise<void>;
  /** 3D の部品（JS）まで読めた */
  coded(): void;
  /** 3D の用意ができた。盤を見せていれば満たし、show（3D を見せ始める）を呼ぶ。返すのは、波を出してよい時 */
  open(show: () => void): Promise<void>;
  /** 入口の波の先端の半径。3D が 1 コマごとに伝える。0 は、波を待っている */
  front(radius: number): void;
  /** 盤をやめる（読み終える前に業種を選んだ・ページを離れた） */
  leave(): void;
  /** 3D が落ちたか、ページの部品（JS）が届かない。絵のまま出す */
  fail(): void;
  /** React が始まる前に押された業種。無ければ -1 */
  pick: number;
  /** 入口が開いて、読む物が無くなるまで待たせておく仕事（shell.tsx が入れる）。1 回だけ動く */
  rest?: () => void;
}
declare global { interface Window { dxmGate?: Gate } }

/** palm: 手のひらの版か / from: 数え始める時刻 / bound: 行き先（page.ts の boundOf） / raise: 読み込みの盤を出す / js: 3D のほかの JS の量（KB。ビルドで分かる）。shell.tsx は、この関数を文字にして HTML に書き込む（外の値を使わない） */
export function openGate(palm: boolean, from: number, bound: Bound | null, raise: (calm: boolean) => Dial, js = 320): Gate {
  /** 盤を見せ始めるまで・彫り終わるのを待つ一番長い時間・素材を待つのをやめる時間・満ちてから波が出るまで・書体を待つ時間（ms） */
  const WAIT = 400, HOLD = 1800, CUT = 6000, FULL = 260, TYPE = 2500;
  /** 大きさ: 読んでみるまで分からない物の見当・JS の合計 */
  const SIZE = 100e3, CODE = js * 1e3;
  /** 一度に頼む数 [細い回線, ふつう, 返事の遅い配信元]。届く速さが THIN（1 ms に何バイトか）より遅ければ細い回線で、待つのをやめる時までに細かい模型はそろわない。MODEL: 模型 1 つのおよその大きさ。RECORD: https がまとめて開く大きさ */
  const LANES = [2, 6, 24], THIN = 225, MODEL = 50e3, RECORD = 16384;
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
  let dial: Dial | undefined, code = 0, most = 0, shown = 0, whole = false, left = false, slow = false, lanes = LANES[1], busy = 0, line: { url: string; run(): void }[] = [];
  const paint = (lit: number) => { dial?.lit(lit); root.style.setProperty('--lit', String(lit)); for (const el of document.querySelectorAll('.dxm-gate')) el.setAttribute('aria-valuenow', String(Math.round((lit / 24) * 100))); };
  /** 最後の 1 目は、3D の用意ができるまで残す */
  function count() {
    if (left || whole) return;
    let got = code, size = CODE;
    for (const p of parts.values()) { got += Math.min(p.got, p.size); size += p.size; }
    most = Math.max(most, got / size);
    paint(Math.min(23, Math.floor(most * 24)));
  }
  const part = (url: string) => { let p = parts.get(url); if (!p) parts.set(url, p = { got: 0, size: SIZE }); return p; };
  /** rate: 届いた量 1 が、送る量のいくつか */
  async function load(url: string, rate = 1) {
    const p = part(url), answer = await fetch(url), length = Number(answer.headers.get('content-length'));
    if (!answer.ok) throw new Error(`${answer.status}`);
    if (length && rate === 1) p.size = length;
    const chunks: Uint8Array<ArrayBuffer>[] = [], reader = answer.body!.getReader();
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); p.got += value.length * rate; count(); }
    p.got = p.size;
    count();
    return new Blob(chunks).arrayBuffer();
  }
  /** 先に読む物を、順番の列に並べる。JS を読み終えた時か、3D が最初の物を頼んだ時の、早い方に 1 回だけ */
  let list = () => {};
  const relax = () => { if (left && !busy && !line.length) { const rest = gate.rest; gate.rest = undefined; rest?.(); } };
  /**
   * 届いた物から、回線の速さ（1 ms に何バイトか。分からなければ 0）を見て、一度に頼む数を決める。
   * 返事を待つ時間は細さに数えない（配信元に写しが無いと、太い回線でも長い）。
   * 返事が見えた時には、最初の RECORD まで届いている。その後に届いた分だけで割れば、本当の速さを超えない。途切れて届いた物は遅く見えるので、一番速い物で決める
   */
  function gauge() {
    const all = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.transferSize > e.encodedBodySize), rate = Math.max(0, ...all.filter((e) => e.encodedBodySize > RECORD + 8e3).map((e) => (e.encodedBodySize - RECORD) / Math.max(1, e.responseEnd - e.responseStart)));
    // 返事を待つ間も回線が空かないだけ頼む。多すぎると、途中で押された業種が後回しになる
    if (rate) lanes = rate < THIN ? LANES[0] : Math.min(LANES[2], LANES[1] + Math.floor((rate * all.reduce((sum, e) => sum + e.responseStart - e.requestStart, 0)) / all.length / MODEL));
    return rate;
  }
  function next() { while (busy < lanes && line.length) { busy++; line.shift()!.run(); } }
  /** 列に並べる。読み終えた物は、受け取られるまで持っておく */
  function ask(url: string) {
    part(url);
    const got = new Promise<ArrayBuffer>((done, fail) => { line.push({ url, run: () => { load(url).then(done, (e) => { files.delete(url); fail(e); }).finally(() => { busy--; next(); relax(); }); } }); });
    got.catch(() => { /* 受け取る側が、もう一度読む */ });
    files.set(url, got);
    return got;
  }
  const watch = typeof PerformanceObserver === 'function' ? new PerformanceObserver((list) => { for (const e of list.getEntries() as PerformanceResourceTiming[]) if (/\.js$/.test(e.name)) { const p = parts.get(new URL(e.name).pathname); if (p) p.got = p.size; else code = Math.min(CODE, code + e.encodedBodySize); } count(); if (slow) { /* 途切れていただけなら、後から届いた物で分かる。読む物はそのままで、頼む数を増やす */ gauge(); next(); } }) : null;
  watch?.observe({ type: 'resource', buffered: true });

  /* ---- 盤 ---- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.dataset.enter = enter;
  delete root.dataset.gate;
  root.style.setProperty('--lit', '0');
  if (enter === 'ring') {
    root.dataset.gate = 'wait';
    // 別の線で動くまでに少しかかるので、見せる前に用意しておく
    try { dial = raise(calm); } catch { /* 盤の無いまま始める */ }
    void after(from + WAIT - performance.now()).then(() => { if (left || root.dataset.gate !== 'wait') return; root.dataset.gate = 'on'; shown = performance.now(); dial?.show(); });
  }
  const close = () => { left = true; watch?.disconnect(); delete root.dataset.gate; setTimeout(relax, 1000); };
  const gate: Gate = {
    enter, palm, bound, pick: -1, cut: after(from + CUT - performance.now()),
    get over() { return left; },
    get slow() { list(); return slow; },
    solid: Promise.resolve(),
    code(files) {
      for (const [url, size] of files) part(url).size = size * 1e3;
      return gate.solid = Promise.all('GestureEvent' in window ? [] : files.map(([url, size, full]) => load(url, size / (full || 1)).catch(() => { /* import() が、もう一度読む */ })));
    },
    plan(files, when, light = files) {
      const pick = (now: readonly Sized[]) => { for (const [url] of files) parts.delete(url); for (const [url, size] of now) part(url).size = size * 1e3; count(); };
      pick(files);
      list = () => {
        list = () => {};
        const rate = gauge();
        slow = rate > 0 && rate < THIN;
        // 細い回線なら、読む量を、代わりに読む物で数え直す
        if (slow) pick(light);
        for (const [url] of slow ? light : files) ask(url);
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
      // 最後の 1 つを灯し、盤が彫り終わるのを待つ
      if (shown && !left) { whole = true; paint(24); await Promise.race([dial?.done, after(HOLD)]); }
      try { sessionStorage.setItem(store, '1'); } catch { /* 次も、はじめて来たことになる */ }
      if (left || !shown) { show(); gate.leave(); return; }
      left = true;
      root.dataset.gate = 'full';
      show();
      if (calm) { gate.leave(); return; }
      dial?.full();
      await after(FULL);
      close();
    },
    front: (radius) => dial?.front(radius),
    leave() { dial?.end(); close(); },
    // 後から届いて始め直すときも、盤は出さない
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
  const gate = window.dxmGate = openGate(palm, performance.now(), bound, (calm) => raiseDial(engrave, boxOf, sheetOf(palm ? 'palm' : 'orrery', FIRST), calm));
  // 部品が遅れて届いた。その間に押された業種は引き継ぐ
  if (old && document.getElementById(SHELL_ID)) { gate.pick = old.pick; gate.rest = old.rest; old.rest = undefined; }
  void gate.type();
  return gate;
}
