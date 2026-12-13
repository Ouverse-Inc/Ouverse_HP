import { Fragment } from 'react';
import { SNS_LEGAL, SNS_LEGAL_VALUES } from '../../legal/sns-values.js';
import { Mail } from './LegalParts';

// /terms と /sns-privacy の末尾（問い合わせ先と制定日）。2 ページで同じ値を出す。

/** 問い合わせ先。privacy を付けると、個人情報の責任者を足す（/sns-privacy） */
export function SnsContact({ privacy }: { privacy?: boolean }) {
  return (
    <div className="legal-art__p">
      <p>株式会社オウバース</p>
      <p>住所: 〒648-0073 和歌山県橋本市<span className="nw">市脇1丁目3-18</span></p>
      <p>窓口: <Mail /></p>
      {privacy && <p>個人情報の取り扱いの責任者: <span className="nw">{SNS_LEGAL.privacyOfficer}</span></p>}
    </div>
  );
}

/** 改定の 1 件。note は文節ごとに分けた改定の内容（つなげると 1 文）。英字の前後の空白は、文節の末尾に付ける */
export type SnsRevision = { date: string; note: readonly string[] };

/** '2026-12-11' を <time>2026年12月11日</time> にする */
function JpDate({ date }: { date: string }) {
  const [y, m, d] = date.split('-').map(Number);
  return <time dateTime={date}>{`${y}年${m}月${d}日`}</time>;
}

/** 制定日。公開する日が決まっていなければ印を出す。revisions を渡すと、改定日と改定の内容を続けて出す（/sns-privacy の 9 節） */
export function SnsEnacted({ revisions }: { revisions?: readonly SnsRevision[] }) {
  const date = SNS_LEGAL_VALUES.effectiveDate;
  const enacted = <>制定日: {date ? <JpDate date={date} /> : SNS_LEGAL.effectiveDate}</>;
  if (!revisions?.length) return <p className="legal__enacted">{enacted}</p>;
  return (
    <div className="legal__enacted">
      <p>{enacted}</p>
      {revisions.map((r) => (
        <div key={r.date} className="legal__revision">
          <p>改定日: <JpDate date={r.date} /></p>
          <p className="legal__revision-note">
            {/* 文節は折り返しの単位（.wb）。inline-block の中の末尾の空白は消えるので、外に出す */}
            {r.note.map((p, i) => (
              <Fragment key={i}><span className="wb">{p.trimEnd()}</span>{p.endsWith(' ') && ' '}</Fragment>
            ))}
          </p>
        </div>
      ))}
    </div>
  );
}
