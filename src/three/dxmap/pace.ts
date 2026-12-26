/* 描く細かさと、描く回数を決める。細かさ = CSS の 1px あたりの画素数 */

interface Tier { move: number; idle: number; still: number; samples: number; /** 何コマに 1 回、写り込みと影を描き直すか */ mirror: number; shadow: number }
/** 高・中・低。move: 動いている間、idle: 待機のゆっくりした動き（描く回数が半分なので、その分だけ細かくする）、still: 止まった時 */
const TIERS: readonly Tier[] = [
  { move: 1.25, idle: 1.75, still: 2, samples: 4, mirror: 1, shadow: 1 },
  { move: 1, idle: 1.4, still: 1.5, samples: 4, mirror: 2, shadow: 2 },
  { move: 0.75, idle: 1, still: 1.25, samples: 2, mirror: 3, shadow: 3 },
];
/** 3D の面の画素の上限（2560×1600 くらい）。4K の画面でもこれを超えない */
const MOST = 4.2e6;
/** 1 枚を描く時間（ms）がこれより短ければ、高・中 */
const FAST = [6, 12];
/** 待機がこのコマ数だけ遅れなく続いたら、1 段戻してみる。行ったり来たりしないよう、CLIMBS 回まで */
const CALM = 120, CLIMBS = 3;

export interface Canvas {
  size(): { width: number; height: number };
  setQuality(pixelsPerPx: number, samples: number): void;
  render(shadows: boolean, mirror: boolean): void;
  /** GPU が描き終わるまで待つ */
  finish(): void;
}

export class Pace {
  private tier = 1; private climbs = 0; private n = 0; private seen = 0; private late = 0;
  private mode: 'move' | 'idle' | 'still' = 'move';
  /** いま効いている細かさ。0 なら次のコマで決め直す */
  private ratio = 0; private asleep = false; private odd = false;
  constructor(private readonly canvas: Canvas) {}
  private apply() {
    const { width, height } = this.canvas.size(), tier = TIERS[this.tier], ratio = Math.min(tier[this.mode], Math.sqrt(MOST / Math.max(1, width * height)));
    if (ratio !== this.ratio) this.canvas.setQuality(this.ratio = ratio, tier.samples);
  }
  private enter(mode: 'move' | 'idle' | 'still') { if (this.mode !== mode) { this.mode = mode; this.seen = this.late = 0; } this.apply(); }
  private shift(by: number) { this.tier += by; this.ratio = 0; this.apply(); }
  /** 読み込みの最後に 1 回。「中」で 4 枚描き、かかった時間で段を決める */
  pick() {
    const { canvas } = this;
    this.apply();
    canvas.render(true, true);
    canvas.finish();
    const from = performance.now();
    for (let i = 0; i < 4; i++) canvas.render(true, true);
    canvas.finish();
    const ms = (performance.now() - from) / 4;
    this.shift(ms < FAST[0] ? -1 : ms < FAST[1] ? 0 : 1);
  }
  /** 次のコマを必ず描く（大きさが変わった・描画面が戻った） */
  wake() { this.asleep = false; this.ratio = 0; }
  /** 毎コマ呼ぶ。busy: 動きの途中。idle: ゆっくりした待機の動きがある。ms: 前のコマからの時間 */
  frame(busy: boolean, idle: boolean, ms: number) {
    const { canvas } = this, tier = TIERS[this.tier];
    if (busy) {
      this.enter('move');
      this.asleep = false;
      this.n++;
      canvas.render(this.n % tier.shadow === 0, this.n % tier.mirror === 0);
      this.watch(ms);
    } else if (idle) { // 待機は 1 秒に 30 回
      this.enter('idle');
      this.asleep = false;
      this.climb(ms);
      this.odd = !this.odd;
      if (this.odd) return;
      this.n++;
      canvas.render(this.n % 4 === 0, this.n % 2 === 0);
    } else if (!this.asleep) { // 止まったら、細かい絵を 1 枚描いて休む
      this.enter('still');
      this.asleep = true;
      canvas.render(true, true);
      canvas.render(false, false);
    }
  }
  /** 待機に余裕が続いたら、1 段戻す（読み込みの直後だけ混んでいたときに、粗いままにしない） */
  private climb(ms: number) {
    if (this.tier === 0 || this.climbs >= CLIMBS) return;
    this.seen = ms > 21 ? 0 : this.seen + 1;
    if (this.seen < CALM) return;
    this.seen = 0;
    this.climbs++;
    this.shift(-1);
  }
  /** 動いている間に遅れが続いたら、1 段落とす */
  private watch(ms: number) {
    if (ms > 200) return;
    this.seen++;
    if (ms > 21) this.late++;
    if (this.seen < 24) return;
    if (this.late > 12 && this.tier < TIERS.length - 1) this.shift(1);
    this.seen = this.late = 0;
  }
}
