/* 読み込みの盤。3D の盤と同じ場所・同じ遠近で、軌道の線を彫り、業種の印を灯す。
   engrave は文字にして、別の線（Worker）で動かす。3D の用意で画面が止まる間も、線は止まらない。外の値を使わない */
import archivo from '../../assets/dxmap/fonts/ov-archivo.woff2';
import { EYES, HERO, HERO_AT, LOOP, eyeOf, placeOf, type Which } from '../../three/dxmap/gate';
import { ORBITS, PLACES, STRETCH } from '../../three/dxmap/placement';
import { INDUSTRIES, PER_GROUP } from './data';

/** 盤の図面。at: 盤の点 (x, z) を [横, 縦, 奥行き] へ写す係数（1・x・z の順に 3 つずつ） / marks: [x, z, 半径, 番号, 軌道, 波が届くまでの距離, 番号を出す所（1440×810 の px。0 は出さない）, 3D で名前が付くか] / face: 手前の向き / top: 描く所の上の端（盤の拡大を 1 として） */
export interface Sheet { palm: boolean; at: number[]; zoom: number; stretch: number; rings: readonly number[]; marks: number[][]; face: number; hub: number[]; top: number; font: string }
export function sheetOf(which: Which, first = 0): Sheet {
  const see = eyeOf(EYES[which]), palm = which === 'palm', n = (v: number) => Number(v.toFixed(4)), ball = see(HERO_AT.x, HERO.stem + HERO.r, HERO_AT.z), foot = see(HERO_AT.x, 0, HERO_AT.z);
  // 手のひらの版は、横は手前の球の中心・縦は足元から、球の半径を 1 として測る（sky.ts の frameTo と同じ）
  const k = palm ? ball.depth / (HERO.r * ball.zoom) : 1, put = (x: number, z: number) => { const p = see(x, 0.014, z); return [(p.x - (palm ? ball.x : 0)) * p.depth * k, (p.y - (palm ? foot.y : 0)) * p.depth * k, p.depth]; };
  const o = put(0, 0), x = put(1, 0), z = put(0, 1), rings = palm ? [...LOOP.inner, LOOP.ring] : ORBITS, top = put(0, -rings[rings.length - 1] - 4);
  return {
    palm, at: [o, x.map((v, i) => v - o[i]), z.map((v, i) => v - o[i])].flat().map(n), zoom: n(ball.zoom * k), stretch: palm ? 1 : STRETCH, face: palm ? n(((90 + HERO.turn) * Math.PI) / 180) : n(Math.PI / 2), top: n(top[1] / top[2]), font: archivo,
    rings, hub: palm ? [1.06, 0.76, 0.54] : [0.78, 0.56, 0.4],
    marks: palm
      ? Array.from({ length: LOOP.n }, (_, i) => { const d = i > 12 ? i - 24 : i, p = placeOf(d); /* 一番奥の 3 つは、上がってくる金の球の後ろになるので、先に消す */ return [p.x, p.z, p.r, ((first + i) % 24) + 1, 2, Math.abs(d) > 10 ? 0.6 : Math.hypot(p.x - HERO_AT.x, p.z - HERO_AT.z) * 0.34, d ? 7 : 0, 0].map(n); })
      : INDUSTRIES.map(({ id }, i) => { const { angle, radius, label } = PLACES[id], j = Math.floor(i / PER_GROUP), x = Math.cos(angle) * ORBITS[j] * STRETCH, z = Math.sin(angle) * ORBITS[j]; return [x, z, radius, i + 1, j, Math.max(0, Math.hypot(x, z) - radius), label === 'below' ? 11 : 7, label === 'number' ? 0 : 1].map(n); }),
  };
}
/** 「読み込んでいます」を置く高さ（拡大 1）。PC は中心の台のすぐ手前、手のひらの版は手前の球の足元の輪のすぐ手前 */
export function captionOf(which: Which) {
  const { at } = sheetOf(which), palm = which === 'palm', x = palm ? HERO_AT.x : 0, z = palm ? HERO_AT.z + 1.3 : 0.86;
  return (at[1] + at[4] * x + at[7] * z) / (at[2] + at[5] * x + at[8] * z);
}

/** 盤への知らせ。size: 描く所の大きさ・細かさ・盤の拡大 k と中心・字の大きさの倍率 / lit: 読んだ数 / full: 満ちた / front: 波の先端 / end: やめる */
export interface Note { size?: number[]; lit?: number; full?: boolean; front?: number; end?: boolean }

/** layers: 下絵（1 度だけ）・彫った線（伸びた分だけ描き足す）・光と業種の印（毎コマ）。止まっている物を描き直さないので、細かい画面でも遅れない */
export function engrave(layers: OffscreenCanvasRenderingContext2D[], sheet: Sheet, calm: boolean, tell: (what: 'done' | 'over') => void) {
  const { palm, at, zoom, stretch, rings, marks, face, hub } = sheet, { PI, cos, sin, min, max, abs, exp, hypot } = Math, TAU = PI * 2, [draft, cut, light] = layers;
  /** 満ちるまでの一番短い時間（秒） */
  const SWEEP = 1.15;
  const tint = (rgb: string) => (a: number) => `rgba(${rgb},${a})`, pale = tint('174,191,217'), gold = tint('245,180,51'), brass = tint('221,165,59'), hot = tint('255,227,160'), dark = tint('6,16,33');
  const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v), out = (v: number) => 1 - (1 - clamp(v)) ** 3, soft = (v: number) => { v = clamp(v); return v * v * (3 - 2 * v); };
  let c = draft, W = 1, H = 1, K = 0, X = 0, Y = 0, U = 1, steel: CanvasGradient, warm: CanvasGradient;
  let lit = 0, s = calm ? 1 : 0, v = 0, start = 0, last = 0, full = 0, front = -1, waved = 0, told = false, ended = false, typed = 0, base = 1, drawn = false;
  type P = [number, number, number];
  /** 盤の点を画面へ。3 つ目は、盤の長さ 1 が何 px か */
  const P = (x: number, z: number): P => { const d = at[2] + at[5] * x + at[8] * z; return [X + (K * (at[0] + at[3] * x + at[6] * z)) / d, Y + (K * (at[1] + at[4] * x + at[7] * z)) / d, (K * zoom) / d]; };
  /** 軌道 j の角度 a の点。off だけ外へ */
  const on = (j: number, a: number, off = 0) => { const nx = cos(a) / stretch, nz = sin(a), l = hypot(nx, nz); return P(cos(a) * rings[j] * stretch + (nx / l) * off, sin(a) * rings[j] + (nz / l) * off); };
  /** 軌道 j を彫る先端の進み。PC は、4 本が 0.08 秒おきに閉じ、終わりへ向けて動きが重なる */
  const reach = (j: number, q: number) => soft(clamp(palm ? (q - 0.12 * j) / 0.76 : (q - 0.11 * j) / (0.79 - 0.04 * j)) ** (palm ? 1 : 1 + 0.2 * j));
  /** 線を彫る先端。PC は手前から 1 周（軌道ごとに逆へ）、手のひらの版は奥から両側を通って手前へ。done・past: 描き足し終えた線と目盛り / shut: 閉じた時 */
  const heads = rings.flatMap((r, j) => (palm ? [1, -1] : [j % 2 ? -1 : 1]).map((turn) => {
    const from = palm ? face + PI : face, span = palm ? PI : TAU, far = (a: number) => ((((a - from) * turn) % TAU) + TAU) % TAU;
    /** 目盛り [先端が通る所, 角度, 長さ, 太さ]。印の円の中には引かない */
    const ticks = Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * TAU; return [far(a), a, ...(i % 15 ? (i % 5 ? [0.06, 0.7] : [0.12, 0.95]) : [0.2, 1.35])]; })
      .filter(([gone, a]) => gone <= span && !marks.some((m) => m[4] === j && abs(((a - Math.atan2(m[1], m[0] / stretch) + PI * 3) % TAU) - PI) < (m[2] < 0.6 ? m[2] : 0.34) / r));
    return { j, turn, from, span, far, ticks, done: 0, past: -1, shut: 0 };
  }));
  /** 印ごとの、先端が通る時 */
  const seats = marks.map(([x, z, r, no, j, far, gap, big]) => {
    const a = Math.atan2(z, x / stretch), k = min(...heads.filter((h) => h.j === j).map((h) => h.far(a) / h.span));
    let when = 0;
    while (when < 0.985 && reach(j, when) < k) when += 0.001;
    return { x, z, r, no, far, gap, big, when, lit: 0, gone: 0 };
  }), order = seats.map((m) => m.when).sort((a, b) => a - b);
  const GRID = 0.725, crosses: number[][] = [], cz = palm ? 1.5 : 0;
  for (let i = -20; i <= 20; i++) for (let k = -17; k <= 17; k++) { const x = i * GRID, z = k * GRID + (palm ? GRID * 2 : 0), d = hypot(x / stretch, z - cz), f = 1 - soft((d - 3) / 8.5); if (f > 0.02 && (palm || d > 0.9 && !(abs(x) < 0.8 && z > 0 && z < 1.6))) crosses.push([x, z, f]); }
  /* 番号の書体。3D の後に出る番号と同じ幅の 2 つ。届くまで番号を出さない（届かなければ、1.5 秒で代わりの書体） */
  const ready = () => { typed ||= performance.now(); };
  try { void Promise.all([['dial', 112], ['dialw', 118]].map(([name, wide]) => { const f = new FontFace(`${name}`, `url(${sheet.font})`, { weight: '500', stretch: `${wide}%` }); ((self as unknown as { fonts?: FontFaceSet }).fonts ?? document.fonts).add(f); return f.load(); })).then(ready, ready); } catch { /* 代わりの書体で描く */ }

  const line = (style: string | CanvasGradient, width: number) => { c.strokeStyle = style; c.lineWidth = width; c.stroke(); }, wipe = () => c.clearRect(0, 0, W, H);
  const path = (n: number, at: (i: number) => P) => { for (let i = 0; i <= n; i++) { const p = at(i); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } };
  /** 盤の上の円 */
  const circle = (x: number, z: number, r: number, a0 = 0, a1 = TAU, sx = 1) => { const n = max(8, Math.ceil(abs(a1 - a0) * 14)); path(n, (i) => { const a = a0 + ((a1 - a0) * i) / n; return P(x + cos(a) * r * sx, z + sin(a) * r); }); };
  /** 軌道の帯。手前ほど太い */
  const band = (j: number, a0: number, a1: number, wide: number, style: string | CanvasGradient) => { const n = max(1, Math.ceil(abs(a1 - a0) * 40)); c.beginPath(); path(n * 2 + 1, (i) => on(j, a0 + ((a1 - a0) * (i > n ? n * 2 + 1 - i : i)) / n, i > n ? -wide / 2 : wide / 2)); c.fillStyle = style; c.fill(); };
  /** 丸い光 */
  const glow = (x: number, y: number, r: number, tint: (a: number) => string, a: number, flat = 1) => { if (a < 0.004 || r < 0.5) return; c.save(); c.translate(x, y); c.scale(1, flat); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, tint(a)); g.addColorStop(0.35, tint(a * 0.42)); g.addColorStop(1, tint(0)); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
  const fade = (tint: (a: number) => string, back: number, near: number) => { const r = rings[rings.length - 1], g = c.createLinearGradient(0, P(0, -r)[1], 0, P(0, r)[1]); g.addColorStop(0, tint(back)); g.addColorStop(1, tint(near)); return g; };

  /** 1 コマ。描く物が無くなったら true */
  function draw(t: number) {
    const age = calm ? 9 : (t - start) / 1000, since = full ? (t - full) / 1000 : 0, breath = (0.5 - 0.5 * cos(t / 255)) * (1.6 - 0.6 * clamp(v * 3)), after = (at: number, wait: number, time: number) => (at ? 1 - clamp((t - at - wait) / time) : 1);
    const pulse = (wait: number) => (full && since > wait ? soft((since - wait) / 0.07) * exp(-max(0, since - wait - 0.07) * 11) : 0);
    base = after(full, 100, 240) ** 1.5; // 下絵と彫った線の層は、画面の側で同じ早さで消す

    /* 下絵: 十字・軸・軌道と台の下書き */
    c = draft;
    if (!drawn && base) {
      drawn = true;
      const axis = rings[rings.length - 1] + 0.75;
      for (let step = 1; step <= 5; step++) {
        c.beginPath();
        for (const [x, z, f] of crosses) if (Math.ceil(f * 5) === step) { path(1, (i) => P(x + 0.11 * i - 0.055, z)); path(1, (i) => P(x, z + 0.11 * i - 0.055)); }
        line(pale(0.08 * step), 1);
      }
      c.beginPath();
      for (const [x, z] of [[stretch, 0], [0, 1]]) path(1, (i) => P((i * 2 - 1) * x * axis, (i * 2 - 1) * z * axis));
      line(pale(0.14), 0.6);
      c.beginPath();
      for (const r of rings) circle(0, 0, r, 0, TAU, stretch);
      c.globalAlpha = 0.55;
      line(steel, 0.9);
      c.globalAlpha = 1;
    }

    /* 彫った線と目盛り。伸びた分だけ描き足し、軌道が閉じたら、継ぎ目の無いように 1 度だけ描き直す */
    c = cut;
    if (heads.map((h) => !h.shut && reach(h.j, s) >= 1 && (h.shut = t)).some(Boolean)) { wipe(); for (const h of heads) h.done = 0, h.past = -1; }
    c = light;
    wipe();
    const flash = pulse(0.04 * rings.length), mid = P(0, 0), hero = P(marks[0][0], marks[0][1]);
    /* 満ちた光が、中心へ集まる。盤に落ちる広い光は ring.css（ここで塗ると、細かい画面で遅れる） */
    glow(mid[0], mid[1], mid[2] * 1.5, hot, flash * 0.7, 0.5);
    for (const h of heads) {
      const { j, turn, from, span, ticks } = h, k = reach(j, s), cool = !!(j % 2), ink = cool ? steel : warm, tip = from + turn * span * k, wide = palm ? 0.02 : 0.025, near = pulse(0.04 * (rings.length - 1 - j));
      if (!k) continue;
      const run = calm ? 0 : clamp((1 - k) * 12) * clamp(palm ? k * 16.7 - 0.67 : k * (j ? 30 : 200)), past = span * k + (h.shut ? (calm ? 9 : (t - h.shut) / 400) : 0);
      if (base === 1) {
        c = cut;
        if (k > h.done) { const a = from + turn * span * h.done; c.globalCompositeOperation = 'destination-over'; c.translate(0, 1.4); band(j, a, tip, wide * 1.3, 'rgba(1,5,14,.7)'); c.translate(0, -1.4); c.globalCompositeOperation = 'source-over'; band(j, a, tip, wide, ink); h.done = k; }
      }
      /* 先端の近くの目盛りは熱く、冷めた物から、彫った線の層へ移す */
      if (base) for (const [gone, a, size, width] of ticks) {
        const behind = past - gone, g = run * exp(-behind * 5) * clamp(1 - behind / 0.7);
        if (behind <= 0 || gone <= h.past) continue;
        c = behind < 0.7 || base < 1 ? light : cut;
        c.globalAlpha = base;
        const p = on(j, a, 0.035), q = on(j, a, 0.035 + size * (1 + 0.9 * g) * out(behind * 9)), draw = (style: string | CanvasGradient, width: number) => { c.beginPath(); path(1, (i) => (i ? q : p)); line(style, width); };
        draw(ink, width);
        if (g > 0.04) draw((cool ? pale : hot)(g * 0.9), 1.4);
      }
      if (base === 1) h.past = max(h.past, past - 0.7);
      c = light;
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'lighter';
      const p = on(j, tip), z = p[2] / 100, spark = calm || !h.shut || turn < 0 && palm ? 0 : clamp(1 - (t - h.shut) / 160);
      /* 先端の光と、冷めていく尾。先端は 1.6 秒の周期で息をする。読むのを待って進みが遅いほど、大きく */
      if (run) {
        const tail = min(1.1, span * k), N = 26;
        for (let i = 0; i < N; i++) { const q = (i + 1) / N, b = tip - turn * tail * (1 - q); c.beginPath(); path(1, (i) => on(j, b - (turn * tail * (1 - i)) / N)); line(hot(run * q ** 2.4), max(1, on(j, b)[2] * 0.02) * (0.8 + 0.7 * q)); }
        glow(p[0], p[1], (28 + 14 * breath) * z, brass, (0.3 + 0.32 * breath) * run, 0.62); glow(p[0], p[1], 10 * z, hot, run, 0.8);
        c.fillStyle = `rgba(255,246,220,${run})`; c.beginPath(); c.ellipse(p[0], p[1], 2.3 * z, 1.7 * z, 0, 0, TAU); c.fill();
      }
      /* 軌道が閉じた合わせ目の光・満ちた後に外から内へ走る光 */
      glow(p[0], p[1], (50 - 24 * spark) * z, hot, 0.85 * spark, 0.62);
      if (near > 0.01) band(j, from, tip, wide * 1.15, hot(near * 0.9));
      c.globalCompositeOperation = 'source-over';
    }
    /* 中心の台。PC は、球が波より先に上がるので、下絵と一緒に消す。手のひらの版は、波まで残す */
    const grow = out(age / 0.4);
    c.globalAlpha = (palm ? after(waved, 60, 200) : base) * grow;
    c.beginPath();
    for (const r of hub) circle(0, 0, r * grow);
    line(pale(0.42), 0.8);
    const said = calm ? lit / 24 : s;
    c.beginPath();
    circle(0, 0, hub[1] * grow, -PI / 2, -PI / 2 + TAU * said);
    line(brass(0.95), 1.5);
    if (palm) {
      /* 手前の球の足元の目盛り。72 目 = 24 業種 × 3。奥から両側へ灯り、手前で閉じる（3D の足元の輪 parts.ts の seatShape と同じ寸法）。奥の半分は、ふくらむ球の後ろへ先に消す */
      const [x, z, r] = marks[0], R = r * 0.932, k = said * 36, flare = pulse(0.12), ink = `rgb(${245 + 10 * flare},${180 + 47 * flare},${51 + 109 * flare})`, run = calm ? 0 : clamp((1 - s) * 25) * clamp(s * 60);
      glow(hero[0], hero[1], hero[2] * 1.5, brass, (0.14 * said * said + flare * 0.75) * after(waved, 0, 200), 0.42);
      for (const side of [-1, 1]) for (const lit of [0, 1]) {
        const a = out(age / 0.3) * (side < 0 ? after(waved, 0, 140) : after(waved, 40, 140));
        c.globalAlpha = a * (lit ? 0.95 : 0.42);
        for (const wide of [0, 1]) {
          c.beginPath();
          for (let i = 0; i < 72; i++) { const n = abs(((i + 54) % 72) - 36); if ((n < k ? 1 : 0) !== lit || (i % 6 ? 0 : 1) !== wide || (n > 18 ? 1 : -1) !== side) continue; const w = (i / 72) * TAU, f = R * 0.923; path(1, (i) => { const e = f + i * R * (wide ? 0.163 : 0.075); return P(x + cos(w) * e, z + sin(w) * e); }); }
          line(lit ? ink : pale(1), wide ? 1.7 : 1.1);
        }
        c.beginPath();
        if (!lit) circle(x, z, R * 0.8715, side < 0 ? -PI : 0, side < 0 ? 0 : PI); else for (const w of [1, -1]) { const [f, e] = side < 0 ? [0, min(0.5, said)] : [0.5, said]; if (e > f) circle(x, z, R * 0.8715, -PI / 2 + w * PI * f, -PI / 2 + w * PI * e); }
        line(lit ? ink : pale(0.8), lit ? 2.2 + 1.4 * flare : 0.8);
      }
      c.globalAlpha = 1;
      for (const w of [1, -1]) { const a = -PI / 2 + w * PI * s, p = P(x + cos(a) * R * 0.8715, z + sin(a) * R * 0.8715); glow(p[0], p[1], 19 + 6 * breath, brass, (0.3 + 0.32 * breath) * run, 0.62); glow(p[0], p[1], 7, hot, run, 0.8); }
    }
    c.globalAlpha = 1;

    /* 業種の置き場所。通るまでは下書きの円、通ると金で彫れて、番号が出る */
    let left = after(waved, 0, 340) ? 1 : 0;
    for (const [i, m] of seats.entries()) { if (!m.lit && (calm ? i < lit : s >= m.when)) m.lit = t; if (!m.gone && waved && front >= m.far) m.gone = t; if (after(m.gone, 0, 320)) left++; }
    for (const m of seats.slice(palm ? 1 : 0)) {
      const p = P(m.x, m.z), q = m.lit ? (calm ? 9 : (t - m.lit) / 1000) : -1, stay = after(m.gone, 0, 220), pop = q < 0 ? 0 : out(q / 0.3), hit = q < 0 || calm ? 0 : exp(-q * 4.5), first = clamp((age - 0.12 - hypot(m.x, m.z) * 0.05) / 0.3) * base;
      c.globalAlpha = first * (1 - pop);
      if (first && pop < 1) { c.beginPath(); circle(m.x, m.z, m.r); c.setLineDash([3, 3]); line(pale(0.48), 0.9); c.setLineDash([]); if (q < 0) { c.beginPath(); path(1, (i) => P(m.x + 0.14 * i - 0.07, m.z)); path(1, (i) => P(m.x, m.z + 0.14 * i - 0.07)); line(pale(0.7), 1); } }
      if (q < 0) continue;
      const open = m.r < 0.5 ? 0.62 : 0, r = m.r * (1.16 - 0.16 * after(m.gone, 0, 300) ** 3), e = p[2] * 0.05 * (1 + 0.5 * hit);
      c.globalAlpha = stay;
      c.beginPath();
      circle(m.x, m.z, r, PI / 2 + open, PI / 2 + open + (TAU - 2 * open) * pop);
      line(gold(0.36 + 0.64 * hit), 0.8 + 0.7 * hit);
      /* 通った瞬間がいちばん明るく、冷めて金になる */
      c.globalCompositeOperation = 'lighter';
      glow(p[0], p[1], p[2] * (0.14 + 0.12 * hit), brass, 0.22 + 0.4 * hit, 0.6); glow(p[0], p[1], p[2] * 0.2, hot, hit, 0.62);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = `rgb(255,${(196 + 50 * hit) | 0},${(84 + 136 * hit) | 0})`;
      c.beginPath(); c.ellipse(p[0], p[1], e, e * 0.62, 0, 0, TAU); c.fill();
      /* 番号。3D の後に出る名前の番号と同じ所・同じ大きさ・同じ幅。後ろの線は、地の色の影で沈める。名前が球の横に出る業種（big で gap が 7）は、番号の場所が変わるので、名前より先に消す */
      const size = palm ? 11 : m.no === 3 ? 4 + 11 * U : max(12, 4 + 9 * U), show = out((q - 0.02) / 0.14) * (typed ? clamp((t - typed) / 220) : 0) * (m.big && m.gap < 11 ? after(m.gone, 0, 120) : after(m.gone, 140, 160)), y = p[1] + (palm ? 1 : 2.6 * U - 2) + m.gap * U + size * (m.gap > 7 ? 0.625 : 0.5) + (1 - out(q / 0.3)) * 5, cool = out(q / 0.3), text = `0${m.no}`.slice(-2), gap = m.big * size * 0.04;
      if (!m.gap || !show) continue;
      c.globalAlpha = show;
      glow(p[0], y, size * 1.5, dark, 0.9, 0.62);
      c.font = `500 ${size}px ${m.big ? 'dialw' : 'dial'},sans-serif`; c.textBaseline = 'middle'; c.fillStyle = `rgb(${255 - 10 * cool},${227 - 47 * cool},${160 - 109 * cool})`;
      const [a, b] = [...text].map((n) => (m.big ? c.measureText(n).width + gap : size * 0.647)); // 小さい番号は、どの数字も同じ幅
      c.textAlign = 'center'; c.fillText(text[0], p[0] - (b + gap) / 2, y); c.fillText(text[1], p[0] + (a - gap) / 2, y);
    }
    c.globalAlpha = 1;
    return waved && !left;
  }

  const next = (f: () => void) => { if ('requestAnimationFrame' in self) requestAnimationFrame(f); else setTimeout(f, 16); };
  function tick() {
    const t = performance.now(), dt = min(0.05, (t - (last || t)) / 1000);
    start ||= t;
    last = t;
    if (t - start > 1500) ready();
    if (!calm) {
      /* 灯った印までは速く、その先は、次の印の手前までの残りを詰め続ける。次の印には、読めるまで届かない */
      const all = lit > 23, near = lit && (palm ? lit / 24 : order[lit - 1] + 0.01), far = all ? 1 : min(order[lit] - 0.008, palm ? min(0.955, (lit + 0.7) / 24) : 1);
      v += (max(0, min(1 / SWEEP, all ? (1.03 - s) / 0.09 : max((min(near, far) - s) / 0.09, (far - s) / 0.9))) - v) * (1 - exp(-dt / 0.07));
      s = max(s, min(far, s + v * dt));
    }
    if (!told && s >= 1 && lit > 23) { told = true; tell('done'); }
    // 波が来ないまま待たない
    if (ended || full && !waved && t - full > 1500 || draw(t)) { tell('over'); return; }
    next(tick);
  }
  return (n: Note) => {
    if (n.size) {
      const [w, h, d] = n.size, idle = !K;
      [W, H, , K, X, Y, U] = n.size;
      for (c of layers) { c.canvas.width = Math.round(w * d); c.canvas.height = Math.round(h * d); c.setTransform(d, 0, 0, d, 0, 0); c.lineCap = 'butt'; }
      steel = fade(pale, 0.44, 0.9); warm = fade(brass, 0.58, 1); drawn = false;
      for (const h of heads) h.done = 0, h.past = -1;
      if (idle) tick();
    }
    lit = n.lit ?? lit;
    if (n.full) full ||= performance.now();
    ended ||= !!n.end;
    if (full && n.front) { front = n.front; waved ||= performance.now(); }
  };
}

export interface Dial { /** 見せ始める */ show(): void; lit(n: number): void; /** 満ちるまで待つ */ done: Promise<void>; full(): void; front(radius: number): void; end(): void }
/** 盤を出す。draw: engrave / box: 盤の拡大と中心 */
export function raiseDial(draw: typeof engrave, box: typeof boxOf, sheet: Sheet, calm: boolean): Dial {
  const home = document.createElement('div'), log: Note = {}, plan = { ...sheet, font: new URL(sheet.font, location.href).href };
  let over = false, was = '', arrive = () => {}, post: (n: Note) => void = () => {}, worker: Worker | undefined;
  home.className = 'dxm-dial';
  const done = new Promise<void>((r) => { arrive = r; }), send = (n: Note) => { if (!over) { Object.assign(log, n); post(n); } };
  const heard = (what: string) => { arrive(); if (over || what === 'done') return; over = true; watch.disconnect(); removeEventListener('resize', turn); home.animate({ opacity: 0 }, { duration: 180, fill: 'forwards' }); setTimeout(() => { worker?.terminate(); home.remove(); }, 180); };
  const fresh = () => { home.replaceChildren(...[0, 1, 2].map(() => document.createElement('canvas'))); return [...home.children] as HTMLCanvasElement[]; };
  /** Worker で描けない端末と、途中で落ちたときは、画面の側で描く */
  const here = () => { worker?.terminate(); if (over) return; try { post = draw(fresh().map((e) => e.getContext('2d') as unknown as OffscreenCanvasRenderingContext2D), plan, calm, heard); post(log); } catch { heard('over'); } };
  /** 盤の場所と大きさ。CSS がまだ届かず、場所が決まらなければ、次のコマで測り直す。描くのは、一覧の右から、一番奥の軌道の少し上まで */
  const size = () => {
    if (over) return;
    const b = getComputedStyle(home).position === 'absolute' && box(sheet.palm);
    if (!b || !b.every(Number.isFinite) || b[2] <= 0) { requestAnimationFrame(size); return; }
    const [w, h, k, x, y, u] = b, left = sheet.palm ? 0 : Math.floor(404 * u), top = Math.max(0, Math.floor(y + sheet.top * k)), W = w - left, H = h - top, d = Math.min(devicePixelRatio, sheet.palm ? 3 : 2, Math.sqrt(8e6 / (W * H))), now = [W, H, d, k, x - left, y - top, u];
    if (`${now}` === was) return;
    // 下絵は、場所が決まった時に、盤ごと少し大きい所から降りてくる（小さい所から広げると、右の端で線が切れて見える）
    if (!was) { const [plate] = home.children as unknown as HTMLElement[]; plate.style.transformOrigin = `${x - left}px ${y - top}px`; plate.animate([{ opacity: 0, transform: calm ? '' : 'scale(1.06)' }, {}], { duration: 500, easing: 'cubic-bezier(.2, .8, .2, 1)' }); }
    was = `${now}`;
    home.style.cssText = `left:${left}px;top:${top}px;width:${W}px;height:${H}px`;
    send({ size: now });
  }, turn = () => { setTimeout(size, 50); };
  /** React の画面に替わったら、同じ絵を移す */
  const place = () => { const to = [...document.querySelectorAll('.dxm-gate')].at(-1); if (!to || home.parentElement === to) return; to.prepend(home); to.setAttribute('aria-valuenow', `${Math.round((log.lit ?? 0) / 0.24)}`); if (was) size(); }, watch = new MutationObserver(place);
  try {
    const off = fresh().map((e) => e.transferControlToOffscreen()), code = `let f;const d=${draw};onmessage=({data:m})=>{f?f(m):f=d(m.off.map((e)=>e.getContext('2d',{willReadFrequently:true})),m.plan,m.calm,(x)=>postMessage(x))}`; // GPU では描かない（はじめての端末では、GPU の下ごしらえで 0.2 秒ほど止まる）
    worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    worker.onmessage = (e) => heard(e.data);
    worker.onerror = here;
    worker.postMessage({ off, plan, calm }, off);
    post = (n) => worker!.postMessage(n);
  } catch { here(); }
  return { show: () => { place(); watch.observe(document, { childList: true, subtree: true }); addEventListener('resize', turn); size(); }, lit: (lit) => { send({ lit }); if (lit > 23 && !was) arrive(); }, done, full: () => { send({ full: true }); for (const e of [...home.children].slice(0, 2)) e.animate({ opacity: 0 }, { delay: 100, duration: 240, easing: 'cubic-bezier(.3, .45, .65, 1)', fill: 'forwards' }); }, front: (front) => send({ front }), end: () => { send({ end: true }); heard('over'); } };
}
/** [横, 縦, 盤の拡大, 中心の x, y, 1440×810 の 1px]。PC は入口の構図（three/dxmap/view.ts の fitSky）と同じ値になる式、手のひらの版は CSS で決めた手前の球の場所 */
export function boxOf(palm: boolean): number[] | undefined {
  const w = innerWidth, h = innerHeight, u = Math.min(w / 1440, h / 810);
  if (!palm) { const k = Math.min(415.2 * u - 29.7, 376.5 * u + 0.556 * (h - 810 * u)); return [w, h, k, w / 2 + 37.1 + 221.85 * u + 0.128 * (k - 376.5 * u), h / 2 + 32 * u - 0.1178 * k, u]; }
  const spot = document.querySelector('.pk-spot'), stage = document.querySelector<HTMLElement>('.pk-stage');
  if (!spot || !stage) return;
  const g = getComputedStyle(spot);
  return [stage.offsetWidth, stage.offsetHeight, parseFloat(g.width), parseFloat(g.left), parseFloat(g.top), 1];
}
