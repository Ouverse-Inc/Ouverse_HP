/* 選んだ画面をまとめた A4 の 1 枚（/dx-map?sheet&go=…）。1 つ = 大きい図 / 2〜3 = 表と図の帯 / 4〜8 = 表の行。
   その下に、業種ごとの「打合せで聞くこと」と「効果の測り方」。いつも 1 枚に収め、余った高さは打合せの書き込みに回す。QR は同じ並びの画面を開く */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Helmet } from 'react-helmet-async';
import { Link, useLocation } from 'react-router-dom';
import { CONTACT_PAGE_PATH } from '../../../components/layout/nav';
import { SITE } from '../../../seo/pages.js';
import { loadScreen, type IndustryContent, type Job, type ScreenInfo } from '../content';
import { INDUSTRIES } from '../data';
import { finder } from '../find/ready';
import { em, flow } from '../result/text';
import { Figure, type Drawn } from './Figure';
import { qrMatrix } from './qr';
import { linkOf, listInUrl } from './trip';
import './sheet.css';

const TITLE = 'うちの困りごとと、画面の例';
interface Item { n: number; index: number; overview: IndustryContent['overview']; pain: string; where: string; job: Job; info: ScreenInfo; figure: Drawn }

async function read(list: readonly string[]): Promise<Item[]> {
  const found = (await Promise.all(list.map(loadScreen))).flatMap((at) => at ?? []);
  const crafted = found.some((s) => 'built' in s.info.body) ? (await import('./crafted')).CRAFTED : null;
  return found.map(({ index, job, info, overview }, i) => ({
    n: i + 1, index, job, info, overview, where: INDUSTRIES[index]?.name ?? 'どの業種でも',
    pain: finder.screen(info.address)?.pain ?? info.title,
    figure: 'built' in info.body ? crafted![info.body.built] : info.body.mock,
  }));
}

/** 折り返してよい所で分けた文。長い一続きは、さらに文節で分ける */
const say = (parts: readonly string[]) => parts.map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{em(p) > 11 ? flow(p) : p}</Fragment>);
const users = (text: string) => say(text.split(/(?<=・)/));
/** 費用の目安。専用に作った画面だけが持つ */
function Price({ info: { offer } }: { info: ScreenInfo }) {
  if (!offer) return null;
  const all = [`初期 ${offer.price}`, ...(offer.monthly ? [`月額 ${offer.monthly}`] : []), ...(offer.period ? [`期間 ${offer.period}`] : [])];
  return <>{all.map((t, i) => <Fragment key={t}><span>{t}{i < all.length - 1 && '、'}</span><wbr /></Fragment>)}（税別。<wbr />範囲によって<wbr />変わります）</>;
}

type Row = [name: ReactNode, text: ReactNode];
const Facts = ({ rows }: { rows: Row[] }) => <table className="a4__facts"><tbody>{rows.map(([name, text], i) => <tr key={i}><th scope="row">{name}</th><td>{text}</td></tr>)}</tbody></table>;
const factsOf = ({ info }: Item): Row[] => [['今の困りごと', say(info.trouble)], ['こう変わる', say(info.change)], ['使う人', users(info.users)], ...(info.offer ? [['費用の目安', <Price key="p" info={info} />] as Row] : [])];
const Head = ({ of: { n, pain, where, job, info } }: { of: Item }) => <header><i>{n}</i><h3>{flow(pain)}</h3><p>{where}　{job.name}　<span>画面「{info.title}」</span></p></header>;

function One({ of }: { of: Item }) {
  const { act, body } = of.info, rule = 'mock' in body ? body.mock.rule : undefined;
  return (
    <article data-one="">
      <Head of={of} />
      <div className="a4__big"><Figure of={of.figure} /></div>
      <div className="a4__two">
        <Facts rows={factsOf(of)} />
        <Facts rows={[[<><span>「{act.touch}」</span><wbr />を押すと</>, flow(act.after.say)], [<>次の業務へ<wbr />渡るもの</>, <>{act.next.job}へ、<wbr />{flow(act.next.what)}</>], ...(rule ? [['知っておく決まり', <>{flow(rule.text)}<small>{rule.source}</small></>] as Row] : [])]} />
      </div>
    </article>
  );
}
const Few = ({ items, rows, calm }: { items: Item[]; rows?: number; calm: boolean }) => items.map((it) => (
  <article key={it.info.address} data-few="" data-calm={calm || undefined}><Head of={it} /><div className="a4__two"><Facts rows={factsOf(it)} /><div><Figure of={it.figure} w={320} rows={rows} /></div></div></article>
));
const Many = ({ items }: { items: Item[] }) => (
  <>
    <table className="a4__many">
      <thead><tr><th aria-label="番号" /><th>画面の例</th><th>今の困りごと</th><th>こう変わる</th><th>使う人</th></tr></thead>
      <tbody>{items.map(({ n, pain, where, info }) => <tr key={n}><td><i>{n}</i></td><td><b>{flow(pain)}</b><small>{info.title}<br />{where}</small></td><td>{say(info.trouble)}</td><td>{say(info.change)}</td><td>{users(info.users)}</td></tr>)}</tbody>
    </table>
    {items.map((it) => it.info.offer && <p key={it.n} className="a4__cost">{it.n} の費用の目安　<Price info={it.info} /></p>)}
  </>
);

/** どの業種でも同じ画面か。業種の中から選んでも、番地に業種の名前が付くだけで中身は同じ（建設の作り込んだ画面は別） */
const shared = ({ job, info }: Item) => (job.kind === 'core' || job.kind === 'common') && 'mock' in info.body;
/** 選んだ画面の業種ごとの話。どの業種でも同じ画面には、業種の問いを出さず、測り方もその業務の物だけにする */
function talkOf(items: readonly Item[]) {
  const n = items.length, of = (list: readonly Item[]) => [...new Map(list.flatMap((i) => (i.overview ? [[i.index, i.overview] as const] : [])))], all = of(items), own = of(items.filter((i) => !shared(i))), picked = new Set(items.map((i) => `${i.index}/${i.job.name}`));
  return {
    /** 問いがどの業種の物かを添えるか */
    named: own.length > 1 || items.some((i) => i.index !== own[0]?.[0] || shared(i)),
    asks: own.slice(0, n > 5 ? 2 : 3).map(([index, { ask }]) => ({ name: INDUSTRIES[index].name, text: ask.text })),
    /** 測り方がどの業種の物かを添えるか */
    mixed: all.length > 1,
    // 業種の中では、選んだ業務のものを先に。業種が混ざるときは、問いと同じ順に 1 行ずつ出す（問いを出した業種の測り方が、必ず先に来る）
    measure: [...own, ...all.filter(([i]) => !own.some(([o]) => o === i))].flatMap(([index, { measure }], order) => measure.map((m) => ({ ...m, owner: INDUSTRIES[index].name, key: `${index}/${m.name}`, hit: picked.has(`${index}/${m.job}`) })).filter((m) => m.hit || order < own.length).sort((a, b) => Number(b.hit) - Number(a.hit)).map((m, turn) => ({ ...m, turn })))
      .sort((a, b) => a.turn - b.turn).slice(0, n > 6 ? 2 : n > 2 ? 3 : 4),
  };
}
const Lines = ({ n }: { n: number }) => <div className="a4__lines">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>;

/** 1 枚に収めるまで、上から順に試す。z: 字の倍率 / tight: 行の間 / calm: 見守りの図の折れ線を外す / most: 測り方の行 / rows: 図の表の行（越えた分は「ほか n 行」と書く） */
const FITS: { z: number; tight: 0 | 1 | 2; calm: boolean; most?: number; rows?: number }[] = [
  ...[1.14, 1.1, 1.06, 1.03, 1].map((z) => ({ z, tight: 0 as const, calm: false })),
  { z: 1, tight: 1, calm: false }, { z: 1, tight: 1, calm: true },
  { z: 1, tight: 1, calm: true, most: 2 }, { z: 1, tight: 2, calm: true, most: 2 }, { z: 1, tight: 2, calm: true, most: 2, rows: 4 }, { z: 1, tight: 2, calm: true, most: 2, rows: 3 },
];
const MM = 96 / 25.4;
/** 書き込む線の間（mm）と、引く本数の下限と上限 */
const LINE = { gap: 7, least: 2, most: 14 };
/** 表が枠より広い図は、欄の間 → 字の順に詰める */
function narrow(paper: HTMLElement) {
  for (const f of paper.querySelectorAll<HTMLElement>('.dxfig')) {
    f.removeAttribute('data-lean'); f.removeAttribute('data-pan'); f.style.fontSize = '';
    if (f.scrollWidth > f.clientWidth + 1) f.setAttribute('data-lean', '');
    for (const k of [0.97, 0.94, 0.92]) { if (f.scrollWidth <= f.clientWidth + 1) break; f.style.fontSize = `${7.8 * k}pt`; }
  }
}
/** 1 列に流す幅（sheet.css と同じ） */
const SMALL = 'screen and (max-width: 859px)';
/** 狭い画面: 枠より広い図は、欄の間を詰める。それでも広ければ横に動かせる形にして、案内を付ける */
function pan(paper: HTMLElement) {
  for (const f of paper.querySelectorAll<HTMLElement>('.dxfig')) {
    const over = () => f.scrollWidth > f.clientWidth + 1;
    f.removeAttribute('data-lean'); f.style.fontSize = '';
    f.toggleAttribute('data-lean', over());
    f.toggleAttribute('data-pan', over());
  }
}
/** 開いた後に窓の幅が替わっても、図の見せ方を合わせる */
function watch(paper: HTMLElement) {
  const seen = new ResizeObserver(() => { if (matchMedia(SMALL).matches) pan(paper); else narrow(paper); });
  seen.observe(paper);
  return () => seen.disconnect();
}
function Paper({ items }: { items: Item[] }) {
  const box = useRef<HTMLElement>(null), [step, setStep] = useState(0), [lines, setLines] = useState(0), [ready, setReady] = useState(false), [small, setSmall] = useState(() => matchMedia(SMALL).matches), n = items.length, fit = FITS[step], link = linkOf(items.map((i) => i.info.address)), { asks, named, mixed, measure } = talkOf(items);
  // 字の幅で組み方が決まるので、書体を読み終えてから組む
  useEffect(() => { let left = false; void box.current!.offsetHeight; void document.fonts.ready.then(() => { if (!left) setReady(true); }); return () => { left = true; }; }, []);
  // 狭い画面から印刷するときは、紙の組み方に替わった所で、1 枚に収まるように組み直す。印刷の絵が作られる前に描き終える。終われば 1 列に戻る
  useEffect(() => {
    const m = matchMedia(SMALL), turn = () => flushSync(() => { setSmall(m.matches); setStep(0); setLines(0); });
    m.addEventListener('change', turn);
    return () => m.removeEventListener('change', turn);
  }, []);
  useLayoutEffect(() => {
    if (!ready) return;
    const paper = box.current!, own = paper.querySelector<HTMLElement>('.a4__own')!, room = paper.querySelector<HTMLElement>('.a4__lines')!.getBoundingClientRect().height / MM;
    // 狭い画面で見るときは、1 列に流すので詰めない
    if (small) {
      setLines(LINE.least);
      return watch(paper);
    }
    narrow(paper);
    const fits = own.scrollHeight <= own.clientHeight + 1 && room >= LINE.gap * LINE.least && paper.scrollHeight <= paper.clientHeight + 1;
    if (!fits && step < FITS.length - 1) setStep(step + 1); else setLines(Math.max(LINE.least, Math.min(LINE.most, Math.floor(room / LINE.gap))));
    return watch(paper);
  }, [ready, step, small]);
  return (
    <section className="a4" ref={box} data-n={n} data-tight={fit.tight || undefined} data-done={lines ? '' : undefined} style={{ ['--z' as string]: fit.z }}>
      <header className="a4__top">
        <div><h1>うちの困りごとと、<wbr />画面の例</h1><p>中小企業DXマップで<wbr />選んだ{n > 1 && `、${n}つの`}画面</p></div>
        <figure><Qr text={link} /><figcaption>スマホで<br />動く画面を<br />見られます</figcaption></figure>
      </header>
      <h2>選んだ画面<span>架空のデータによる画面の例</span></h2>
      {n === 1 ? <One of={items[0]} /> : n < 4 ? <Few items={items} rows={fit.rows} calm={fit.calm} /> : <Many items={items} />}
      {asks.length ? (
        <section className="a4__own" data-asks={asks.length}>
          <h2>打合せで聞くこと</h2>
          <div>{asks.map((a) => <div key={a.name}><p>{a.text.map((t, i) => <Fragment key={i}>{t}<wbr /></Fragment>)}</p>{named && <small>{a.name}</small>}<Lines n={lines} /></div>)}</div>
        </section>
      ) : (
        <section className="a4__own">
          <h2>うちの場合</h2>
          <div>{['今のやり方', '困っている人', 'いつまでに'].map((t) => <div key={t}><p>{t}</p><Lines n={lines} /></div>)}</div>
        </section>
      )}
      {!!measure.length && (
        <section className="a4__measure">
          <h2>効果の測り方</h2>
          <table>
            <thead><tr><th>見る数</th><th>計算のしかた</th><th>今の数</th><th>目標</th></tr></thead>
            <tbody>{measure.slice(0, fit.most).map((m) => <tr key={m.key}><td>{flow(m.name.replace(/〈.*?〉/, ''))}{mixed && <small>{m.owner}</small>}</td><td>{flow(m.how.replace(/ ([÷−＋×]) /g, ' $1\u00a0'))}</td><td /><td /></tr>)}</tbody>
          </table>
        </section>
      )}
      <footer><h2>相談の先</h2><p><b>{SITE.name}</b><span>{SITE.url.replace('https://', '') + CONTACT_PAGE_PATH}</span></p><p>ひとつの業務から<wbr />相談できます。<wbr />この紙を<wbr />そのまま<wbr />お持ちください。</p></footer>
    </section>
  );
}
function Qr({ text }: { text: string }) {
  const m = qrMatrix(text), size = m.length;
  return <svg className="a4__qr" viewBox={`-4 -4 ${size + 8} ${size + 8}`} role="img" aria-label="この画面をひらく QR コード"><path d={m.map((r, y) => r.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : '')).join('')).join('')} /></svg>;
}

export default function Sheet() {
  const { search } = useLocation(), go = listInUrl(search).join();
  const [got, setGot] = useState<{ go: string; items: Item[] | null } | null>(null), items = got?.go === go ? got.items : undefined;
  useEffect(() => {
    let left = false;
    read(go ? go.split(',') : []).then((items) => { if (!left) setGot({ go, items }); }, () => { if (!left) setGot({ go, items: null }); });
    return () => { left = true; };
  }, [go]);
  return (
    <div className="dxm-sheet">
      <Helmet><title>{TITLE}</title></Helmet>
      <nav className="dxm-sheet__bar">
        <Link to={`/dx-map${go && `?go=${go}`}`}>並びに戻る</Link>
        {!!items?.length && <><p>{flow('印刷の画面で、送信先を「PDFに保存」にすると、ファイルになります')}</p><button type="button" onClick={() => print()}>印刷する・PDFにする</button></>}
      </nav>
      {items === null && <section className="dxm-sheet__none"><h1>画面の例を<wbr />読めませんでした</h1><p>{flow('通信の状態を確かめて、もう一度ひらいてください。')}</p><button type="button" onClick={() => location.reload()}>もう一度読む</button></section>}
      {items?.length === 0 && <section className="dxm-sheet__none"><h1>選んだ画面が<wbr />ありません</h1><p>{flow('画面の例の「うちもこれ」を押すと、ここに1枚でまとまります。')}</p><Link to="/dx-map">画面の例を見に行く</Link></section>}
      {!!items?.length && <Paper key={go} items={items} />}
    </div>
  );
}
