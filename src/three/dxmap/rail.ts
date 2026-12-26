/* 画面の例を開いた時の、左の業務の並び。文字（JobRail.tsx）と 3D の球（engine.ts）が、同じ式で場所を決める。
   長さは 1440×810 のときの px。y は画面の高さの真ん中からの差 */

const ARC = { x: -268, y: 51, r: 505 };
/** 並びの真ん中と高さ（10 行のとき 1 行 60）。11 行になるときは、間を詰める */
const MIDDLE = 51, HEIGHT = 600;
export const RAIL_ROWS = 10;
/** 球の半径・選んだ球の倍率・暗い球の半径・球と名前の間 */
export const RAIL_BALL = { r: 24, chosen: 1.1, dark: 7, gap: 14 };
/** 盤の左の縁（側面を含まない） */
export const PANEL_LEFT = 432;

export const railStep = (rows: number) => HEIGHT / Math.max(RAIL_ROWS, rows);
export const railY = (row: number, rows: number) => MIDDLE - HEIGHT / 2 + railStep(rows) * (row + 0.5);
/** 弧の上の x */
export const railX = (y: number) => ARC.x + Math.sqrt(ARC.r ** 2 - (y - ARC.y) ** 2);

/** 流れ・芯・会計のほかに、いつも 1 行ずつ出す業種共通の業務の数（請求・入金と支払） */
const ALWAYS = 2;
/** 並びに出す業務の番号。残りの共通業務は、最後の「ほか」の 1 行にまとめる */
export function railJobs(kinds: readonly string[], current: number): number[] {
  const first = kinds.indexOf('common');
  return kinds.flatMap((_, i) => (first < 0 || i < first + ALWAYS || i === current ? [i] : []));
}
