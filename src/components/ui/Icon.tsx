/* 線のアイコン（矢印・外部リンク）。色は文字色（currentColor） */

const PATHS = {
  /** 右向きの矢印（ページ内・サイト内の移動） */
  arrow: 'M5 12h14M13 6l6 6-6 6',
  /** 斜めの矢印（新しいタブで開く外部のページ） */
  external: 'M8 16 16 8M9 8h7v7',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={`icon${className ? ` ${className}` : ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
