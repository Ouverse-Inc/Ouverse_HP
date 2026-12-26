/* 相談のページ（/contact）に足す 1 区画。DX マップの画面の例（?go=…）を見て来たときだけ、遅れて読む。
   見ていた画面を並べ、メールの下書きにする。送るのは本人のメールソフトで、このページは何も送らず、何も預からない */
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CONTACT_EMAIL } from '../../../components/layout/nav';
import { Phrases } from '../../../components/legal/JpText';
import { INDUSTRIES } from '../data';
import { finder } from '../find/ready';
import { linkOf, listInUrl } from './trip';
import './consult.css';

const SUBJECT = 'DXマップの画面の例を見て';
const HEAD = '中小企業DXマップの画面の例を見て、相談します。';
const ASK = ['うちの場合（書ける所だけで大丈夫です）', '・今のやり方: ', '・困っている人: ', '・いつまでに: '];
const nameOf = (industry: number) => INDUSTRIES[industry]?.name ?? 'どの業種でも';
/** 下書きのうち、見ていた画面の部分 */
const seen = (list: readonly string[]) => (list.length ? ['見ていた画面', ...list.map((id, i) => { const s = finder.screen(id)!; return `${i + 1}. ${s.pain}（${s.title}・${nameOf(s.industry)}）`; }), '', `この並びをひらく: ${linkOf(list)}`, '', ''].join('\n') : '');

export default function Consult() {
  const { search } = useLocation(), [list, setList] = useState(() => listInUrl(search).filter((id) => finder.screen(id)));
  const [text, setText] = useState(() => `${HEAD}\n\n${seen(list)}${ASK.join('\n')}`), [said, setSaid] = useState<{ text: string; was?: readonly string[] } | null>(null), area = useRef<HTMLTextAreaElement>(null);
  /** 並びを替える。下書きは、見ていた画面の部分だけを入れ替え、書き足した文は残す */
  const change = (next: readonly string[]) => {
    const old = seen(list);
    setText(old && text.includes(old) ? text.replace(old, () => seen(next)) : list.length ? text : text.replace(`${HEAD}\n\n`, (head) => head + seen(next)));
    setList([...next]);
  };
  const drop = (id: string) => { setSaid({ text: `「${finder.screen(id)!.title}」を外しました`, was: list }); change(list.filter((x) => x !== id)); };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setSaid({ text: '文を写しました。メールやチャットに貼れます' }); } catch { area.current!.select(); setSaid({ text: '文を選びました。写して使ってください' }); }
  };
  if (!list.length && !said) return null;
  return (
    <section className="consult info__sheet" aria-labelledby="consult-title">
      <h2 id="consult-title">見ていた画面<small>架空のデータによる画面の例</small></h2>
      <p><Phrases parts={['この中身を、', 'メールの下書きに', '入れてあります。', '要らないものは', '外せます。']} /></p>
      <ol>
        {list.map((id, i) => { const s = finder.screen(id)!; return (
          <li key={id}>
            <i>{i + 1}</i><b>{s.pain}</b><span>{s.title}・{nameOf(s.industry)}</span>
            <button type="button" aria-label={`${s.title}を外す`} onClick={() => drop(id)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg></button>
          </li>
        ); })}
      </ol>
      <p className="consult__said" role="status">{said && <>{said.text}{said.was && <button type="button" onClick={() => { change(said.was!); setSaid(null); }}>元に戻す</button>}</>}</p>
      <label htmlFor="consult-text"><Phrases parts={['下書きの中身。', 'ここで直せます']} /></label>
      <textarea id="consult-text" ref={area} rows={Math.max(10, text.split('\n').length + 1)} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="consult__go">
        <a className="btn btn--ink" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(SUBJECT)}&body=${encodeURIComponent(text.replace(/\n/g, '\r\n'))}`}>メールで送る</a>
        <button type="button" className="btn btn--glass glass" onClick={() => void copy()}>文を写す</button>
        <Link to={`/dx-map${list.length ? `?go=${list.join(',')}` : ''}`}>並びに戻る</Link>
      </div>
      <p className="consult__note"><Phrases parts={['このページは、', '何も送らず、', '何も預かりません。', '送るのは、', 'お使いのメールです。']} /></p>
    </section>
  );
}
