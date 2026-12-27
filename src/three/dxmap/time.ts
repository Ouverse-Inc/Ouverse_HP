/* 時間の道具。時計は 1 本（ミリ秒）。どの値も「時刻を渡すと決まった値を返す式」で持ち、コマごとの足し込みをしない。
   だから、描く間隔が乱れても同じ絵になり、途中で行き先を替えても、位置と速さがつながる */

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

export type Curve = (x: number) => number;
/** CSS の cubic-bezier と同じ曲線 */
export const bezier = (x1: number, y1: number, x2: number, y2: number): Curve => {
  const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let low = 0, high = 1, u = x;
    for (let i = 0; i < 24; i++) {
      const v = at(x1, x2, u);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) low = u; else high = u;
      u = (low + high) / 2;
    }
    return at(y1, y2, u);
  };
};
export const OUT = bezier(0.2, 0.7, 0.2, 1);

/** [値, 速さ]。t は区間の始まりからの秒 */
type Motion = (t: number) => readonly [number, number];

/** ばね（重さ 1）の解。行き先までのずれ u0 と速さ v0 から、t 秒後の [ずれ, 速さ] */
function springOf(u0: number, v0: number, k: number, c: number): Motion {
  const w = Math.sqrt(k), z = c / (2 * w);
  if (z < 0.999) {
    const d = w * Math.sqrt(1 - z * z), b = (v0 + z * w * u0) / d;
    return (t) => { const e = Math.exp(-z * w * t), C = Math.cos(d * t), S = Math.sin(d * t); return [e * (u0 * C + b * S), e * ((b * d - z * w * u0) * C - (u0 * d + z * w * b) * S)]; };
  }
  if (z < 1.001) { const b = v0 + w * u0; return (t) => { const e = Math.exp(-w * t); return [(u0 + b * t) * e, (b - w * (u0 + b * t)) * e]; }; }
  const q = Math.sqrt(z * z - 1) * w, r1 = q - z * w, r2 = -q - z * w, a = (v0 - r2 * u0) / (r1 - r2), g = u0 - a;
  return (t) => { const A = a * Math.exp(r1 * t), G = g * Math.exp(r2 * t); return [A + G, r1 * A + r2 * G]; };
}

/** 1 つの値の動き。区間を積み、時刻を渡すと値を返す */
export class Track {
  private readonly parts: { from: number; to: number; at: Motion }[];
  constructor(value = 0) { this.parts = [{ from: -1e12, to: value, at: () => [value, 0] }]; }
  private read(t: number) {
    let i = this.parts.length - 1;
    while (i && this.parts[i].from > t) i--;
    const p = this.parts[i];
    return p.at(Math.max(0, t - p.from) / 1000);
  }
  at(t: number) { return this.read(t)[0]; }
  speed(t: number) { return this.read(t)[1]; }
  /** 最後の行き先 */
  get to() { return this.parts[this.parts.length - 1].to; }
  /** t より後の予約を捨てる */
  free(t: number) { while (this.parts.length > 1 && this.parts[this.parts.length - 1].from > t) this.parts.pop(); return this; }
  private put(t: number, to: number, make: (value: number, speed: number) => Motion) {
    while (this.parts.length > 1 && this.parts[this.parts.length - 1].from >= t) this.parts.pop();
    const [x, v] = this.read(t);
    this.parts.push({ from: t, to, at: make(x, v) });
    if (this.parts.length > 10) this.parts.splice(1, 1);
    return this;
  }
  /** ばねで行く。今の速さを引き継ぐ。kick は加える速さ */
  spring(to: number, t: number, k: number, c: number, kick = 0) {
    return this.put(t, to, (x, v) => { const f = springOf(x - to, v + kick, k, c); return (s) => { const [u, w] = f(s); return Math.abs(u) + Math.abs(w) < 1e-6 ? [to, 0] : [to + u, w]; }; });
  }
  /** 決まった長さと曲線で行く */
  ease(to: number, t: number, ms: number, curve: Curve = OUT) {
    return this.put(t, to, (x) => { const d = ms / 1000, g = (s: number) => x + (to - x) * curve(d > 0 ? s / d : 1); return (s) => [g(s), s >= d ? 0 : (g(s + 0.001) - g(s)) * 1000]; });
  }
  set(to: number, t: number) { return this.put(t, to, () => () => [to, 0]); }
}

/** 進み続ける値（模型の首振り・目盛りの輪）。止めるときも速さをなだらかに変える */
export class Drift {
  private t = 0; private p = 0; private a = 1; private b = 1; private d = 1;
  at(t: number) { const s = Math.max(0, t - this.t), m = Math.min(s, this.d); return this.p + this.a * m + ((this.b - this.a) * m * m) / (2 * this.d) + this.b * (s - m); }
  to(rate: number, t: number, ms: number) {
    if (rate === this.b) return;
    const p = this.at(t), a = mix(this.a, this.b, clamp((t - this.t) / this.d));
    this.t = t; this.p = p; this.a = a; this.b = rate; this.d = Math.max(1, ms);
  }
}

/** 波の先端。R(s) = A(1 − e^(−s/T)) + V s。押した所から速く出て、静まりながら広がる（盤の長さと秒） */
const FRONT = { A: 8.4, T: 0.3, V: 4.4, END: 12.6, PAST: 1.6 };
export const reach = (s: number) => FRONT.A * (1 - Math.exp(-s / FRONT.T)) + FRONT.V * s;
/** 先端が距離 d に届く秒（reach の逆） */
function reachTime(d: number) {
  if (d <= 0) return 0;
  let low = 0, high = 8;
  for (let i = 0; i < 40; i++) { const m = (low + high) / 2; if (reach(m) < d) low = m; else high = m; }
  return (low + high) / 2;
}
/** 外へ広がる・内へ集まる、を同じ 1 つの半径で持つ。向きを替えても半径がつながる */
export class Front {
  x = 0; z = 0;
  /** 外へ広がっているか */
  out = false;
  /** 集まり終わる時刻 */
  end = 0;
  private f: (t: number) => number = () => -9;
  /** 先端が距離 d に届く時刻 */
  when: (d: number) => number = () => Infinity;
  R(t: number) { return this.f(t); }
  spread(x: number, z: number, t: number, K: number) {
    const from = Math.max(0, this.out || Math.hypot(x - this.x, z - this.z) < 0.01 ? this.f(t) : 0), s0 = reachTime(from);
    this.x = x; this.z = z; this.out = true;
    this.f = (q) => reach(Math.max(0, q - t) / 1000 / K + s0);
    this.when = (d) => (d <= from ? t : t + (reachTime(d) - s0) * 1000 * K);
  }
  /** 内へ集まる。ms で中心に着く（少しずつ速くなる）。途中からなら、残りの割合の時間だけ使う */
  gather(t: number, ms: number, x = this.x, z = this.z) {
    const from = Math.min(FRONT.END, this.f(t)), span = from + FRONT.PAST, T = ms * clamp(from / FRONT.END, 0.3, 1), E = 1.25;
    this.x = x; this.z = z; this.out = false;
    this.f = (q) => from - span * clamp((q - t) / T) ** E;
    this.when = (d) => (d >= from ? t : t + T * ((from - d) / span) ** (1 / E));
    this.end = t + T;
  }
}
