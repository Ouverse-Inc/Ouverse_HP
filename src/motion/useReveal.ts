import { useEffect, type RefObject } from 'react';

/* スクロールで文章を表示する（.rv の要素に .is-in を付ける）。
   隠すのは html.motion:not(.prefers-still) のときだけ（motion.css）。JS が動かない・動きを止めた端末では最初から全部見える。 */

const SELECTOR = '.rv:not(.is-in)';

/** 画面に見えている .rv をすぐに表示済みにする（「動きを再生」を押した瞬間に文章が消えないように） */
export function revealVisibleNow(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(SELECTOR).forEach((el) => {
    if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
  });
}

/** root の中の .rv を見張る。key が変わったら（ページが変わったら）見直す。
    あとから描かれた .rv（遅れて読み込むページ、条件で出す部品）も MutationObserver で拾う。拾わないと、動きのある端末では透明のまま残る */
export function useReveal(rootRef: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const show = (el: Element) => el.classList.add('is-in');
    if (!('IntersectionObserver' in window)) {
      root.querySelectorAll(SELECTOR).forEach(show);
      const mo = new MutationObserver(() => root.querySelectorAll(SELECTOR).forEach(show));
      mo.observe(root, { childList: true, subtree: true });
      return () => mo.disconnect();
    }
    const items = new Set<HTMLElement>();
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) { show(en.target); io.unobserve(en.target); items.delete(en.target as HTMLElement); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    const watch = (el: HTMLElement) => { if (!items.has(el)) { items.add(el); io.observe(el); } };
    root.querySelectorAll<HTMLElement>(SELECTOR).forEach(watch);
    const mo = new MutationObserver((records) => {
      for (const r of records) r.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement)) return;
        if (n.matches(SELECTOR)) watch(n);
        n.querySelectorAll<HTMLElement>(SELECTOR).forEach(watch);
      });
    });
    mo.observe(root, { childList: true, subtree: true });
    // 速いスクロールやページ内リンクで通り過ぎた要素も表示済みにする
    let maxY = window.scrollY, raf = 0;
    const sweep = () => {
      raf = 0;
      const lim = maxY + window.innerHeight * 0.92;
      for (const el of items) {
        if (!el.isConnected) { io.unobserve(el); items.delete(el); continue; }
        if (el.getBoundingClientRect().top + window.scrollY < lim) { show(el); io.unobserve(el); items.delete(el); }
      }
    };
    const onScroll = () => { maxY = Math.max(maxY, window.scrollY); if (!raf) raf = requestAnimationFrame(sweep); };
    addEventListener('scroll', onScroll, { passive: true });
    return () => { io.disconnect(); mo.disconnect(); removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [rootRef, key]);
}
