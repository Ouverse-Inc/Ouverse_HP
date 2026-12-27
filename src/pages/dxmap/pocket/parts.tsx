import type { CSSProperties, HTMLAttributes } from 'react';
import { INDUSTRIES } from '../data';
import { Mark } from '../Mark';
import { industryCell, jobCell } from './art';

const PATHS = {
  back: 'M11 4L6 9l5 5', next: 'M7 4l5 5-5 5', list: 'M3 4.5h12M3 9h12M3 13.5h12', find: 'M8 13.2A5.2 5.2 0 1 0 8 2.8a5.2 5.2 0 0 0 0 10.4zM11.8 11.8l3.6 3.6',
  flag: 'M4.5 15.5V2.8M4.5 3.4h9L10.9 6.6l2.6 3.2h-9', shut: 'M4 4l10 10M14 4L4 14', down: 'M9 3v12M4.5 10.5L9 15l4.5-4.5', up: 'M9 15V3M4.5 7.5L9 3l4.5 4.5', out: 'M7 4h7v7M13.7 4.3L4.5 13.5',
};
export const Icon = ({ is, className = 'pk-ico' }: { is: keyof typeof PATHS; className?: string }) => <svg className={className} viewBox="0 0 18 18" aria-hidden="true"><path d={PATHS[is]} /></svg>;

type BallProps = HTMLAttributes<HTMLElement> & ({ industry: number } | { kind: string });
/** 小さな球。業種か、業務の模型 */
export function Ball(props: BallProps) {
  const job = 'kind' in props;
  return <i className="pk-ball" data-job={job || undefined} style={(job ? jobCell(props.kind) : industryCell(props.industry)) as CSSProperties} aria-hidden="true">{!job && INDUSTRIES[props.industry].dev && <Mark />}</i>;
}
/** 中黒の後だけで折り返す名前（業種名） */
export const Name = ({ children }: { children: string }) => <>{children.split(/(?<=・)/).map((s, i) => <span key={i}>{i > 0 && <wbr />}{s}</span>)}</>;
