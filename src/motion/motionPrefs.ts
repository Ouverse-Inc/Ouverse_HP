/* 「視差効果を減らす」の判定と、「動きを再生／止める」の保存（このタブの中だけ: sessionStorage）。
   index.html の <head> の小さなスクリプトも同じ規則で html のクラスを決めている（最初の描画の前に必要なため）。
   規則を変えるときは、両方を直す。 */

export const MOTION_STORAGE_KEY = 'ouverse:motion';
const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

export function reduceQuery(): MediaQueryList | null {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(REDUCE_QUERY) : null;
}

/** 'on': 利用者が再生を選んだ / 'off': 止めるを選んだ / null: 選んでいない */
export function readStoredMotion(): 'on' | 'off' | null {
  try {
    const v = window.sessionStorage.getItem(MOTION_STORAGE_KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function storeMotion(on: boolean) {
  try {
    window.sessionStorage.setItem(MOTION_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    /* プライベートブラウズなどで保存できなくても、このページの中では切り替わる */
  }
}

/** OS の設定と保存した選択から、動かすかを決める。
    「視差効果を減らす」の端末は、利用者が再生を選んだときだけ動かす */
export function resolveMotion(prefersStill: boolean, stored: 'on' | 'off' | null) {
  return prefersStill ? stored === 'on' : stored !== 'off';
}
