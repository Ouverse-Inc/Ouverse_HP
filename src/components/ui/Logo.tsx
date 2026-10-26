import './Logo.css';

/** ロゴ。白い透過ロゴを mask にして、文字色（currentColor）で塗る。ヘッダーは紺、フッターは白 */
export function Logo({ label, className }: { label?: string; className?: string }) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return <span className={`logo${className ? ` ${className}` : ''}`} {...a11y} />;
}
