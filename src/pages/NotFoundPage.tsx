import type { CSSProperties } from 'react';
import { Helmet } from 'react-helmet-async';
import { CONTACT_PATH } from '../components/layout/nav';
import { Phrases } from '../components/legal/JpText';
import { Button } from '../components/ui/LinkButton';
import missingPiece from '../components/legal/not-found.webp';
import '../components/legal/NotFound.css';

// 存在しないパス用のページ（App.tsx の path="*"）。
// Netlify は _redirects の最後の行で、存在しないパスに index.html を HTTP 404 で返す（中身はこのページ）。
// 念のため noindex も付ける（検索結果に載らないように）。
// 図: トップのヒーローの立体から、最後に乗る金の球だけを外した静止画（試作の exportStill で書き出した。3D は動かさない）。
// 球があった場所に点線の輪を重ねる。動きのある端末では輪が一度だけ回って現れる。

/** 静止画の大きさ（px）と、外した金の球の中心・半径（同じ座標）。点線の輪の位置に使う */
const FIG = { w: 1120, h: 1172, cx: 408, cy: 300, r: 104 };

export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>ページが見つかりません | 株式会社オウバース</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="nf" aria-labelledby="nf-title">
        <div className="wrap nf__in">
          <div className="nf__fig rv">
            <img
              src={missingPiece}
              width={FIG.w}
              height={FIG.h}
              alt="積み上がった部品の立体。最後に乗るはずの金色の球だけが無い"
            />
            <svg className="nf__gap" viewBox={`0 0 ${FIG.w} ${FIG.h}`} aria-hidden="true" focusable="false">
              <circle className="nf__ring" cx={FIG.cx} cy={FIG.cy} r={FIG.r} style={{ transformOrigin: `${FIG.cx}px ${FIG.cy}px` } as CSSProperties} />
            </svg>
          </div>
          <p className="nf__code mono rv" style={{ '--d': '.05s' } as CSSProperties}>404 NOT FOUND</p>
          <h1 className="nf__title rv" id="nf-title" style={{ '--d': '.1s' } as CSSProperties}>
            <Phrases parts={['ページが', '見つかりません']} />
          </h1>
          <p className="nf__text rv" style={{ '--d': '.15s' } as CSSProperties}>
            <Phrases parts={['お探しのページは、', '移動または削除された', '可能性があります。']} />
          </p>
          <div className="nf__actions rv" style={{ '--d': '.2s' } as CSSProperties}>
            <Button to="/">トップページに戻る</Button>
            <Button to={CONTACT_PATH} variant="glass">お問い合わせ</Button>
          </div>
        </div>
      </section>
    </>
  );
}
