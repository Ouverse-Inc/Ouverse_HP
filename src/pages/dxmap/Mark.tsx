/* オウバースの開発案件がある業種（data.ts の dev）に付ける印と、その言葉。見た目は base.css の .dxm-mark と .dxm-tag */
import { INDUSTRIES } from './data';

/** 読み上げる名前に足す言葉 */
export const DEV = '開発案件あり';
/** 一覧のボタンの、読み上げる名前。印の無い業種は、見えている字のまま（undefined） */
export const spoken = (number: string, i: number) => (INDUSTRIES[i].dev ? `${number} ${INDUSTRIES[i].name} ${DEV}` : undefined);

export const Mark = () => <span className="dxm-mark" aria-hidden="true" />;
const Note = () => <span className="dxm-tag__note">（試作・開発中を含む）</span>;
/** いま見ている業種に付ける札。short: かっこの中を省く / when: 惑星儀の版で、出す場面（sky-map.css の data-in） */
export const Tag = ({ short, when, off }: { short?: boolean; when?: string; off?: boolean }) => <span className={`dxm-tag${when ? ' dxm-io' : ''}`} data-in={when} data-off={off || undefined}><Mark /><span>{DEV}</span>{!short && <Note />}</span>;
/** 印の意味 */
export const Legend = () => <p className="dxm-tag dxm-legend"><Mark /><span><span>オウバースの開発案件がある業種</span><wbr /><Note /></span></p>;
