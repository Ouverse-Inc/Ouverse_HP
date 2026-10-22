import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { Contact } from '../components/sections/Contact';
import { StageProvider } from '../components/stage/StageProvider';
import { StageView } from '../components/stage/StageView';
import { Icon } from '../components/ui/Icon';
import { Button } from '../components/ui/LinkButton';
import { MotionControl } from '../components/ui/MotionToggle';
import { PageHeader } from '../components/ui/PageHeader';
import { DotTitle } from '../components/ui/SectionLabel';
import '../components/ui/FigureFrame.css';
import './AIFuturePage.css';

/* 読みもの「地域産業の未来とAIという選択肢」
   - 頭: ラベル、h1、既存の副題。右に小さな 3D（ヒーローの縮小版。積み上がった部品に金の球が乗る）。その下に章の目次
   - 本文: 3 章。1 段組み（最大 40em、17px、行間 1.95）。章の番号は PC では左の段に大きく置き、章の間は sticky
   - 図: 写真（外部の画像）をやめ、CSS の図にした。FIG. 01 は本文の「営業担当が事務作業に追われ…」をそのまま図にしたもの。
         FIG. 02 は前からあるチャット画面の見本（画面なので「画面はイメージです」と注記する）
   - 最後: サービスへのボタン（前からあるもの）、関連するページ（企業理念・ビジョン、トップページ）、お問い合わせの面
   原稿は前のページの文をそのまま使う。文の間に残っていた半角の空白（改行の名残）だけ外した */

const d = (s: string) => ({ '--d': s }) as CSSProperties;
const i = (n: number) => ({ '--i': n }) as CSSProperties;

/** 章の見出し。頭の下の目次と、各章の h2 で同じものを使う（目次はトップのヒーローにあるサービスの目次と同じ形） */
const CHAPTERS = [
  { id: 'af-ch1', no: '01', title: <><span className="wb">仕事があるが、</span><span className="wb">人がいない</span></> },
  { id: 'af-ch2', no: '02', title: <><span className="wb">「辞めない・眠らない・</span><span className="wb">ミスのない」人材を</span></> },
  { id: 'af-ch3', no: '03', title: <><span className="wb">人を減らすのではなく、</span><span className="wb">一人ひとりの</span><span className="wb">「価値」を最大化する</span></> },
];

/** FIG. 01 の行: 本文に出てくる役割と、その人が追われている作業 */
const ROLES = [
  { role: '営業担当', task: '事務作業' },
  { role: '経営者', task: '電話番' },
  { role: '現場の社員', task: '雑務' },
] as const;

export default function AIFuturePage() {
  return (
    <StageProvider>
      <SEO path="/ai-future" />
      <div className="af">
        <article className="af-article">
          <PageHeader
            ja="読みもの"
            title={<><span className="wb">地域産業の未来と</span><br className="pc" /><span className="wb">AIという選択肢</span></>}
            lead={<><span className="wb q">「座して待つか、武器を取るか」</span><br /><span className="wb">岐路に立つ</span><span className="wb">地方企業の皆様へ</span></>}
            aside={
              <>
                <StageView
                  scene="future"
                  primary
                  className="page-head__stage af-head__stage"
                  still="/stills/future.webp"
                  label="磁器の台座の上に、紺の板、ガラスの立方体と青い円柱、すりガラスの板が積み上がり、いちばん上に金色の球が乗った3Dの立体"
                />
                {/* 「視差効果を減らす」の端末では止めて出す。ここから、その人だけ動きを再生できる */}
                <MotionControl />
              </>
            }
          />

          <nav className="af-toc" aria-label="この読みものの章">
            <div className="wrap">
              <ol className="af-toc__list rv">
                {CHAPTERS.map((c) => (
                  <li key={c.id}><Link to={`#${c.id}`}><span className="mono">{c.no}</span><span className="af-toc__t">{c.title}</span></Link></li>
                ))}
              </ol>
            </div>
          </nav>

          {/* 01 現状 */}
          <section className="af-ch" aria-labelledby="af-ch1">
            <div className="wrap af-ch__in">
              <div className="af-ch__rail" aria-hidden="true"><p className="af-ch__no mono">01</p></div>
              <div className="af-ch__body">
                <h2 className="af-ch__title" id="af-ch1"><span className="af-ch__title-in rv"><span className="af-ch__no-sp mono" aria-hidden="true">01</span>{CHAPTERS[0].title}</span></h2>

                <div className="af-quote glass rv">
                  <p className="af-quote__q"><span className="wb">「求人を出しても、</span><span className="wb">電話すら鳴らない」</span></p>
                  <p className="af-quote__a"><span className="wb">それが、地方ビジネスの</span><span className="wb">偽らざる現実です。</span></p>
                </div>

                <div className="af-text">
                  <p className="long-text rv">以前なら当たり前に採用できた<span className="q">「普通の人材」</span>が、今は全く確保できない。その結果、営業担当が事務作業に追われ、経営者が電話番をし、現場の社員は雑務で疲弊していく。特別なスキルが必要な仕事の話ではありません。<span className="q">「誰でもできる仕事」</span>をやる人が、物理的に足りて<span className="nw">いないのです。</span></p>
                </div>

                <figure className="af-fig rv" aria-labelledby="af-fig1-cap">
                  <div className="af-fig__frame crop">
                    <ul className="af-roles">
                      {ROLES.map((r, n) => (
                        <li className="af-roles__row" key={r.role} style={i(n)}>
                          <span className="af-roles__who glass"><span className="af-roles__glyph" aria-hidden="true" />{r.role}</span>
                          <span className="af-roles__wire" aria-hidden="true" />
                          <span className="af-roles__stack">
                            <i aria-hidden="true" /><i aria-hidden="true" />
                            <span className="af-roles__task">{r.task}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <figcaption className="af-fig__cap" id="af-fig1-cap">
                    <span className="mono">FIG. 01</span>
                    <span><span className="wb">営業担当・経営者・現場の社員と、</span><span className="wb">追われている作業</span></span>
                  </figcaption>
                </figure>

                <div className="af-text">
                  <p className="long-text rv">都市部との情報格差も深刻です。向こうがAIで<span className="q">「雑務の無人化」</span>を進める一方で、地方は貴重な社員の時間を<span className="q">「作業」</span>に浪費し続けている。この構造を変えない限り、会社の成長は止まった<span className="nw">ままです。</span></p>
                </div>
              </div>
            </div>
          </section>

          {/* 02 AI の説明 */}
          <section className="af-ch" aria-labelledby="af-ch2">
            <div className="wrap af-ch__in">
              <div className="af-ch__rail" aria-hidden="true"><p className="af-ch__no mono">02</p></div>
              <div className="af-ch__body">
                <h2 className="af-ch__title" id="af-ch2"><span className="af-ch__title-in rv"><span className="af-ch__no-sp mono" aria-hidden="true">02</span>{CHAPTERS[1].title}</span></h2>

                <div className="af-text">
                  <p className="long-text rv">AIに専門知識は不要です。必要なのは、経営者の<span className="q">「指示（オーダー）」</span>だけ。メールの代筆、議事録の要約、市場調査、翻訳。これまで社員が残業してこなしていた膨大な事務作業を、AIは一瞬で完了<span className="nw">させます。</span></p>
                </div>

                <figure className="af-fig rv" aria-labelledby="af-fig2-cap">
                  <div className="af-fig__frame crop">
                    <div className="af-chat">
                      <div className="af-chat__bar" aria-hidden="true"><i /><i /><i /></div>
                      <div className="af-chat__log">
                        <div className="af-msg af-msg--you">
                          <span className="af-msg__who">あなた</span>
                          <p className="af-msg__bubble">この書類を要約して</p>
                        </div>
                        <div className="af-msg af-msg--ai">
                          <span className="af-msg__who"><span className="af-msg__dot" aria-hidden="true" />AI</span>
                          <div className="af-msg__body">
                            <span className="af-typing" aria-hidden="true"><i /><i /><i /></span>
                            <div className="af-msg__bubble">
                              <p>承知しました。3つのポイントにまとめます...</p>
                              <ol className="af-msg__pts" aria-hidden="true">
                                {[0, 1, 2].map((n) => <li key={n} style={i(n)}><span className="mono">{n + 1}</span><i /></li>)}
                              </ol>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="af-chat__input" aria-hidden="true"><i /><span className="af-chat__send"><Icon name="arrow" /></span></div>
                    </div>
                  </div>
                  <figcaption className="af-fig__cap" id="af-fig2-cap">
                    <span className="mono">FIG. 02</span>
                    <span>AIへの指示と返事</span>
                    <span className="af-fig__note">画面はイメージです</span>
                  </figcaption>
                </figure>

                <div className="af-text">
                  <p className="long-text rv">これは、魔法ではありません。月額数千円〜数万円で雇える、極めて優秀な実務アシスタントです。教育コストもかからず、退職リスクもない。人間が本来やるべき<span className="q">「売上を作る仕事」</span>に集中するために、この<span className="q">「デジタル労働力」</span>を使わない手は<span className="nw">ありません。</span></p>
                </div>
              </div>
            </div>
          </section>

          {/* 03 提案 */}
          <section className="af-ch" aria-labelledby="af-ch3">
            <div className="wrap af-ch__in">
              <div className="af-ch__rail" aria-hidden="true"><p className="af-ch__no mono">03</p></div>
              <div className="af-ch__body">
                <h2 className="af-ch__title" id="af-ch3"><span className="af-ch__title-in rv"><span className="af-ch__no-sp mono" aria-hidden="true">03</span>{CHAPTERS[2].title}</span></h2>

                <div className="af-point glass rv">
                  <p className="af-point__a"><span className="wb">私たちは、AIを</span><span className="wb q">「人の代替品」</span><span className="wb">とは考えていません。</span></p>
                  <p className="af-point__q"><span className="wb">社員の皆様が</span><span className="wb">本来持っている</span><span className="wb">ポテンシャルを</span><span className="wb">引き出すための</span><span className="wb"><em>「支援ツール」</em>です。</span></p>
                </div>

                <div className="af-text">
                  <p className="long-text rv">定型業務をシステムに任せることで、お客様への提案や、サービスの品質向上など、人間にしか生み出せない価値に時間を投資していただけます。限られた人数で、最大限のパフォーマンスを発揮する。それが、これからの地方企業が目指すべき、持続可能な<span className="nw">経営のカタチです。</span></p>
                </div>

                <p className="af-cta rv" style={d('.05s')}><Button to="/#service">オウバースの提供サービスを見る</Button></p>
              </div>
            </div>
          </section>
        </article>

        {/* 関連するページ: 企業理念・ビジョン、トップページ */}
        <nav className="af-next" aria-labelledby="af-next-title">
          <div className="wrap af-next__in rv">
            <DotTitle as="h2" id="af-next-title" className="af-next__title">関連するページ</DotTitle>
            <ul className="af-next__list">
              <li>
                <Link to="/identity">
                  <span className="af-next__t">企業理念・ビジョン</span>
                  <span className="af-next__d"><span className="wb">私たちの使命・</span><span className="wb">目指す姿・</span><span className="wb">提供する価値</span></span>
                  <span className="af-next__ic" aria-hidden="true"><Icon name="arrow" /></span>
                </Link>
              </li>
              <li>
                <Link to="/">
                  <span className="af-next__t">トップページ</span>
                  <span className="af-next__d"><span className="wb">地域ビジネスの課題を</span><span className="wb">ITの力で解決し、</span><span className="wb">持続可能な成長を</span><span className="wb">実現する。</span></span>
                  <span className="af-next__ic" aria-hidden="true"><Icon name="arrow" /></span>
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        <Contact no="04" />
      </div>
    </StageProvider>
  );
}
