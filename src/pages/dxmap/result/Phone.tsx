import { FICTION, Shut, Sign } from './parts';
import { flow } from './text';
import type { Notice } from './types';

/** 相手のスマホ。広い画面では白い面の右に並び、狭い画面では知らせだけが上から下りる（Shut は狭い画面だけに出る） */
export function Phone({ notice, answered, onAnswer, onHide }: { notice: Notice; answered: boolean; onAnswer(): void; onHide(): void }) {
  return (
    <div className="phone" role="group" aria-label={`${notice.to}のスマホに届いた知らせ`}>
      <p className="who"><b>{notice.to}</b><span>のスマホ</span></p>
      <div className="dev"><div className="view"><div className="msg">
        <p className="ti"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 14.5V9a6 6 0 0 1 12 0v5.5l1.2 1H2.8zM8.3 17.6h3.4" /></svg><span>お知らせ</span></p>
        <p className="t">{notice.text.split(/(?<=。)/).map((x) => <span key={x}>{flow(x)}</span>)}</p>
        <div className="an"><i className="halo" /><button type="button" className={answered ? 'yes' : 'go'} aria-disabled={answered || undefined} onClick={onAnswer}>{answered && <Sign is="ok" />}<span>{notice.button}</span></button></div>
        <p className="fic">{FICTION}</p>
      </div></div></div>
      <Shut label="知らせをしまう" onClick={onHide} />
    </div>
  );
}
