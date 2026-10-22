import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import './LinkButton.css';

interface ButtonProps {
  /** サイト内の行き先（例 "/#contact"、"/ai-future"） */
  to?: string;
  /** サイトの外の行き先（新しいタブで開き、「新しいタブで開きます」を読み上げる） */
  href?: string;
  /** ink: 紺の主ボタン / glass: 白いガラスの副ボタン */
  variant?: 'ink' | 'glass';
  size?: 'md' | 'lg' | 'sm';
  /** 右端の丸いアイコン。sm は付けない */
  icon?: boolean;
  /** 左の金の点（ヘッダーのお問い合わせ） */
  dot?: boolean;
  className?: string;
  children: ReactNode;
}

/** 丸い端のボタン。右端に丸いアイコン。主ボタンはホバーで光の帯が横切り、アイコンが金になる */
export function Button({ to, href, variant = 'ink', size = 'lg', icon = size !== 'sm', dot = false, className, children }: ButtonProps) {
  const cls = ['btn', `btn--${variant}`, size !== 'md' && `btn--${size}`, variant === 'glass' && 'glass', className].filter(Boolean).join(' ');
  const external = !!href;
  const inner = (
    <>
      {dot && <span className="btn__dot" aria-hidden="true" />}
      {children}
      {icon && <span className="btn__ic"><Icon name={external ? 'external' : 'arrow'} /></span>}
      {external && <span className="sr-only">（新しいタブで開きます）</span>}
    </>
  );
  if (external) return <a className={cls} href={href} target="_blank" rel="noopener">{inner}</a>;
  return <Link className={cls} to={to ?? '/'}>{inner}</Link>;
}

/** 文字と丸い矢印のリンク（「企業理念・ビジョンを見る」など） */
export function ArrowLink({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link className={`arrow-link${className ? ` ${className}` : ''}`} to={to}>
      {children}
      <span className="arrow-link__ic"><Icon name="arrow" /></span>
    </Link>
  );
}
