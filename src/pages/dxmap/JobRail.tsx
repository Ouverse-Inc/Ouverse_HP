import { useEffect, useRef, type CSSProperties } from 'react';
import type { Job } from './content';
import './job-rail.css';

interface Props {
  jobs: readonly Job[];
  /** いま開いている業務 */
  current: number;
  /** 画面の無い業務でも呼ぶ（相談の案内は親が出す） */
  onPick(index: number): void;
  /** 業務の図に戻る */
  onMap(): void;
}

/* 1440×810 での位置（px）。行は、惑星の球の輪郭に沿う弧の上に等間隔に置く。
   11 行のとき一番下が 690 になり、1280×720 でも行の間隔が 44px を切らない */
const TOP = 134, STEP = 55.6, ARC = { x: 80, y: 372, rx: 174, ry: 392 };
const rowY = (row: number) => TOP + STEP * row, arcX = (y: number) => ARC.x + ARC.rx * Math.sqrt(1 - ((y - ARC.y) / ARC.ry) ** 2);
/** 流れ・芯・会計のほかに、1 行ずつ出す業種共通の業務 */
const SHOWN = ['請求・入金', '支払'];

/** 左の業務の並び。選んだ業務から真鍮の棒が伸び、留め具が盤の縁をつかむ。残りの共通業務は最後の 1 行にまとめる */
export function JobRail({ jobs, current, onPick, onMap }: Props) {
  const rows = jobs.map((job, index) => ({ ...job, index })).filter((j) => j.kind !== 'common' || SHOWN.includes(j.name) || j.index === current);
  const end = rowY(rows.length), hidden = jobs.length - rows.length;
  const arc = Array.from({ length: Math.ceil((end + 28 - TOP) / 4) + 1 }, (_, i) => Math.min(TOP - 14 + i * 4, end + 14)).map((y, i) => `${i ? 'L' : 'M'}${arcX(y).toFixed(1)} ${y.toFixed(1)}`).join('');
  const ticks = Array.from({ length: rows.length * 5 + 3 }, (_, i) => i - 1).filter((k) => k % 5).map((k) => { const y = TOP + (STEP / 5) * k, x = arcX(y); return `M${(x - 6).toFixed(1)} ${y.toFixed(1)}h4.5`; }).join('');
  const at = (row: number) => ({ '--x': arcX(rowY(row)).toFixed(1), '--y': (rowY(row) - 405).toFixed(1) }) as CSSProperties;
  const on = rows.findIndex((r) => r.index === current);
  /* 上の 1 行（幅 1200px 未満）に入りきらないときは、いまの業務が真ん中に来るまで横へ送る */
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = list.current, li = ul?.children[on] as HTMLElement | undefined;
    if (ul && li) ul.scrollLeft = li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2;
  }, [on]);
  return (
    <nav className="dxm-jobs" aria-label="業務の一覧">
      <svg className="dxm-jobs__arc" viewBox="0 0 432 810" aria-hidden="true"><path d={arc} /><path d={ticks} /></svg>
      <ul ref={list}>
        {rows.map((r, row) => (
          <li key={r.index} style={at(row)}>
            <button type="button" data-lit={r.screens.length ? '' : undefined} aria-current={r.index === current || undefined} onClick={() => onPick(r.index)}><span>{r.name}</span></button>
            {r.index === current && <i className="dxm-jobs__rod" />}
          </li>
        ))}
        {hidden > 0 && <li style={at(rows.length)}><button type="button" title="業務の図に戻る" onClick={onMap}><span>ほか{hidden}業務</span></button></li>}
      </ul>
      {on >= 0 && <Clamp style={at(on)} />}
    </nav>
  );
}

/** 盤の左の縁をつかむ真鍮の留め具。業務を替えると、縁に沿って滑る */
const Clamp = ({ style }: { style: CSSProperties }) => (
  <svg className="dxm-jobs__clamp" style={style} viewBox="0 0 44 56" aria-hidden="true">
    <defs>
      <linearGradient id="dxm-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9b4" /><stop offset=".22" stopColor="#eeb347" /><stop offset=".6" stopColor="#b47a1c" /><stop offset="1" stopColor="#7c500e" /></linearGradient>
      <linearGradient id="dxm-brass-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d39a34" /><stop offset="1" stopColor="#5d3c0a" /></linearGradient>
      <radialGradient id="dxm-brass-screw" cx=".35" cy=".3" r=".9"><stop offset="0" stopColor="#fff2cc" /><stop offset=".5" stopColor="#d79b2f" /><stop offset="1" stopColor="#6d450b" /></radialGradient>
    </defs>
    <rect x="4" y="12" width="12" height="32" rx="2" fill="url(#dxm-brass-side)" />
    <path d="M11 9h27a3 3 0 0 1 3 3v32a3 3 0 0 1-3 3H11z" fill="rgba(1,6,16,.5)" transform="translate(2.5 3)" />
    <path d="M11 9h26a3 3 0 0 1 3 3v32a3 3 0 0 1-3 3H11z" fill="url(#dxm-brass)" />
    <path d="M11 9.7h26a2.4 2.4 0 0 1 2.4 2.4" fill="none" stroke="#fff6dc" opacity=".9" /><path d="M11 9v38" stroke="#fff0c6" strokeWidth=".9" opacity=".7" />
    <circle cx="26" cy="28" r="7.4" fill="#5d3c0a" opacity=".55" /><circle cx="25.6" cy="27.4" r="6.6" fill="url(#dxm-brass-screw)" /><path d="M21.6 30.2l8-5.6" stroke="#4d3108" strokeWidth="1.7" />
  </svg>
);
