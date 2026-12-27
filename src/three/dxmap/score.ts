/* 動きの楽譜。時間・ばね・波の強さは、このファイルだけに置く。
   ミリ秒の 0 は「指を離した時」。ばねは [遅れ, 硬さ, 止まりやすさ]、ほかは [遅れ, 長さ]。
   「先端」と書いた行は、波の先端がその場所に届いた時刻から数える */
import { bezier } from './time';

export type Wait = readonly [delay: number, ms: number];
export type Bounce = readonly [delay: number, stiffness: number, damping: number];
type Pair = readonly [number, number];

export const DROP = bezier(0.3, 0, 0.4, 1), FALL = bezier(0.4, 0, 0.75, 0.7), PLATE = bezier(0.32, 0, 0.1, 1), SHUT = bezier(0.4, 0, 0.2, 1), LINE = bezier(0.3, 0, 0.1, 1);

/** 2 回目から速くする倍率。同じ操作の何回目かで決め、間・長さ・ばね・波のすべてに同じだけ掛ける。60 秒さわらなければ 1 に戻す */
export const PACE = { steps: [1, 0.7, 0.55], forget: 60000 };

/** 触れる・押す。grow: 球の大きさの増え方 / name: 名前の大きさ / dim: ほかの名前の濃さ / hit: 大きくなった名前に隠れる名前の濃さ / lift: 模型の明るさ [普段, 触れた球, ほかの球] */
export const TOUCH = {
  in: 120, out: 240, grow: { hero: 0.06, big: 0.12, small: 0.16, job: 0.12 },
  down: [90, 0.95] as Pair, pop: [90, 1.05] as Pair, settle: [260, 20] as Pair, tilt: 90,
  name: [1.15, 1.1, 1.06, 1.03, 1], dim: 0.5, hit: 0.2, lift: [0.3, 0.85, 0.1], jobLift: [0.24, 0.62, 0.12],
};

/** 探した言葉に当てはまる球を灯し、ほかを沈める。ring: 灯した球の輪の強さ / lift: 灯した球に足す明るさ / sink: 沈めた球から引く明るさと、模型の明るさの倍率 */
export const LIT = { ms: 260, ring: 0.92, lift: 0.08, sink: [0.3, 0.38] as Pair };
/** 「うちもこれ」の小旗。棒の長さ（足す, 球の半径に掛ける）は、球の上と、名前が球の上に出る業務（台座の右手前）で変える */
export const FLAG = { up: [260, 17] as Pair, down: 160, tall: { top: [0.34, 0.26] as Pair, side: [0.42, 0.62] as Pair }, wide: [0.72, 0.42] as Pair };

/** 入口が現れる。波が金の球の台から広がり、先端が着いた球から上がる。wave: 波の強さ / sun: 金の球がせり上がる / slow: 波の遅さ（ほかの波の何倍の時間で広がるか） / name: 着いてから名前が出るまで / tag: 同じく、印が出るまで / late: 後から届いた模型を薄く替える時間 */
export const FIRST = { wave: 0.9, sun: [0, 84, 16.4] as Bounce, slow: 1.2, stand: [0, 200] as Wait, lamp: [0, 300] as Wait, planet: [190, 20] as Pair, name: [140, 150] as Wait, tag: [300, 240] as Wait, late: 300 };
/** 入口 → 業種 */
export const ENTER = {
  camera: [80, 49, 14] as Bounce, drive: [70, 62, 15] as Bounce, hop: 0.42,   // 選んだ球: 座を離れ、中央へ移り、台に収まる
  sun: [0, 170] as Wait, pedestal: [10, 150] as Wait, seat: [110, 150] as Wait,   // 金の球は井戸へ沈む
  base: [130, 230, 22] as Bounce, pillar: [280, 260, 24] as Bounce, lamp: [0, 300] as Wait,   // 中央の台がせり上がり、柱が伸びる
  leave: 150, leaveSmall: 110, early: 110,   // 先端が球の縁に届いたら、盤へ引き込む。選んだ球の通り道にある球は early だけ先に
  job: [210, 20] as Pair, cart: [260, 24] as Pair, flash: [90, 300] as Wait, grow: 0.88,   // 先端が届いた場所で、業務がせり上がる
  name: [90, 150] as Wait, nameUp: 6,
  arm: [210, 150, 22] as Bounce, compass: [380, 180, 19.5] as Bounce, lock: 1.3,   // 真鍮の腕が伸び、請求・入金と支払へ開いて止まる
  oldNames: [0, 100] as Wait, pressedName: [150, 110] as Wait, hills: [0, 600] as Wait,
};
/** 業種を続けて替える: 業務をたたみ、中央の球が台の井戸へ沈んで、次の球が同じ井戸から上がる */
export const CHANGE = { fold: [0, 170] as Wait, names: [0, 90] as Wait, sink: [10, 180] as Wait, refit: 190, rise: [180, 130, 17.5] as Bounce, pillar: [0, 130] as Wait, pillarUp: [320, 260, 24] as Bounce };
/** 業務 → 画面の例。真鍮の柱が立つ → 柱からガラスを右へ引き出す → 紙はガラスの右端の 24u 内側を追う */
export const OPEN_UP = {
  /** 波の [強さ, 速さ, 光の帯の幅] */
  wave: [0.28, 1.7, 0.4] as const, camera: [0, 150, 24.5] as Bounce,
  /** 球が左の弧へ飛ぶ。近い業務ほど先に（1 あたり slope、最大 most ms） */
  arc: { spring: [150, 22.5] as Pair, slope: 6, most: 50 }, depth: 2.4,
  names: [0, 80] as Wait, mechanism: [0, 150] as Wait, light: [0, 200] as Wait, fill: [200, 300] as Wait, drop: [0, 80] as Wait,
  /** 飛ぶ球は、中央の球の外周からこの距離（u）だけ外を回る */
  clear: 24, more: [200, 210, 20] as Bounce,
  mast: [30, 170] as Wait, plate: [120, 370] as Wait, track: [120, 320] as Wait,
  head: [120, 150] as Wait, sheet: [160, 60, 24] as const, foot: [290, 170, 40] as const, rod: [400, 140] as Wait, clamp: [500, 420, 26] as Bounce,
};
/** 次の業務へ（盤は動かさない） */
export const SWAP = { rod: [0, 260, 30] as Bounce, old: [0, 80] as Wait, next: [80, 200] as Wait, rise: 16, shift: [0, 260, 30] as Bounce };
/** 左の業務の並びと、一覧（探した結果など）を入れ替える */
export const RAIL_SWAP = { out: [0, 120] as Wait, line: [0, 200] as Wait, more: [60, 210, 20] as Bounce, clamp: [160, 420, 26] as Bounce };
/** 画面を閉じる */
export const SHUT_DOWN = {
  /** 全業種へまっすぐ戻るとき、盤が閉じるのを待つ時間 / 業種の段に戻るとき、見出しの続きを待たせる時間 */
  home: 230, head: 90,
  inside: [0, 60] as Wait, plate: [40, 220] as Wait, mast: [215, 110] as Wait, paper: 300, camera: [30, 90, 19] as Bounce, arc: [30, 90, 17] as Bounce,
  /** 元の業務の球が、着いたときに小さく沈んで受け止める [時刻, 大きさ, 硬さ, 止まりやすさ] */
  caught: [300, 0.9, 300, 19] as const, mechanism: 460, light: [260, 300] as Wait, fill: [0, 160] as Wait, names: [340, 150] as Wait, more: [0, 70] as Wait, rod: [0, 60] as Wait,
  arms: [180, 150, 22] as Bounce, fan: [320, 180, 19.5] as Bounce, track: [0, 160] as Wait,
};
/** 全業種に戻る */
export const HOME = {
  gather: 520, camera: [30, 60, 15.5] as Bounce, drive: [20, 78, 17.2] as Bounce, sun: [230, 120, 20.5] as Bounce, base: [60, 170] as Wait, arm: [0, 120] as Wait, planet: [190, 20] as Pair, job: 150,
  names: [0, 70] as Wait, entryNames: [570, 150] as Wait, entryTags: [680, 240] as Wait, seat: [200, 240, 24] as Bounce, hills: [0, 500] as Wait,
};
/** 業態を選ぶ。光が関わる業務を順に回り、関わらない業務は沈んで色が抜ける。
    enter: 業種に入ってから、前に選んでいた業態の光を出すまで / leg: 1 区間 [足す時間, 1 秒に進む長さ] / tail: 尾の長さ / trace: 残る跡の明るさ */
export const LENS = {
  dim: [90, 19] as Pair, lit: [260, 20] as Pair, sink: 0.2, rise: 0.05, shrink: 0.1, grow: 0.045, ring: 0.8, kick: 1.5,
  enter: 1500, delay: 160, leg: [130, 21] as Pair, tail: 1.5, trace: 0.42, clear: 300,
};
/** 問いから、答えになる業務へ走る光。span: 長さから出した時間の下限と上限 */
export const ASK = { speed: 21, span: [420, 780] as Pair, tail: 2.2, trace: 0 };
/** お金の流れ。go: 5 つの球が渡って並ぶ / back: 元に戻る / fold: 腕と奥の弧をたたむ / stagger: 右の光の遅れ / stream: 流れ続ける粒が 1 秒に進む長さ */
export const MONEY = {
  go: [180, 1300] as Wait, back: 1050, away: [0, 170] as Wait, fold: [0, 60, 15.5] as Bounce, caption: [120, 20] as Pair, speed: 7.2, stagger: 120, tail: 1.3, trace: 0.55, stream: 0.62,
  /** 採算の球が受け止める勢い / 計器が見え始めるまで */
  land: 0.9, gauge: [700, 500] as Wait,
};
/** 光の色 [金, 銀] と、頭が盤と球に落とす灯り [強さ, 届く範囲, 減り方, 道からの高さ] */
export const GLEAM = { gold: [1, 0.66, 0.2] as const, silver: [0.62, 0.77, 1] as const, lamp: [5.6, 3.4, 1.5, 0.34] as const };
/** 「目的と測り方」を開け閉めする間に、盤を右へ寄せる */
export const BESIDE: Wait = [0, 550];
/** 波の強さ: 画面の例が無い業務 / 何も無い盤 / 開いたとき。again: 同じ所の連打をまとめる間隔 */
export const TAP = { closed: 0.5, plate: 0.4, again: 250, life: 2600 };
/** 何もしていない時。模型は正面から左右 12 度を往復する。dials: 4 つの輪が 1 秒に回る角度（度）。pulse: [間隔, 強さ] */
export const IDLE = { sway: [0.209, 26] as Pair, swayJob: [0.2, 19] as Pair, crane: [0.45, 21] as Pair, dials: [0.9, -0.6, 0.45, -0.3], pulse: [14000, 0.36] as Pair, stop: 600 };
/** 場面ごとの値 [入口, 業種, 画面の例] または [入口, 業種] */
export const MOOD = { cross: [1, 0.5, 0.14], fog: [[17, 33], [19, 36]], center: [0.56, 0.5, 0.2], hills: [-3.4, -1.9], lampY: [1.1, 0.42], lamp: [4.6, 5] };
/** 「視差効果を減らす」: 前の絵を溶かして替える時間 */
export const DISSOLVE = 160;
