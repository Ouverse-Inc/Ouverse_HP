import type { CSSProperties, ReactNode } from 'react';
import { cls } from '../parts';
import { Cap, day as dayOf, weekday, type BuiltProps } from './shared';

/** 日は 0 始まり（0 = 3 月 1 日） */
export const DAYS = 31;
const TODAY = 10, RAIN = 11, HOLIDAY = 21;
const day = (d: number) => dayOf(3, d + 1), week = (d: number) => weekday(3, d + 1), isOff = (d: number) => d === HOLIDAY || '土日'.includes(week(d));
const WORK_DAYS = Array.from({ length: DAYS }, (_, d) => d).filter((d) => !isOff(d));
const SKIES: Record<string, { is: string; shape: ReactNode }> = {
  s: { is: 'sun', shape: <><circle cx="8" cy="8" r="3.1" /><path d="M8 1.6v1.7M8 12.7v1.7M1.6 8h1.7M12.7 8h1.7M3.5 3.5l1.2 1.2M11.3 11.3l1.2 1.2M12.5 3.5l-1.2 1.2M4.7 11.3l-1.2 1.2" /></> },
  c: { is: 'cloud', shape: <path d="M4.6 12.2a2.7 2.7 0 0 1-.2-5.4 3.9 3.9 0 0 1 7.4-.3 2.9 2.9 0 0 1 .1 5.7z" /> },
  r: { is: 'rain', shape: <path d="M2 8.4a6 6 0 0 1 12 0zM8 8.4v4a1.5 1.5 0 0 1-3 0M8 1.4v1" /> },
};
/** 7 日先までの天気 */
const WEATHER = [...'sscssscsscsrccssss'].map((c) => SKIES[c]);
const Sky = ({ d }: { d: number }) => WEATHER[d] ? <svg className="gantt__sky" data-is={WEATHER[d].is} viewBox="0 0 16 16" aria-hidden="true">{WEATHER[d].shape}</svg> : null;

interface Task {
  name: string; crew: string;
  /** かかる営業日と、進み（%） */
  days: number; done: number;
  /** 始まり。at: 何営業日目か / after: 前の工程が全部終わった翌営業日 / during: [工程, その何日目] から重ねて始める */
  at?: number; after?: number[]; during?: [number, number];
  /** 外の作業は、雨の日の分だけ 1 日のびる */
  outdoor?: boolean;
}
export const TASKS: Task[] = [
  { name: '足場の組立', crew: '足場班', days: 3, done: 100, at: 0, outdoor: true },
  { name: '高圧洗浄', crew: '洗浄班', days: 2, done: 100, after: [0], outdoor: true },
  { name: '下地の補修', crew: '左官班', days: 5, done: 70, after: [1], outdoor: true },
  { name: 'シーリング', crew: '防水班', days: 4, done: 40, during: [2, 2], outdoor: true },
  { name: '手すりの交換', crew: '金物班', days: 3, done: 100, at: 5, outdoor: true },
  { name: '外壁の下塗り', crew: '塗装班', days: 2, done: 0, after: [2, 3], outdoor: true },
  { name: '外壁の上塗り', crew: '塗装班', days: 3, done: 0, after: [5], outdoor: true },
  { name: '雨どいの復旧', crew: '設備班', days: 1, done: 0, after: [6], outdoor: true },
  { name: '検査と手直し', crew: '現場監督', days: 1, done: 0, after: [7] },
  { name: '足場の解体', crew: '足場班', days: 2, done: 0, after: [8], outdoor: true },
  { name: '清掃と引渡し', crew: '現場監督', days: 1, done: 0, after: [9] },
];
const N = TASKS.length;

/** from・to は始まりと終わりの日。hit は、雨で 1 日のびた工程 */
interface Span { from: number; to: number; hit: boolean }
/** 前の工程の終わりから順に、始まりと終わりの日を出す */
function plan(rain: boolean): Span[] {
  const wet = WORK_DAYS.indexOf(RAIN), spans: { a: number; b: number; hit: boolean }[] = [];
  for (const t of TASKS) {
    const a = t.at ?? (t.after ? Math.max(...t.after.map((k) => spans[k].b)) + 1 : spans[t.during![0]].a + t.during![1]);
    const b = a + t.days - 1, hit = rain && !!t.outdoor && a <= wet && b >= wet;
    spans.push({ a, b: hit ? b + 1 : b, hit });
  }
  return spans.map(({ a, b, hit }) => ({ from: WORK_DAYS[a], to: WORK_DAYS[b], hit }));
}
export const DRY = plan(false);
const WET = plan(true), LATE = TASKS.map((_, i) => DRY[i].from !== WET[i].from || DRY[i].to !== WET[i].to);

/** 棒の中身。進みと、雨で休む日 */
const Inside = ({ task: t, span: { from, to, hit } }: { task: Task; span: Span }) => (
  <><i style={{ width: `${hit ? (t.done * t.days) / (t.days + 1) : t.done}%` }} />{hit && <i className="gantt__lost" style={{ left: `${((RAIN - from) / (to - from + 1)) * 100}%`, width: `${100 / (to - from + 1)}%` }} />}</>
);
const kindOf = (d: number, late: boolean) => (d === TODAY ? 'today' : d === RAIN ? (late ? 'wet' : 'rain') : undefined);

/** 工程表。雨で 1 日のばすと、休みの日を飛ばして後ろの工程が動く */
export function Schedule({ d, m }: BuiltProps) {
  const spans = d ? WET : DRY, end = N - 1;
  return (
    <>
      <Cap title="A現場 外壁の改修"><span>引渡し予定 {d && <><s>{day(DRY[end].to)}</s> </>}<b>{day(spans[end].to)}</b></span></Cap>
      {m ? <TwoWeeks spans={spans} late={d} /> : <Month spans={spans} late={d} />}
    </>
  );
}

interface Props { spans: Span[]; late: boolean }
function Month({ spans, late }: Props) {
  const x = (d: number) => `${(d / DAYS) * 100}%`, y = (row: number) => `${(row / N) * 100}%`;
  return (
    <div className="gantt" style={{ '--n': N } as CSSProperties}>
      <ul className="gantt__names">
        <li aria-hidden="true"><span>工種</span><span>担当</span><span>進み</span></li>
        {TASKS.map((t, i) => <li key={t.name} data-r className={late && LATE[i] ? 'hit' : undefined} data-done={t.done === 100 || undefined}><b>{t.name}</b><span>{t.crew}</span><span>{t.done}%</span><span className="sr">{day(spans[i].from)}から{day(spans[i].to)}まで</span></li>)}
      </ul>
      <div className="gantt__chart" aria-hidden="true">
        {Array.from({ length: DAYS }, (_, d) => (
          <div key={d} className="gantt__day" style={{ left: x(d), width: x(1) }} data-off={isOff(d) || undefined} data-monday={(d > 0 && week(d) === '月') || undefined} data-kind={kindOf(d, late)}><p><span>{d + 1}</span><span>{week(d)}</span></p><Sky d={d} /></div>
        ))}
        <div className="gantt__body">
          {TASKS.map((t, i) => {
            const { from, to } = spans[i], was = DRY[i];
            return (
              <div key={t.name} className="gantt__lane">
                {was.from !== from && <i className="gantt__was gh" style={{ left: x(was.from), width: x(was.to - was.from + 1) }} />}
                <div className={cls('gantt__bar', late && LATE[i] && 'hit')} data-r data-fs={`棒${i}`} data-done={t.done === 100 || undefined} style={{ left: `calc(${x(from)} + 1.5px)`, width: `calc(${x(to - from + 1)} - 3px)` }}><Inside task={t} span={spans[i]} />{t.done === 100 && <span>完了</span>}</div>
              </div>
            );
          })}
          <Links key={String(late)} spans={spans} x={x} y={y} late={late} />
          <i className="gantt__today" style={{ left: x(TODAY + 0.5) }} />
        </div>
      </div>
    </div>
  );
}

/** 工程のつながり。前の工程の終わりから、次の工程の頭へ下ろす */
function Links({ spans, x, y, late }: Props & { x(d: number): string; y(row: number): string }) {
  return (
    <div className={cls('gantt__links', late && 'new-line')}>
      {TASKS.flatMap(({ after = [], during }, i) => {
        const at = x(spans[i].from);
        return [
          ...after.map((k) => <i key={`${k}-${i}`} style={{ left: x(spans[k].to + 1), top: y(k + 0.5), width: `calc(${at} - ${x(spans[k].to + 1)} + var(--u) * 7)`, height: `calc(${y(i - k)} - var(--bar) / 2 - 2px)` }} />),
          during && <i key={`${i}-during`} style={{ left: at, top: `calc(${y(during[0] + 0.5)} + var(--bar) / 2)`, width: 'calc(var(--u) * 7)', height: `calc(${y(i - during[0])} - var(--bar) - 2px)`, borderTop: 0 }} />,
          (after.length > 0 || during) && <b key={i} style={{ left: at, top: `calc(${y(i + 0.5)} - var(--bar) / 2 - var(--u) * 6.5)` }} />,
        ];
      })}
    </div>
  );
}

/** 狭い画面で出す 2 週間。今週の月曜から */
const FIRST = TODAY - ((new Date(2027, 2, TODAY + 1).getDay() + 6) % 7), SPAN = 14, WEEKS = Array.from({ length: SPAN }, (_, k) => FIRST + k);
const short = ({ from, to }: Span) => (from === to ? `3/${from + 1}` : `3/${from + 1}〜3/${to + 1}`);
/** 狭い画面。工種と日付を上に、棒を下に置く */
function TwoWeeks({ spans, late }: Props) {
  const x = (d: number) => `${((d - FIRST) / SPAN) * 100}%`, w = (days: number) => `${(days / SPAN) * 100}%`;
  const ground = WEEKS.filter((d) => isOff(d) || d === RAIN).map((d) => <i key={d} className="gantt__day" data-off={isOff(d) || undefined} data-kind={d === RAIN ? 'rain' : undefined} style={{ left: x(d), width: w(1) }} />);
  return (
    <div className="gantt2">
      <div className="gantt2__days">{ground}{WEEKS.map((d) => <p key={d} data-kind={kindOf(d, late)} style={{ left: x(d), width: w(1) }}><span>{d + 1}</span><span>{week(d)}</span><Sky d={d} /></p>)}</div>
      <ul>
        {TASKS.map((t, i) => {
          const span = spans[i], hit = late && DRY[i].to !== span.to, from = Math.max(span.from, FIRST), to = Math.min(span.to, FIRST + SPAN - 1);
          return (
            <li key={t.name} data-r className={hit ? 'hit' : undefined}>
              <p><b>{t.name}</b><span>{t.crew}</span><span className={hit ? 'mv' : undefined}>{t.done === 100 && '完了 '}{short(span)}</span></p>
              {from <= to && <div className="gantt2__track">{ground}<div className="gantt__bar" data-fs={`棒${i}`} data-done={t.done === 100 || undefined} style={{ left: `calc(${x(from)} + 1px)`, width: `calc(${w(to - from + 1)} - 2px)` }}><Inside task={t} span={{ ...span, from, to }} /></div></div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
