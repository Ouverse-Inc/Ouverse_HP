import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CONTACT_FORM_URL } from '../layout/nav';
import { Button } from '../ui/LinkButton';
import { PageHeader } from '../ui/PageHeader';
import { DotTitle } from '../ui/SectionLabel';
import { JpText, Phrases } from './JpText';
import './Legal.css';

/** 条文 1 つ。文字は元の原稿のまま（組み直すのは改行の単位と飾りだけ） */
export interface LegalArticle {
  /** ページ内リンクの行き先（"art-1" など） */
  id: string;
  /** 見出し「第1条（個人情報）」を文節に分けたもの。つなげると元の見出しと一字も違わない */
  title: readonly string[];
  /** 本文の段落 */
  body?: readonly string[];
  /** 番号付きの列挙 */
  list?: readonly string[];
  /** 列挙の各項目を最初の「：」までで分け、前を太字にする（文字は変えない） */
  listTerms?: boolean;
  /** 本文のあとに置く要素（お問い合わせフォームのボタンなど） */
  after?: ReactNode;
}

interface LegalDocumentProps {
  /** 見出しの上の小さなラベル（コバルトの点＋日本語） */
  kicker: string;
  /** h1 の文節 */
  title: readonly string[];
  /** 前文（そのまま。ページの頭のリード文に置く） */
  preamble: string;
  articles: readonly LegalArticle[];
  /** 文書の末尾（制定日など） */
  closing?: ReactNode;
  /** 印刷したときに頭に出す URL */
  url: string;
}

/** お問い合わせフォームのボタン（プライバシーポリシー第6条）。印刷したときは URL を書き出す */
export function LegalFormLink({ children }: { children: ReactNode }) {
  return (
    <div className="legal-art__cta">
      <Button href={CONTACT_FORM_URL} size="md">{children}</Button>
      <span className="legal-art__note">Googleフォームが開きます</span>
      <span className="legal__print-url">{CONTACT_FORM_URL}</span>
    </div>
  );
}

/** 読んでいる位置: 今の条（-1 は第1条より前）と、文書の最後まで来たか */
interface Progress { cur: number; done: boolean }

/** 列挙の項目: 最初の「：」までを太字にする */
function ListItem({ text, terms }: { text: string; terms?: boolean }) {
  const k = terms ? text.indexOf('：') : -1;
  if (k < 0) return <li className="long-text"><JpText text={text} /></li>;
  return (
    <li className="long-text">
      <strong className="legal-art__term">{text.slice(0, k + 1)}</strong>
      <JpText text={text.slice(k + 1)} />
    </li>
  );
}

/**
 * 規約のページ（/privacy、/security、/terms、/sns-privacy）の本文。
 * - 頭: PageHeader（コバルトの点＋ラベル、h1、前文）。3D は置かない。
 * - PC（960px 以上）: 左の 1〜2 段に条の目次を固定し、3〜6 段に白い面の本文を置く。
 *   目次の印は台座の目盛りと同じ考え方で、読み進めた条まで青く点き、最後まで読むと最後の 1 つが金になる。
 * - 文字の出現の動きは付けない（Legal.css で PageHeader の .rv を止める）。印刷にも対応する。
 */
export function LegalDocument({ kicker, title, preamble, articles, closing, url }: LegalDocumentProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<Progress>({ cur: -1, done: false });

  // 読んでいる条を調べる（スクロール・リサイズのあと 1 フレームに 1 回）
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * 0.36;
      let cur = -1;
      articles.forEach((a, i) => {
        const el = document.getElementById(a.id);
        if (el && el.getBoundingClientRect().top <= line) cur = i;
      });
      const sheet = sheetRef.current;
      const scrolledToEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const done = !!sheet && (sheet.getBoundingClientRect().bottom <= window.innerHeight * 0.92 || scrolledToEnd);
      if (done) cur = articles.length - 1;
      setProgress((p) => (p.cur === cur && p.done === done ? p : { cur, done }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf); };
  }, [articles]);

  const last = articles.length - 1;

  return (
    <div className="legal">
      {/* 印刷したときだけ出す: 会社名とこのページの URL */}
      <p className="legal__print">株式会社オウバース　{url}</p>

      <PageHeader
        ja={kicker}
        title={<Phrases parts={title} />}
        // 3 行以上になる前文は文節で折らずに組む（.long-text）。短い前文は文節で折る（2 行までの文の組み方）
        lead={<span className={`legal__preamble${preamble.length > 60 ? ' long-text' : ''}`}><JpText text={preamble} /></span>}
      />

      <div className="wrap legal__grid">
        <nav className="legal__toc" aria-labelledby="toc-title">
          <div className="legal__toc-in">
            <DotTitle as="h2" id="toc-title">目次</DotTitle>
            <ol className="legal-toc">
              {articles.map((a, i) => {
                const lit = i <= progress.cur;
                const cls = [lit && 'is-lit', i === progress.cur && 'is-current', progress.done && i === last && 'is-gold'].filter(Boolean).join(' ');
                return (
                  <li key={a.id} className={cls || undefined}>
                    <Link to={`#${a.id}`} aria-current={i === progress.cur ? 'true' : undefined}>
                      <span className="legal-toc__tick" aria-hidden="true" />
                      <span className="legal-toc__label"><Phrases parts={a.title} /></span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        </nav>

        <div className="legal__sheet" ref={sheetRef}>
          {articles.map((a, i) => (
            // 名前を付けない section にする（条ごとに「領域」のランドマークが 6 つ並ばないように。見出しで構造は伝わる）
            <section key={a.id} id={a.id} className="legal-art">
              <span className="legal-art__no mono" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div className="legal-art__main">
                <h2 className="legal-art__title" id={`${a.id}-title`}><Phrases parts={a.title} /></h2>
                {a.body?.map((p) => <p key={p} className="legal-art__p long-text"><JpText text={p} /></p>)}
                {a.list && (
                  <ol className="legal-art__list">
                    {a.list.map((item) => <ListItem key={item} text={item} terms={a.listTerms} />)}
                  </ol>
                )}
                {a.after}
              </div>
            </section>
          ))}
          {closing}
        </div>
      </div>
    </div>
  );
}
