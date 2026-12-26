/** ばね。to() で行き先を決め、step() で毎フレーム近づける。行き過ぎて戻る動きが、波に乗って揺れる感じになる */
export class Spring {
  value: number;
  velocity = 0;
  target: number;
  private queued: { target: number; at: number } | null = null;

  constructor(value = 0, private readonly stiffness = 80, private readonly damping = 12) {
    this.value = this.target = value;
  }

  /** at: この時刻（秒）になってから動き出す */
  to(target: number, at = 0) { this.queued = { target, at }; }

  /** この値に固定する（手で動かしている間） */
  hold(value: number) { this.value = this.target = value; this.velocity = 0; this.queued = null; }

  /** はじく。今の動きに勢いを足す */
  kick(velocity: number) { this.velocity += velocity; }

  /** calm:「視差効果を減らす」の端末。途中の動きを見せず、行き先へ移す */
  step(dt: number, now: number, calm: boolean) {
    if (this.queued && (calm || now >= this.queued.at)) { this.target = this.queued.target; this.queued = null; }
    if (calm) { this.value = this.target; this.velocity = 0; return; }
    this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt;
    this.value += this.velocity * dt;
  }
}
