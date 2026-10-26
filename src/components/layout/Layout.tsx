import { useRef, type MouseEvent } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useReveal } from '../../motion/useReveal';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import './Layout.css';

/** 本文へスキップ: 本文の先頭へフォーカスを移す（URL は変えない） */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const main = document.getElementById('main');
  main?.focus();
}

/**
 * 全ページ共通の枠: 本文へスキップ、ヘッダー、main、フッター、ページ全体の 6 段の縦線。
 * App.tsx でルートの親（<Route element={<Layout />}>）にする。中身は <Outlet />。
 * 新しいデザインの組版（base.css の :where(.site)）は、この中だけに効く。
 */
export function Layout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  // スクロールで文章を表示する（.rv）。ページが変わったら見直す
  useReveal(mainRef, pathname);
  return (
    <div className="site">
      <a className="skip" href="#main" onClick={skipToMain}>本文へスキップ</a>
      <SiteHeader />
      <main id="main" className="site-main" ref={mainRef} tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
