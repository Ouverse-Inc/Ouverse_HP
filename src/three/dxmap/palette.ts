/* 模型の色と質感の表。名前は Blender の台本（design-proposals/_tools/dxmap-models/kit.py の MATERIALS）と同じ。
   模型は、書き出すとき（bake.mjs）に「不透明・半透明・ガラス」の 3 枚へまとめ、頂点にこの表の番号を持たせる。
   色や質感はここを直すだけで変わる（模型は作り直さない）。名前の順と kind を変えたときだけ、模型を書き出し直す */

/** 地の色（空・霧・山の塗り） */
export const SPACE = 0x061021;

/** solid: 不透明 / veil: 半透明（縁ほど濃い）/ clear: ガラスと網（奥の物が見える） */
export type Kind = 'solid' | 'veil' | 'clear';
export const KINDS: readonly Kind[] = ['solid', 'veil', 'clear'];

export interface Look { name: string; color: number; opacity: number; rough: number; metal: number; kind: Kind; /** 自分で光る */ glow?: true }

const look = (name: string, color: number, opacity = 1, rough = 0.42, metal = 0.03, kind: Kind = opacity >= 0.95 ? 'solid' : 'veil'): Look => ({ name, color, opacity, rough, metal, kind });

/** 並びの番号を頂点に焼き込む。足すときは最後に足す */
export const PALETTE: readonly Look[] = [
  look('ground', 0x22375a, 1, 0.7),
  look('concrete', 0x93a2b8, 0.8),
  look('steel', 0xb4c4dc, 0.96, 0.34, 0.55),
  look('rebar', 0xa9683d),
  look('dark', 0x1b2943, 1, 0.42, 0.3),
  look('yellow', 0xf0a51c),
  look('plank', 0xa0713f),
  look('white', 0xe4ebf6),
  look('blue', 0x2a5ce6),
  look('orange', 0xe25a1e),
  look('green', 0x3f8a68),
  look('red', 0xc24632),
  look('cream', 0xeedcb8),
  look('water', 0x3f8fd8, 0.82),
  look('glass', 0x3a74e8, 0.42, 0.05, 0.03, 'clear'),
  look('mesh', 0x5a90ea, 0.26, 0.42, 0.03, 'clear'),
  { ...look('light', 0xffd48a), glow: true },
];
