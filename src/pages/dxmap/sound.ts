/* 静かな音。最初は無音で、ボタンで入れたときに初めて AudioContext を作る。
   五音音階なので、どの順で鳴っても濁らない */

const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880];

export interface Sound {
  setOn(on: boolean): void;
  /** 波が広がるときの低い音 */
  wave(strength: number): void;
  /** 業務が 1 つ開くときの高い音 */
  chime(index: number, delay: number): void;
  close(): void;
}

export function createSound(): Sound {
  let ctx: AudioContext | null = null, out: GainNode | null = null, on = false;

  function tone(freq: number, at: number, gain: number, length: number) {
    if (!ctx || !out) return;
    const osc = ctx.createOscillator(), vol = ctx.createGain();
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(0, at);
    vol.gain.linearRampToValueAtTime(gain, at + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(vol).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  function open() {
    ctx = new AudioContext();
    out = ctx.createGain();
    const delay = ctx.createDelay(1), feedback = ctx.createGain();
    delay.delayTime.value = 0.27;
    feedback.gain.value = 0.32;
    out.connect(ctx.destination);
    out.connect(delay).connect(feedback).connect(delay);
    feedback.connect(ctx.destination);
  }

  const sound: Sound = {
    setOn(next) {
      on = next;
      if (!on) return;
      if (!ctx) open();
      void ctx!.resume();
      sound.wave(0.8);
    },
    wave(strength) {
      if (!on || !ctx) return;
      const t = ctx.currentTime, k = Math.min(1, strength);
      tone(98, t, 0.16 * k, 1.5);
      tone(196, t + 0.02, 0.07 * k, 1.1);
    },
    chime(index, delay) { if (on && ctx) tone(SCALE[index % SCALE.length], ctx.currentTime + delay, 0.05, 1.2); },
    close() { void ctx?.close(); ctx = out = null; on = false; },
  };
  return sound;
}
