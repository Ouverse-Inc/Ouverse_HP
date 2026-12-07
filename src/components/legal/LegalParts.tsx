import type { ReactNode } from 'react';
import { CONTACT_EMAIL } from '../layout/nav';
import { JpText, Phrases } from './JpText';

// 節の中に小見出し・表・入れ子の列挙がある規約（/terms、/sns-privacy）の部品。
// LegalArticle の after に並べて使う。文字は原稿のまま（文字列は JpText で出し、組み直すのは改行の単位と飾りだけ）。

/** 文字列なら JpText（カギ括弧の詰めと、最後の 3 文字の折り返し止め）で出し、要素ならそのまま出す */
type Rich = string | ReactNode;
const rich = (v: Rich) => (typeof v === 'string' ? <JpText text={v} /> : v);

/** 段落 */
export function P({ children }: { children: Rich }) {
  return <p className="legal-art__p long-text">{rich(children)}</p>;
}

/** 小見出し（「2.1 利用者の情報」）とその中身 */
export function Sub({ title, children }: { title: readonly string[]; children: ReactNode }) {
  return (
    <div className="legal-sub">
      <h3 className="legal-sub__title"><Phrases parts={title} /></h3>
      {children}
    </div>
  );
}

/** 列挙。ordered は番号付き（条の項）、無ければ点の列挙 */
export function Items({ items, ordered }: { items: readonly Rich[]; ordered?: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag className={`legal-art__list${ordered ? '' : ' legal-art__list--bullet'}`}>
      {items.map((item, i) => <li key={i} className="long-text">{rich(item)}</li>)}
    </Tag>
  );
}

/** 表。1 列目は行の見出し。599px 以下は行ごとに縦に積み、各値の前に列の名前を出す */
export function Table({ head, rows }: { head: readonly string[]; rows: readonly (readonly Rich[])[] }) {
  return (
    <div className="legal-table">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, i) => (i === 0
                ? <th key={i} scope="row" data-label={head[i]}>{rich(cell)}</th>
                : <td key={i} data-label={head[i]} className="long-text">{rich(cell)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 権限の名前などの英字（等幅） */
export function Code({ children }: { children: string }) {
  return <code className="legal-code">{children}</code>;
}

/** 問い合わせの窓口のメールアドレス（/contact と同じ値） */
export function Mail() {
  return <a className="legal-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}
