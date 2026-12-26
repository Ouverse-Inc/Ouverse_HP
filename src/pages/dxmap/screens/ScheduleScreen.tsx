import { useState, type CSSProperties } from 'react';
import { GoButton, ScreenFrame, day as dayOf, useWide, weekday } from './ScreenFrame';
import { Sky, type Weather } from './marks';

/** 日は 0 始まり（0 = 3 月 1 日） */
const DAYS = 31, TODAY = 10, RAIN = 11, HOLIDAY = 21;
const day = (d: number) => dayOf(3, d + 1), isOff = (d: number) => d === HOLIDAY || '土日'.includes(weekday(3, d + 1));
const WORK_DAYS = Array.from({ length: DAYS }, (_, d) => d).filter((d) => !isOff(d));
/** 7 日先までの天気 */
const WEATHER = [...'sscssscsscsrccssss'].map((c): Weather => (c === 's' ? 'sun' : c === 'c' ? 'cloud' : 'rain'));

interface Task {
  name: string; crew: string;
  /** かかる営業日と、進み（%） */
  days: number; done: number;
  /** 始まり。at: 何営業日目か / after: 前の工程が全部終わった翌営業日 / during: [工程, その何日目] から重ねて始める */
  at?: number; after?: number[]; during?: [number, number];
  /** 外の作業は、雨の日の分だけ 1 日のびる */
  outdoor?: boolean;
}
const TASKS: Task[] = [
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

/** 前の工程の終わりから順に、始まりと終わりの日を出す */
function plan(rain: boolean) {
  const wet = WORK_DAYS.indexOf(RAIN), spans: { a: number; b: number; hit: boolean }[] = [];
  for (const t of TASKS) {
    const a = t.at ?? (t.after ? Math.max(...t.after.map((k) => spans[k].b)) + 1 : spans[t.during![0]].a + t.during![1]);
    const b = a + t.days - 1, hit = rain && !!t.outdoor && a <= wet && b >= wet;
    spans.push({ a, b: hit ? b + 1 : b, hit });
  }
  return spans.map(({ a, b, hit }) => ({ from: WORK_DAYS[a], to: WORK_DAYS[b], hit }));
}
const DRY = plan(false), WET = plan(true);
/** 動きの遅れ（ms）。上の工程から順に押されて見えるようにする */
const DELAY = [0, 0, 0, 60, 0, 170, 250, 310, 370, 430, 490];

/** 工程表。雨で 1 日のばすと、休みの日を飛ばして後ろの工程が順に動く。狭い画面では 1 週間分ずつ出す */
export function ScheduleScreen() {
  const wide = useWide();
  const [rain, setRain] = useState(false);
  const [moved, setMoved] = useState(false);
  const [week, setWeek] = useState(1);
  const now = rain ? WET : DRY, first = wide ? 0 : week * 7, count = wide ? DAYS : 7;
  const x = (d: number) => `${((d - first) / count) * 100}%`, w = (days: number) => `${(days / count) * 100}%`, y = (row: number) => `${(row / N) * 100}%`;
  const end = now[N - 1].to;
  return (
    <ScreenFrame title="A現場 外壁の改修"
      meta={<span>引渡し予定 {rain && <><s>{day(DRY[N - 1].to)}</s> </>}<b>{day(end)}</b></span>}
      action={<GoButton done={rain} width={182} onClick={() => { setRain(!rain); setMoved(true); }}><Sky is="rain" />雨で1日のばす</GoButton>}>
      {!wide && (
        <div className="gantt-week">
          <button type="button" aria-label="前の週" disabled={!week} onClick={() => setWeek(week - 1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.5 3 4.5 8l5 5" /></svg></button>
          <b>{day(first)}〜{day(first + 6)}</b>
          <button type="button" aria-label="次の週" disabled={week === 4} onClick={() => setWeek(week + 1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6.5 3 5 5-5 5" /></svg></button>
        </div>
      )}
      <div className="gantt" style={{ '--n': N } as CSSProperties}>
        <ul className="gantt__names">
          <li aria-hidden="true"><span>工種</span><span>担当</span><span>進み</span></li>
          {TASKS.map((t, i) => (
            <li key={t.name} data-done={t.done === 100 || undefined}>
              <b>{t.name}</b><span>{t.crew}</span><span>{t.done}%</span>
              <span className="sr-only">{day(now[i].from)}から{day(now[i].to)}まで</span>
            </li>
          ))}
        </ul>
        <div className="gantt__chart" key={wide ? 'month' : week} aria-hidden="true" data-moved={moved || undefined}>
          {Array.from({ length: count }, (_, k) => first + k).map((d) => (
            <div key={d} className="gantt__day" style={{ left: x(d), width: w(1) }} data-off={isOff(d) || undefined} data-monday={weekday(3, d + 1) === '月' || undefined} data-kind={d === TODAY ? 'today' : d === RAIN ? (rain ? 'wet' : 'rain') : undefined}>
              <p><span>{new Date(2027, 2, d + 1).getDate()}</span><span>{weekday(3, d + 1)}</span></p>
              {WEATHER[d] && <Sky is={WEATHER[d]} />}
            </div>
          ))}
          <div className="gantt__body">
            {TASKS.map((t, i) => {
              const { from, to, hit } = now[i], days = to - from + 1, was = DRY[i], late = was.from !== from, seen = to >= first && from < first + count;
              return (
                <div key={t.name} className="gantt__lane">
                  {late && <i className="gantt__was" style={{ left: x(was.from), width: w(was.to - was.from + 1) }} />}
                  {seen && <div className="gantt__bar" data-done={t.done === 100 || undefined} style={{ left: `calc(${x(from)} + 1.5px)`, width: `calc(${w(days)} - 3px)`, transitionDelay: `${DELAY[i]}ms` }}>
                    <i style={{ width: `${hit ? (t.done * t.days) / (t.days + 1) : t.done}%` }} />
                    {hit && <i className="gantt__lost" style={{ left: `${((RAIN - from) / days) * 100}%`, width: `${100 / days}%` }} />}
                    {t.done === 100 && <span>完了</span>}
                  </div>}
                  {/* 1 週間分のとき、この週に棒の無い工種は、日付だけを書く */}
                  {!wide && to < first && <small>{day(to)}まで</small>}
                  {!wide && from >= first + 7 && <small data-late={late || undefined}>{day(from)}から</small>}
                </div>
              );
            })}
            {wide && <Links key={String(rain)} spans={now} x={x} y={y} />}
            <i className="gantt__today" style={{ left: x(TODAY + 0.5) }} />
          </div>
        </div>
      </div>
    </ScreenFrame>
  );
}

/** 工程のつながり。前の工程の終わりから、次の工程の頭へ下ろす */
function Links({ spans, x, y }: { spans: typeof DRY; x(d: number): string; y(row: number): string }) {
  return (
    <div className="gantt__links">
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
