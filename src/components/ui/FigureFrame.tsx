import { StageView, type StageViewProps } from '../stage/StageView';
import './FigureFrame.css';

interface FigureFrameProps extends Omit<StageViewProps, 'children'> {
  /** 図の番号（"01" など）。キャプションに「FIG. 01」と出す */
  no: string;
  /** 図そのものの説明（「棒グラフと予測の線」など） */
  caption: string;
}

/** 図版の枠: 四隅のトンボ、枠の中だけの淡い光と点の地、下に「FIG. 01」と図の説明。中身は 3D */
export function FigureFrame({ no, caption, className, ...stage }: FigureFrameProps) {
  return (
    <StageView {...stage} className={`fig crop${className ? ` ${className}` : ''}`}>
      <p className="fig__cap" aria-hidden="true"><span className="mono">FIG. {no}</span>{caption}</p>
    </StageView>
  );
}
