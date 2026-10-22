import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '../ui/LinkButton';
import { Logo } from '../ui/Logo';
import { CONTACT_PATH, READS, SECTIONS, type SectionId } from './nav';
import './SiteHeader.css';

/** 今いる章（トップページだけ）。画面の上から 40% の線にかかっている章 */
function currentSection(): SectionId | null {
  const y = window.innerHeight * 0.4;
  for (const s of SECTIONS) {
    const el = document.getElementById(s.id);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) return s.id;
  }
  return null;
}

/**
 * ヘッダー: ロゴ（/ へ）、白いガラスのナビ（今いる章が白く浮く）、紺の「お問い合わせ」。
 * スクロールすると灰白のすりガラスの帯が出る。899px 以下はメニューボタンで全画面のメニューを開閉する。
 */
export function SiteHeader() {
  const { pathname, key } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState<SectionId | null>(null);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // スクロールの位置: 帯を出すか、今いる章はどこか
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 8);
      setCurrent(isHome ? currentSection() : null);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [isHome]);

  // ページを移動したら閉じる
  useEffect(() => { setOpen(false); }, [key]);

  // メニューを開いている間: ページのスクロールを止め、最初のリンクへフォーカス。Esc で閉じる。PC の幅になったら閉じる。
  // メニューの裏（本文へスキップ・本文・フッター）は inert にする。Tab と読み上げが、ヘッダー（ロゴ・閉じるボタン）と
  // メニューの中だけを回り、全画面のメニューに隠れた本文へフォーカスが移らないように。ヘッダーは閉じるボタンがあるので inert にしない
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('menu-open', open);
    if (!open) return;
    const behind = [document.querySelector('.skip'), document.getElementById('main'), document.querySelector('.site-footer')].filter((el): el is Element => !!el);
    behind.forEach((el) => el.setAttribute('inert', ''));
    menuRef.current?.querySelector('a')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    const wide = window.matchMedia('(min-width: 900px)');
    const onWide = (e: MediaQueryListEvent) => { if (e.matches) setOpen(false); };
    addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      root.classList.remove('menu-open');
      behind.forEach((el) => el.removeAttribute('inert'));
      removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className={`hdr${scrolled ? ' is-scrolled' : ''}`}>
        <div className="wrap hdr__in">
          <Link className="brand" to="/" aria-label="株式会社オウバース トップページ">
            <Logo />
            <span className="brand__ja">株式会社オウバース</span>
          </Link>
          <nav className="gnav" aria-label="メインメニュー">
            <ul className="gnav__list glass">
              {SECTIONS.map((s) => (
                <li key={s.id}>
                  <Link to={`/#${s.id}`} className={current === s.id ? 'is-current' : undefined}>{s.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <Button to={CONTACT_PATH} size="sm" dot className="hdr__cta">お問い合わせ</Button>
          <button ref={btnRef} className="menu-btn glass" type="button" aria-expanded={open} aria-controls="mnav" onClick={() => setOpen((v) => !v)}>
            <i aria-hidden="true" /><i aria-hidden="true" />
            <span className="sr-only">{open ? 'メニューを閉じる' : 'メニューを開く'}</span>
          </button>
        </div>
      </header>

      {/* リンクを押したら閉じる */}
      <div ref={menuRef} className="mnav" id="mnav" hidden={!open} onClick={(e) => { if ((e.target as Element).closest('a')) close(); }}>
        <nav aria-label="スマートフォン用メニュー">
          <ol>
            {SECTIONS.map((s) => (
              <li key={s.id}><Link to={`/#${s.id}`}><span className="mono">{s.no}</span>{s.label}</Link></li>
            ))}
          </ol>
        </nav>
        <div className="mnav__sub">
          {READS.map((r) => <Link key={r.to} to={r.to}>{r.label}</Link>)}
        </div>
        <Button to={CONTACT_PATH}>お問い合わせ</Button>
      </div>
    </>
  );
}
