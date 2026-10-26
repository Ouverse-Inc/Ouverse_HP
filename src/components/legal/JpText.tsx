import type { ReactNode } from 'react';

/** カギ括弧（「」）だけを半角の幅に詰める（base.css の .q）。文字は変えない */
function trimBrackets(s: string): ReactNode[] {
  return s
    .split(/([「」])/)
    .filter(Boolean)
    .map((part, i) => (part === '「' || part === '」' ? <span key={i} className="q">{part}</span> : part));
}

/**
 * 本文の文字列をそのまま出す（条文の文字は一字も変えない）。
 * - カギ括弧を半角の幅に詰める（.q）。
 * - 最後の 3 文字を折り返さない（.nw）。最後の行が 1〜2 文字になるときだけ効き、ほかの幅では行の切れ目を変えない。
 *   4〜5 文字にすると、両端そろえの段落で前の行の字間が大きく開く幅が増えるので 3 文字にした。
 *   短い文（tail の 3 倍以下）には付けない。
 */
export function JpText({ text, tail = 3 }: { text: string; tail?: number }) {
  const n = text.length > tail * 3 ? tail : 0;
  if (!n) return <>{trimBrackets(text)}</>;
  return (
    <>
      {trimBrackets(text.slice(0, -n))}
      <span className="nw">{trimBrackets(text.slice(-n))}</span>
    </>
  );
}

/** 見出しの文節（つなげると元の見出しと同じ文字列）を、折り返しの単位（.wb）にして出す */
export function Phrases({ parts }: { parts: readonly string[] }) {
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} className="wb">{p}</span>
      ))}
    </>
  );
}
