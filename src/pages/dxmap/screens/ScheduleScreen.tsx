import { useState } from 'react';
import { ScreenFrame, jp } from './ScreenFrame';

const DAYS = ['月', '火', '水', '木', '金', '月', '火', '水', '木', '金'];
/** 何日目から何日間 */
const WORKS = [
  { name: '足場の組立', from: 0, days: 2, done: true },
  { name: '躯体工事', from: 2, days: 3 },
  { name: '外壁塗装', from: 4, days: 2 },
  { name: '設備工事', from: 5, days: 3 },
  { name: '完成検査', from: 8, days: 1 },
];

/** 工程表。「雨で 1 日のばす」を押すと、残りの工事が順に 1 日ずれる */
export function ScheduleScreen() {
  const [rain, setRain] = useState(false);
  return (
    <ScreenFrame title="ビル改修工事" action={<button type="button" onClick={() => setRain(!rain)}>{rain ? '元に戻す' : '雨で 1 日のばす'}</button>}>
      <div className="gantt">
        <div className="gantt__days"><b>工事</b><span>{DAYS.map((d, i) => <i key={i}>{d}</i>)}</span></div>
        {WORKS.map((w, i) => (
          <div key={w.name}>
            <b>{w.name}</b>
            <span>
              <em data-short={w.days === 1 || undefined} data-state={w.done ? 'done' : rain ? 'moved' : undefined}
                style={{ left: `${(w.from + (rain && !w.done ? 1 : 0)) * 10}%`, width: `${w.days * 10}%`, transitionDelay: `${i * 70}ms` }}>
                {w.done ? '完了' : rain ? '+1日' : ''}
              </em>
            </span>
          </div>
        ))}
      </div>
      <p className="scr__result" role="status" data-on={rain || undefined}>{jp(rain ? '残りの 4 つの工事をずらし、現場の 6 人のスマホに知らせました' : 'ボタンを押すと、残りの工事がまとめてずれます')}</p>
    </ScreenFrame>
  );
}
