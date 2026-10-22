import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

// 合わせ直しを続ける時間（ミリ秒）
const REALIGN_MS = 3000;
// 利用者が自分で動かしたと判断する操作
const USER_EVENTS = ['wheel', 'touchstart', 'keydown', 'mousedown'] as const;

/** 前のトップページの id。古いリンクやブックマーク（/#works など）を、今の章へ読み替える */
const HASH_ALIASES: Record<string, string> = {
  works: 'approach',
  'contact-form': 'contact',
};

/** 移動先の見出しにフォーカスを移す（読み上げとキーボードの位置を移動先に合わせる） */
function focusTarget(el: HTMLElement) {
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

/** 動きを止めているとき（html.still）と、OS の「視差効果を減らす」がオンの端末（html.prefers-still）は瞬時に移動する。
    「視差効果を減らす」の人が「3Dの動きを再生」を押しても、動かすのは 3D だけ（motion.css と同じ方針） */
const scrollBehavior = (): ScrollBehavior => {
  const c = document.documentElement.classList;
  return c.contains('still') || c.contains('prefers-still') ? 'auto' : 'smooth';
};

// ページを移動したときのスクロール位置を決める。
// - 同じページの中の移動（トップで「サービス」を押すなど）: なめらかに動かし、移動先へフォーカスを移す。
//   移動先が固定ヘッダーの下に隠れないよう、html の scroll-padding-top（base.css）で余白を取る。
// - ハッシュなし（例: /identity）: ページの一番上へ戻す。
// - ハッシュあり（例: /#about）: id が一致する要素までスクロールする。
//   下層ページから <Link to="/#about"> で移動した場合も効くようにするため。
//   要素がまだ描画されていない場合に備えて、最大 60 フレーム（約 1 秒）待つ。
//   画像や文字の読み込みで下の要素が押し下げられることがあるので、移動後 3 秒間は位置を合わせ直す。
//   利用者がスクロールやキー操作をしたら、合わせ直しをやめる。
export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  // 直前の移動。StrictMode で effect が 2 回走っても、同じ移動（同じ key）は同じ扱いにする
  const last = useRef<{ key: string; path: string; inPage: boolean; firstLoad: boolean } | null>(null);

  useEffect(() => {
    let inPage: boolean, firstLoad: boolean;
    if (last.current && last.current.key === key) {
      ({ inPage, firstLoad } = last.current);
    } else {
      firstLoad = last.current === null;
      inPage = !firstLoad && last.current!.path === pathname;
      last.current = { key, path: pathname, inPage, firstLoad };
    }

    let id = '';
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      id = hash.slice(1);
    }
    id = HASH_ALIASES[id] ?? id;

    // 同じページの中の移動
    if (inPage) {
      const frame = requestAnimationFrame(() => {
        const el = id ? document.getElementById(id) : null;
        if (id && !el) return;
        if (el) {
          el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
          focusTarget(el);
        } else {
          window.scrollTo({ top: 0, behavior: scrollBehavior() });
        }
      });
      return () => cancelAnimationFrame(frame);
    }

    if (!id) {
      window.scrollTo(0, 0);
      return;
    }

    let target: HTMLElement | null = null;
    let frame = 0;
    let tries = 0;
    let userMoved = false;

    const realign = () => {
      if (!userMoved && target) target.scrollIntoView();
    };
    const findAndScroll = () => {
      target = document.getElementById(id);
      if (target) {
        target.scrollIntoView();
        // 別のページから移動してきたときは、移動先へフォーカスを移す（最初の読み込みでは移さない）
        if (!firstLoad) focusTarget(target);
        return;
      }
      if (tries < 60) {
        tries += 1;
        frame = requestAnimationFrame(findAndScroll);
      }
    };

    const onImageLoad = (event: Event) => {
      if (event.target instanceof HTMLImageElement) realign();
    };
    const onUserMove = () => {
      userMoved = true;
    };

    const stopRealign = () => {
      document.removeEventListener('load', onImageLoad, true);
      USER_EVENTS.forEach((type) => window.removeEventListener(type, onUserMove));
    };

    findAndScroll();
    // img の load イベントは親要素へ伝わらない（バブリングしない）ので、capture で受け取る
    document.addEventListener('load', onImageLoad, true);
    USER_EVENTS.forEach((type) => window.addEventListener(type, onUserMove, { passive: true }));
    // 文字（Web フォント）の読み込みで行の高さが変わったときも合わせ直す
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) realign(); });
    const timer = window.setTimeout(stopRealign, REALIGN_MS);

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      stopRealign();
    };
    // key: 同じ URL をもう一度押したときも動かす
  }, [pathname, hash, key]);

  return null;
}
