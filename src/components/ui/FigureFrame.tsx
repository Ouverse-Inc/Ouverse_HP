import { StageView, type StageViewProps } from '../stage/StageView';
import './FigureFrame.css';

type FigureFrameProps = Omit<StageViewProps, 'children'>;

/** 図版の枠: 四隅のトンボ、枠の中だけの淡い光と点の地。中身は 3D（図の説明の文字は出さない。2026-10-27 依頼主の指示） */
export function FigureFrame({ className, ...stage }: FigureFrameProps) {
  return <StageView {...stage} className={`fig crop${className ? ` ${className}` : ''}`} />;
}
