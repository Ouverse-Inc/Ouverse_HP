import { useState, type CSSProperties } from 'react';
import type { Job } from '../content';
import { flow } from '../result/text';

/** 名前を替える時。at: 替えると決めた時刻 / delay: それから光が着くまでの ms */
export interface Change { at: number; delay: number }

/** 業務の名前。替わるときは、光が着いてから、古い名前が上へ抜け、新しい名前が下から入る */
function Word({ base, name, at, delay }: { /** 業種での名前。最初はこれを出しておく */ base: string; name: string } & Change) {
  const [shown, setShown] = useState({ text: base, old: '', from: 0, turn: 0 });
  if (shown.text !== name) {
    // 前の名前へ替わる前に、また替わった。見えているのは、その前の名前のまま
    const old = at < shown.from ? shown.old : shown.text;
    setShown({ text: name, old: old === name ? '' : old, from: at + delay, turn: shown.turn + 1 });
  }
  return (
    <span className="dxm-word" data-mine={name !== base || undefined} style={{ '--d': `${Math.round(delay)}ms` } as CSSProperties}>
      {shown.old && <span key={`${shown.turn}-`} data-gone="" aria-hidden="true">{shown.old}</span>}
      <span key={shown.turn} data-come={shown.old ? '' : undefined}>{shown.text}</span>
    </span>
  );
}

/** 業務の名前と、その下の困りごと。触れると、その業務の範囲と、押すと起きることの札が出る */
export function JobLabel({ job, name, step, ...change }: { job: Job; /** 選んだ業態での呼び方 */ name: string; /** 流れの何番目か。流れでなければ 0 */ step: number } & Change) {
  const titles = job.screens.map((s) => s.title);
  return (
    <>
      {step > 0 && <i>{step}</i>}
      <Word base={job.name} name={name} {...change} />
      {job.pain && !!titles.length && (job.kind === 'step' || job.kind === 'cost') && <small className="dxm-pain">{flow(job.pain)}</small>}
      <span className="dxm-tip">{(job.sub || job.pain) && <small>{job.sub || job.pain}</small>}<b>{!titles.length ? 'この業務を相談する' : titles.length > 2 ? `${titles[0]}など${titles.length}つの画面を見る` : `${titles.join('と')}を見る`}</b></span>
    </>
  );
}
