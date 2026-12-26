import { MARKS, MockFrame, Sign, useRun } from './parts';
import type { MockProps } from './types';

/** 点が地図の端で切れないように、内側へ寄せる */
const inset = (v: number) => 7 + v * 0.86;

/** 場所と回る順番。押すと、順番に線で結ばれる（順番の無い地図では、注意の点だけが残る） */
export function MapMock({ title, touch, mock: { route, points } }: MockProps<'map'>) {
  const run = useRun(points.length);
  const spots = points.map((p) => ({ ...p, x: inset(p.x), y: inset(p.y) })), warn = points.filter((p) => p.state === 'warn').length;
  // 道は、点から点へ横・縦の順に通る。背景の道と回る線が同じ所を通る
  const legs = spots.slice(1).map((to, i) => ({ from: spots[i], to }));
  const names = (list: typeof points) => list.map((p) => p.name).join('、');
  return (
    <MockFrame kind="map" title={title} touch={touch} run={run} warn={!route && warn > 0}
      before={route ? `${points.length} か所を回る順番が、まだ決まっていません` : `${points.length} か所の今の様子です`}
      after={route ? `${points.length} か所を回る順番が決まりました` : warn ? `${points.length} か所のうち、気を付ける ${warn} か所だけを残しました` : `${points.length} か所とも、気を付ける所はありません`}>
      <div className="mk-map__view" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="mk-map__block" d="M3 4h11v13H3zM17 5h8v9h-8zM40 3h13v11H40zM57 6h7v14h-7zM80 4h15v12H80zM4 30h9v16H4zM22 27h12v13H22zM44 26h9v17h-9zM66 30h14v11H66zM88 26h9v20h-9zM6 58h13v11H6zM27 54h8v16h-8zM46 55h15v10H46zM70 53h9v15h-9zM86 58h11v9H86zM5 80h9v14H5zM20 78h14v11H20zM42 80h9v14h-9zM58 77h13v14H58zM80 79h15v13H80z" />
          <path className="mk-map__river" d="M-4 72C18 60 24 92 48 78S78 40 104 52" />
          <path className="mk-map__road" data-wide d="M-2 48C30 44 60 54 102 34M36-2C40 40 34 70 40 102M76-2C72 30 80 70 74 102" />
          <path className="mk-map__road" d={legs.map(({ from: a, to: b }) => `M${a.x} ${a.y}H${b.x}V${b.y}`).join('')} />
        </svg>
        {route && legs.map(({ from: a, to: b }, i) => (
          <span key={i} className="mk-map__leg" data-on={i + 1 < run.done || undefined}>
            <i style={{ left: `${Math.min(a.x, b.x)}%`, top: `${a.y}%`, width: `${Math.abs(b.x - a.x)}%`, transformOrigin: b.x > a.x ? 'left' : 'right' }} />
            <i style={{ left: `${b.x}%`, top: `${Math.min(a.y, b.y)}%`, height: `${Math.abs(b.y - a.y)}%`, transformOrigin: b.y > a.y ? 'top' : 'bottom' }} />
          </span>
        ))}
        {spots.map((p, i) => <span key={i} className="mk-map__pin" data-state={p.state} data-seen={i < run.done ? (route ? 'route' : p.state === 'warn' ? 'warn' : 'rest') : undefined} style={{ left: `${p.x}%`, top: `${p.y}%` }}>{route && i < run.done ? <b>{i + 1}</b> : <Sign is={MARKS[p.state].is} />}</span>)}
      </div>
      <ol>
        {points.map((p, i) => (
          <li key={i} data-state={p.state} data-seen={i < run.done ? (route ? 'route' : p.state === 'warn' ? 'warn' : 'rest') : undefined}>
            <i>{route && i < run.done ? i + 1 : <Sign is={MARKS[p.state].is} />}</i>
            <div><b>{p.name}</b><small>{p.note}</small></div>
            <small>{MARKS[p.state].label}</small>
          </li>
        ))}
      </ol>
      <p className="sr-only">{run.end && (route ? `回る順番は、${names(points)}です。` : warn ? `気を付ける所は、${names(points.filter((p) => p.state === 'warn'))}です。` : '')}</p>
    </MockFrame>
  );
}
