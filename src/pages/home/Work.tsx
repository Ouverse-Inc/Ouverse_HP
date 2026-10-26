import type { CSSProperties, ReactNode } from 'react';
import { Button } from '../../components/ui/LinkButton';
import './Work.css';

/** 画面のスクリーンショット 1 枚（PC は 1440×900、スマホは 420×909 の webp） */
export interface Shot {
  src: string;
  width: number;
  height: number;
  alt: string;
}

/** スマホの画面。bar はステータスバーの帯の色（スクリーンショットの上端の色に合わせる） */
export interface PhoneShot extends Shot {
  bar?: string;
}

export interface WorkLink {
  href: string;
  label: string;
}

export interface WorkData {
  /** id の頭（見出しの id に使う） */
  id: string;
  /** 小さなタグ（サービスの種類・お店の業種） */
  kind: string;
  /** 見出し（h4） */
  title: string;
  /** キャッチコピー（無い実績もある） */
  catchCopy?: ReactNode;
  lead: ReactNode;
  /** 表の行（細い線で区切る） */
  facts: { k: string; v: ReactNode }[];
  links: WorkLink[];
  /** ブラウザの枠に入れる PC の画面と、URL の欄に出すドメイン */
  pc: Shot & { url: string };
  /** スマホの枠に入れる画面 */
  sp: PhoneShot;
  /** 図の下の説明（どの画面か） */
  caption: { url: string; text: string }[];
}

/** 取り組みのまとまりの見出し（自社プロダクト / 共創プロジェクト）。日本語 → 小さな英語 → 細い線 → 短い説明 */
export function GroupHead({ id, ja, en, note }: { id: string; ja: string; en: string; note: string }) {
  return (
    <div className="ap-group__head rv">
      <h3 className="ap-group__title" id={id}>{ja}</h3>
      <p className="ap-group__en" lang="en">{en}</p>
      <span className="ap-group__rule" aria-hidden="true" />
      <p className="ap-group__note">{note}</p>
    </div>
  );
}

/** ブラウザの枠（上の帯に 3 つの丸と URL の欄）とスマホの枠を重ねた図。画面はスクリーンショット */
function Devices({ pc, sp }: { pc: WorkData['pc']; sp: PhoneShot }) {
  return (
    <div className="devices">
      <div className="browser">
        <div className="browser__bar" aria-hidden="true">
          <span className="browser__dots"><i /><i /><i /></span>
          <span className="browser__url">{pc.url}</span>
        </div>
        <img className="browser__shot" src={pc.src} width={pc.width} height={pc.height} alt={pc.alt} loading="lazy" decoding="async" />
      </div>
      <div className="phone rv" style={{ '--d': '.18s' } as CSSProperties}>
        <div className="phone__screen" style={sp.bar ? ({ '--sb': sp.bar } as CSSProperties) : undefined}>
          <span className="phone__island" aria-hidden="true" />
          <img src={sp.src} width={sp.width} height={sp.height} alt={sp.alt} loading="lazy" decoding="async" />
        </div>
      </div>
    </div>
  );
}

/** 実績 1 件の面: 文（見出し・説明・表・リンク）と、PC とスマホの画面。flip で図を左に置く（PC） */
export function WorkPanel({ work, flip = false }: { work: WorkData; flip?: boolean }) {
  const titleId = `${work.id}-title`;
  return (
    <article className={`work glass rv${flip ? ' work--flip' : ''}`} aria-labelledby={titleId}>
      <div className="work__head">
        <p className="work__kind">{work.kind}</p>
        <h4 className="work__title" id={titleId}>{work.title}</h4>
        {work.catchCopy && <p className="work__catch">{work.catchCopy}</p>}
      </div>
      <figure className="work__vis">
        <Devices pc={work.pc} sp={work.sp} />
        <figcaption className="work__cap">
          {work.caption.map((c) => (
            <span className="work__cap-item" key={c.url}><span className="mono">{c.url}</span>{c.text}</span>
          ))}
        </figcaption>
      </figure>
      <div className="work__body">
        <p className="work__lead">{work.lead}</p>
        <dl className="work__facts">
          {work.facts.map((f) => (
            <div key={f.k}><dt>{f.k}</dt><dd className="long-text">{f.v}</dd></div>
          ))}
        </dl>
        <p className="work__links">
          {work.links.map((l, i) => (
            <Button key={l.href} href={l.href} size="md" variant={i ? 'glass' : 'ink'}>{l.label}</Button>
          ))}
        </p>
      </div>
    </article>
  );
}
