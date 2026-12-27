/* 描く細かさと、描く回数を決める。細かさ = CSS の 1px あたりの画素数。画面の倍率より細かく描いた分は、縮めて縁をなめらかにする（post.ts） */

interface Tier {
  /** 動いている間・待機のゆっくりした動き（描く回数が半分なので、その分だけ細かくする）・止まった時 */
  move: number; idle: number; still: number;
  /** 3D の面の画素の上限 */
  most: number;
  /** 何コマに 1 回、写り込みと影を描き直すか [動いている間, 待機] */
  mirror: readonly [number, number]; shadow: readonly [number, number];
}
/** 高・中・低 */
const TIERS: readonly Tier[] = [
  { move: 2, idle: 2, still: 2, most: 14.8e6, mirror: [1, 1], shadow: [1, 1] }, // 2560×1440 の 2 倍まで
  { move: 1.5, idle: 1.75, still: 2, most: 8.3e6, mirror: [1, 2], shadow: [1, 4] },
  { move: 1, idle: 1.4, still: 1.5, most: 4.2e6, mirror: [2, 2], shadow: [2, 4] },
];
/** 高の細かさで 1 枚を描く時間（ms）がこれより短ければ、高・中。1 コマは 16.7ms で、中は高の 6 割の時間で描ける */
const FAST = [14, 22];
/** 続けて何枚描いて測るか・何回測るか。1 枚ずつ待つと、GPU が合間に休んで遅く出る。混んだ時に引きずられないよう、一番速かった回で決める */
const RUN = 4, TRIES = 3;
/** 段を下げた後、待機がこのコマ数だけ遅れなく続いたら、短く測り直す。RETRIES 回まで。はっきり遅かった端末（境目の 3 倍）では、測るだけで止まって見えるので測り直さない */
const CALM = 180, RETRIES = 2;

export interface Canvas {
  size(): { width: number; height: number };
  setQuality(pixelsPerPx: number): void;
  render(shadows: boolean, mirror: boolean): void;
  /** GPU が描き終わるまで待つ */
  finish(): void;
}

export class Pace {
  private tier = 0; private retries = 0; private n = 0; private seen = 0; private late = 0;
  private mode: 'move' | 'idle' | 'still' = 'move';
  /** 前に測った、1 枚の時間 */
  private took = 0;
  /** いま効いている細かさ。0 なら次のコマで決め直す */
  private ratio = 0; private asleep = false; private odd = false;
  constructor(private readonly canvas: Canvas) {}
  private apply() {
    const { width, height } = this.canvas.size(), tier = TIERS[this.tier], ratio = Math.min(tier[this.mode], Math.sqrt(tier.most / Math.max(1, width * height)));
    if (ratio !== this.ratio) this.canvas.setQuality(this.ratio = ratio);
  }
  private enter(mode: 'move' | 'idle' | 'still') { if (this.mode !== mode) { this.mode = mode; this.seen = this.late = 0; } this.apply(); }
  private shift(tier: number) { this.tier = tier; this.ratio = 0; this.apply(); }
  /** 高の細かさで描いて測り、段を決める。素材とシェーダーがそろってから呼ぶ。最後に、決めた段の絵を画面に残す */
  pick(tries = TRIES, run = RUN) {
    const { canvas } = this;
    this.shift(0);
    canvas.render(true, true); // 1 枚目は、面を用意する時間が入る
    canvas.finish();
    let ms = Infinity;
    for (let i = 0; i < tries && ms > FAST[0]; i++) {
      const from = performance.now();
      for (let k = 0; k < run; k++) canvas.render(true, true);
      canvas.finish();
      ms = Math.min(ms, (performance.now() - from) / run);
      if (i && ms > FAST[1] * 2) break; // はっきり重い端末を、それ以上待たせない（1 回だけの遅れでは決めない）
    }
    this.took = ms;
    const tier = ms <= FAST[0] ? 0 : ms <= FAST[1] ? 1 : 2;
    if (tier) { this.shift(tier); canvas.render(true, true); }
  }
  /** 次のコマを必ず描く（大きさが変わった・描画面が戻った） */
  wake() { this.asleep = false; this.ratio = 0; }
  /** 毎コマ呼ぶ。busy: 動きの途中。idle: ゆっくりした待機の動きがある。ms: 前のコマからの時間 */
  frame(busy: boolean, idle: boolean, ms: number) {
    const { canvas } = this, { shadow, mirror } = TIERS[this.tier];
    if (busy) {
      this.enter('move');
      this.asleep = false;
      this.n++;
      canvas.render(this.n % shadow[0] === 0, this.n % mirror[0] === 0);
      this.watch(ms);
    } else if (idle) { // 待機は 1 秒に 30 回
      this.enter('idle');
      this.asleep = false;
      this.odd = !this.odd;
      if (this.odd) { this.retry(ms); return; }
      this.n++;
      canvas.render(this.n % shadow[1] === 0, this.n % mirror[1] === 0);
    } else if (!this.asleep) { // 止まったら、細かい絵を 1 枚描いて休む
      this.enter('still');
      this.asleep = true;
      canvas.render(true, true);
      canvas.render(false, false);
    }
  }
  /** 待機に余裕が続いたら、測り直す（ほかの仕事で混んでいた時に下げたまま、粗い絵を見せ続けない） */
  private retry(ms: number) {
    if (this.tier === 0 || this.retries >= RETRIES || this.took > FAST[1] * 3) return;
    this.seen = ms > 21 ? 0 : this.seen + 1;
    if (this.seen < CALM / 2) return;
    this.seen = 0;
    this.retries++;
    this.pick(1, 2);
  }
  /** 動いている間に遅れが続いたら、1 段落とす */
  private watch(ms: number) {
    if (ms > 200) return;
    this.seen++;
    if (ms > 21) this.late++;
    if (this.seen < 24) return;
    if (this.late > 12 && this.tier < TIERS.length - 1) this.shift(this.tier + 1);
    this.seen = this.late = 0;
  }
}
