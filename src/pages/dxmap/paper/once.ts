/** 初めてなら true を返し、次からは false にする。保存を止めているブラウザでは、毎回初めてになる */
export function first(area: 'localStorage' | 'sessionStorage', key: string) {
  try {
    const store = window[area], seen = store.getItem(key) !== null;
    if (!seen) store.setItem(key, '1');
    return !seen;
  } catch { return true; }
}
