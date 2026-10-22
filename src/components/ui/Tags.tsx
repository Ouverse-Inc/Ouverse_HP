import './Tags.css';

/** 小さなタグの列（サービスの主な内容） */
export function Tags({ items, label = '主な内容' }: { items: string[]; label?: string }) {
  return (
    <ul className="tags" aria-label={label}>
      {items.map((t) => <li key={t}>{t}</li>)}
    </ul>
  );
}

/** 紺のチップ（取り組みの分類など） */
export function Chip({ children }: { children: string }) {
  return <span className="chip">{children}</span>;
}
