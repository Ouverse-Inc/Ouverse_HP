/* 波に合わせた静かな音。最初は無音で、ボタンで入れたときに初めて AudioContext を作る。どの音も「その場所に波の先端が届く時刻」に鳴らす */

/** 業務が届く順に鳴らす 6 つの高さ（低い順） */
const NOTES = [293.66, 329.63, 392, 440, 523.25, 587.33];
/** 音は、絵が出るまでの遅れの分だけ待たせる（秒） */
const LATE = 0.07;

export interface Sound {
  setOn(on: boolean): void;
  /** 業種に入って波が広がる。delays: 17 の業務に波が届くまでの ms */
  wave(delays: readonly number[]): void;
  /** 途中でやめる */
  hush(): void;
  close(): void;
}

export function createSound(): Sound {
  let ctx: AudioContext | null = null, out: GainNode | null = null, on = false, live: OscillatorNode[] = [];

  function tone(freq: number, at: number, length: number, volume: number) {
    if (!ctx || !out) return;
    const osc = ctx.createOscillator(), vol = ctx.createGain();
    osc.frequency.value = freq;
    vol.gain.setValueAtTime(0, at);
    vol.gain.linearRampToValueAtTime(volume, at + 0.012);
    vol.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(vol).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.02);
    live.push(osc);
    osc.onended = () => { live = live.filter((o) => o !== osc); };
  }

  const sound: Sound = {
    setOn(next) {
      on = next;
      if (!on) { sound.hush(); return; }
      if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.connect(ctx.destination); }
      void ctx.resume();
      out!.gain.cancelScheduledValues(0);
      out!.gain.value = 1;
      tone(392, ctx.currentTime, 0.35, 0.05);
    },
    wave(delays) {
      if (!on || !ctx || !out) return;
      sound.hush();
      const t = ctx.currentTime + LATE, sorted = [...delays].sort((a, b) => a - b), first = sorted[0], step = (sorted[sorted.length - 1] - first) / NOTES.length || 1;
      out.gain.setValueAtTime(1, t);
      tone(196, t, 0.5, 0.09);
      tone(392, t, 0.5, 0.06);
      NOTES.forEach((f, i) => { const from = first + step * i; tone(f, t + (sorted.find((d) => d >= from - 1 && d < from + step) ?? from) / 1000, 0.35, 0.045); });
    },
    hush() {
      if (!ctx || !out) return;
      const t = ctx.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.06);
      for (const osc of live) osc.stop(t + LATE);
    },
    close() { void ctx?.close(); ctx = out = null; on = false; },
  };
  return sound;
}
