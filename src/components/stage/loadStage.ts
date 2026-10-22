/* three.js とステージを dynamic import で読む（最初の JS には含めない）。
   何度呼んでも読み込みは 1 回。WebGL を確かめてから呼ぶ（hasWebGL）。 */

type StageModule = typeof import('../../three/stage');

let pending: Promise<StageModule> | null = null;

export function loadStage(): Promise<StageModule> {
  if (!pending) {
    pending = import('../../three/stage');
    // 失敗したら、次に呼んだときにもう一度読む
    pending.catch(() => { pending = null; });
  }
  return pending;
}
