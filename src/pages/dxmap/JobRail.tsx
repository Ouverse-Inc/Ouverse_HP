import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type RefObject } from 'react';
import { RAIL_BALL, railJobs, railX, railY } from '../../three/dxmap/rail';
import { JOB_KINDS, type Job } from './content';
import './job-rail.css';

interface Props {
  /** 業種に入る前は無い */
  jobs?: readonly Job[];
  /** いま開いている業務。閉じた後も、名前が消えるまで最後の業務のまま */
  current: number;
  open: boolean;
  /** 触れている業務 */
  active: number;
  /** エンジンが、棒と留め具の位置をここへ書く */
  nav: RefObject<HTMLElement>;
  /** 画面の無い業務でも呼ぶ（相談の案内は親が出す） */
  onPick(index: number): void;
  /** 業務の図に戻る */
  onMap(): void;
  /** 触れた・離れた（-1）。キーボードで選んだときも同じ */
  onPoint(index: number): void;
  onPress(index: number, down: boolean): void;
}

/** 球の中心から名前まで。選んで大きくなった球の外側から数える */
const NAME = RAIL_BALL.r * RAIL_BALL.chosen + RAIL_BALL.gap, NAME_DARK = RAIL_BALL.dark + RAIL_BALL.gap;

/** 左の業務の並びの名前。球・弧・目盛りは 3D（engine.ts と arc.ts）が、同じ式（rail.ts）で置く。残りの共通業務は最後の 1 行にまとめる */
export function JobRail({ jobs, current, open, active, nav, onPick, onMap, onPoint, onPress }: Props) {
  const rows = useMemo(() => railJobs(JOB_KINDS, current), [current]);
  const hidden = JOB_KINDS.length - rows.length, all = rows.length + (hidden > 0 ? 1 : 0), on = rows.indexOf(current);
  const at = (row: number, lit: boolean) => { const y = railY(row, all); return { '--x': (railX(y) + (lit ? NAME : NAME_DARK)).toFixed(1), '--y': y.toFixed(1), '--d': Math.abs(row - on) } as CSSProperties; };
  useLayoutEffect(() => { nav.current!.inert = !open; }, [nav, open]);
  /* 上の 1 行（幅 1200px 未満）に入りきらないときは、いまの業務が真ん中に来るまで横へ送る */
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = list.current, li = ul?.children[on] as HTMLElement | undefined;
    if (ul && li && matchMedia('(max-width: 1199px)').matches) ul.scrollLeft = li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
  }, [on]);
  return (
    <nav className="dxm-jobs" aria-label="業務の一覧" ref={nav}>
      <ul ref={list}>
        {jobs && rows.map((i, row) => (
          <li key={i} style={at(row, jobs[i].screens.length > 0)}>
            <button type="button" data-lit={jobs[i].screens.length ? '' : undefined} data-hot={(open && active === i) || undefined} aria-current={i === current || undefined}
              onClick={() => onPick(i)} onPointerEnter={() => onPoint(i)} onPointerLeave={() => onPoint(-1)} onPointerDown={() => onPress(i, true)} onPointerUp={() => onPress(i, false)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) onPoint(i); }} onBlur={() => onPoint(-1)}><span>{jobs[i].name}</span></button>
          </li>
        ))}
        {jobs && hidden > 0 && <li style={at(rows.length, false)}><button type="button" title="業務の図に戻る" onClick={onMap}><span>ほか{hidden}業務</span></button></li>}
      </ul>
      <i className="dxm-jobs__rod" />
      {/* 盤の左の縁をつかむ真鍮の留め具。業務を替えると、縁に沿って滑る */}
      <svg className="dxm-jobs__clamp" viewBox="0 0 44 56" aria-hidden="true">
        <path d="M13 14h13v28H13a3 3 0 0 1-3-3V17a3 3 0 0 1 3-3z" fill="#a8741f" /><path d="M26 14h12a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H26z" fill="#dda53b" />
      </svg>
    </nav>
  );
}
