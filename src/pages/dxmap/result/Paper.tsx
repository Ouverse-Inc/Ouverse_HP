import { Fragment, type ReactNode } from 'react';
import { FICTION, Shut, Sign, cls } from './parts';
import { em, flow } from './text';
import type { Doc, DocForm, DocRole } from './types';

type Lines = Doc['lines'];
const TITLE = 'dxm-paper-title', H = ({ children }: { children: ReactNode }) => <h3 id={TITLE}>{children}</h3>, Note = () => <span className="fic">{FICTION}</span>, Top = () => <div className="tp"><Note /></div>;
/** 数字だけを大きくする */
const big = (value: string, unit: RegExp) => value.split(unit).map((t, i) => (i % 2 ? <big key={i}>{t}</big> : t));
/** 「214-1（2枚のうち1枚）」を、主と添えに分ける */
const split = (value: string) => value.match(/^(.+?)(（.+）)$/)?.slice(1) ?? [value, ''];
/** 役のある行と、残りの行 */
function sort(lines: Lines, ...roles: DocRole[]) {
  const found = roles.map((r) => lines.find((l) => l.as === r));
  return { found, rest: lines.filter((l) => !found.includes(l)) };
}
const Table = ({ lines }: { lines: Lines }) => <div className="tbl">{lines.map((l) => <Fragment key={l.label}><span className="lb">{l.label}</span><span className="cv">{flow(l.value)}</span></Fragment>)}</div>;

/** 見積書・注文書・お願いの文: 中央の題、宛先に下線、金額の行、罫線の表 */
function Letter({ title, lines }: Doc) {
  const { found: [to, sum], rest } = sort(lines, 'to', 'sum');
  return (
    <><Top /><div className="bd">
      <H>{title}</H>
      {to && <p className="to"><span className="lb">{to.label}</span>{to.value}</p>}
      {sum && <p className="sum"><span className="lb">{sum.label}</span><b>{big(sum.value, /([\d,]+)(?=\s?万?円)/)}</b></p>}
      <Table lines={rest} />
    </div></>
  );
}
/** 報告書・記録: 太い線の下に左寄せの題、項目の表 */
const Report = ({ title, lines }: Doc) => <><Top /><div className="bd"><H>{title}</H><Table lines={lines} /></div></>;
/** 送り状・伝票: 青い刷りの枠。長い項目は 1 行を通す */
function Slip({ title, lines }: Doc) {
  const { found: [main], rest } = sort(lines, 'main'), list = main ? [main, ...rest] : rest, long = (l: Lines[number]) => l === main || em(l.value) > 14;
  let col = 0;
  const cells = list.map((l, i) => {
    const wide = long(l) || (col === 0 && (i === list.length - 1 || long(list[i + 1]))), right = !wide && col === 1;
    col = wide ? 0 : 1 - col;
    return { l, wide, right };
  });
  const last = cells[cells.length - 1].wide ? 1 : 2;
  return (
    <><Top /><div className="bd">
      <H>{title}</H>
      {cells.map(({ l, wide, right }, i) => <div key={l.label} className={cls('ce', wide && 'w', l === main && 'to', right && 'r', i >= cells.length - last && 'e')}><span className="lb">{l.label}</span><span className="cv">{l.value}</span></div>)}
    </div></>
  );
}
/** 預かりの札: 穴の開いた札に、番号を大きく */
function Tag({ title, lines }: Doc) {
  const { found: [no], rest } = sort(lines, 'no'), [value, sub] = split(no!.value);
  return <><div className="tp" /><div className="bd"><H>{title}</H><p className="no"><big>{value}</big><small>{no!.label}{sub}</small></p><Table lines={rest} /><Note /></div></>;
}
/** 値引きの札: 引いた率と、前の値段・後の値段 */
function Seal({ title, lines }: Doc) {
  const { found: [off, was, now], rest } = sort(lines, 'off', 'was', 'now'), [rate, sub] = split(off?.value ?? '');
  return (
    <><div className="tp"><H>{title}</H><Note /></div><div className="bd">
      <div className="of">{off && <><small>{off.label}</small><big>{rate}</big><small>{sub.replace(/[（）]/g, '')}</small></>}</div>
      <div className="pr">{was && <span><span className="lb">{was.label}</span> <s>{was.value}</s></span>}{now && <><b>{big(now.value, /([\d,]+)/)}</b><span className="lb">{now.label}</span></>}</div>
      <div className="ft">{rest.map((l) => <span key={l.label}><span>{l.label}</span>{l.value}</span>)}</div>
    </div></>
  );
}
/** 原稿: 見出しと段落。確かめる所だけ赤 */
function Draft({ title, lines }: Doc) {
  const { found: [head, check], rest } = sort(lines, 'head', 'check');
  return (
    <><Top /><div className="bd">
      <p className="kd">{title}</p>
      <H>{flow(head!.value)}</H>
      {rest.map((l) => <p key={l.label} className="pa"><span className="lb">{l.label}</span>{flow(l.value)}</p>)}
      {check && <p className="ck"><Sign is="ng" /><span>{check.label}　{check.value}</span></p>}
    </div></>
  );
}
const FORMS: Record<DocForm, (doc: Doc) => ReactNode> = { letter: Letter, report: Report, slip: Slip, tag: Tag, seal: Seal, draft: Draft };

/** できた書類。項目を、その書類らしい並びで組む。日付や会社名がデータに無ければ、書かない */
export function Paper({ doc, open, onShut }: { doc: Doc; open: boolean; onShut(): void }) {
  const Form = FORMS[doc.form];
  return (
    <div className="pslot" data-shut={!open || undefined}>
      <section className="paper" data-form={doc.form} role="dialog" aria-labelledby={TITLE}><Form {...doc} /><Shut label="書類をしまう" onClick={onShut} /></section>
    </div>
  );
}
