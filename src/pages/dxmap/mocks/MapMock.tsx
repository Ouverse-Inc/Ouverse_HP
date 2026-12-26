import { compare } from './change';
import { Edit, MARKS, MockFrame, Sign, rowMarks, useRun, vars } from './parts';
import type { MockData, MockProps } from './types';

type Point = MockData['map']['points'][number];
/** 点が地図の端で切れないように、内側へ寄せる */
const inset = (p: Point) => ({ ...p, x: 11 + p.x * 0.78, y: 11 + p.y * 0.78 });
/** 道は、点から点へ横・縦の順に通る。背景の道と回る線が同じ所を通る */
const legsOf = (points: Point[]) => points.slice(1).map((to, i) => ({ key: `${points[i].name}→${to.name}`, a: points[i], b: to }));

/** 場所と回る順番。開くと、順番に線で結ばれる。押すと、変わった点の印が替わり、順番が変わった所だけ線を引き直す */
export function MapMock(props: MockProps<'map'>) {
  const { mock } = props, next = props.after?.mock ?? mock, { route } = mock, total = mock.points.length;
  const points = compare(mock.points, next.points, (p) => p.name);
  const run = useRun(props, { show: total, turns: points.turns });
  const list = points.list(run), spots = list.map((p) => ({ ...p, spot: inset(p.it) })), warn = mock.points.filter((p) => p.state === 'warn').length;
  const rest = list.filter((p) => p.it.state !== 'done').length, care = list.filter((p) => p.it.state === 'warn').length;
  const legs = legsOf(spots.map((p) => p.spot)), first = legsOf(mock.points.map(inset)), same = (x: typeof legs, key: string) => x.some((l) => l.key === key);
  const added = legs.filter((l) => !same(first, l.key));
  const names = (of: Point[]) => of.map((p) => p.name).join('、');
  /** after の無い画面で、押した後に点の見え方が替わる */
  const seen = (i: number, state: Point['state']) => (run.live || i >= run.shown ? undefined : route ? 'route' : state === 'warn' ? 'warn' : 'rest');
  const numbered = (i: number) => route && (run.live || i < run.shown);
  const leg = ({ key, a, b }: (typeof legs)[number], is: object) => (
    <span key={key} className="mk-map__leg" {...is}>
      <i style={{ left: `${Math.min(a.x, b.x)}%`, top: `${a.y}%`, width: `${Math.abs(b.x - a.x)}%`, transformOrigin: b.x > a.x ? 'left' : 'right' }} />
      <i style={{ left: `${b.x}%`, top: `${Math.min(a.y, b.y)}%`, height: `${Math.abs(b.y - a.y)}%`, transformOrigin: b.y > a.y ? 'top' : 'bottom' }} />
    </span>
  );
  return (
    <MockFrame kind="map" screen={props} run={run} head={route ? (rest ? `${list.length} か所・残り ${rest} か所` : `${list.length} か所とも済み`) : care ? `${list.length} か所・注意 ${care} か所` : `${list.length} か所・注意なし`} warn={!route && warn > 0}
      before={route ? `${total} か所を回る順番が、まだ決まっていません` : `${total} か所の今の様子です`}
      result={route ? `${total} か所を回る順番が決まりました` : warn ? `${total} か所のうち、注意の ${warn} か所だけを残しました` : `${total} か所とも、注意する所はありません`}>
      <div className="mk-map__view" data-route={route || undefined} aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="mk-map__block" d="M3 4h11v13H3zM17 5h8v9h-8zM40 3h13v11H40zM57 6h7v14h-7zM80 4h15v12H80zM4 30h9v16H4zM22 27h12v13H22zM44 26h9v17h-9zM66 30h14v11H66zM88 26h9v20h-9zM6 58h13v11H6zM27 54h8v16h-8zM46 55h15v10H46zM70 53h9v15h-9zM86 58h11v9H86zM5 80h9v14H5zM20 78h14v11H20zM42 80h9v14h-9zM58 77h13v14H58zM80 79h15v13H80z" />
          <path className="mk-map__river" d="M-4 72C18 60 24 92 48 78S78 40 104 52" />
          <path className="mk-map__road" data-wide d="M-2 48C30 44 60 54 102 34M36-2C40 40 34 70 40 102M76-2C72 30 80 70 74 102" />
          <path className="mk-map__road" d={[...first, ...legsOf(next.points.map(inset))].map(({ a, b }) => `M${a.x} ${a.y}H${b.x}V${b.y}`).join('')} />
        </svg>
        {route && run.changed > 0 && first.filter((l) => !same(legs, l.key)).map((l) => leg(l, { 'data-was': '' }))}
        {route && legs.map((l, i) => leg(l, { 'data-on': run.full || i + 1 < run.shown || undefined, 'data-new': added.includes(l) || undefined, style: vars({ '--k': added.indexOf(l) }) }))}
        {spots.map(({ key, was, it, hit }) => hit && was && (was.x !== it.x || was.y !== it.y) && <span key={`前 ${key}`} className="mk-map__from" style={{ left: `${inset(was).x}%`, top: `${inset(was).y}%` }} />)}
        {spots.map(({ key, it, hit, spot }, i) => <span key={key} className="mk-map__pin" data-state={it.state} data-seen={seen(i, it.state)} data-hit={hit || undefined} style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>{numbered(i) ? <b>{i + 1}</b> : <Sign is={MARKS[it.state].is} />}</span>)}
      </div>
      <ol>
        {list.map((row, i) => {
          const { key, was, it: p, hit } = row;
          return (
            <li key={key} {...rowMarks(row)} data-state={p.state} data-seen={seen(i, p.state)} data-hit={hit || undefined}>
              <i>{numbered(i) ? i + 1 : <Sign is={MARKS[p.state].is} />}</i>
              <div><b>{p.name}</b><small><Edit was={was?.note} hit={hit} room={13}>{p.note}</Edit></small></div>
              <small>{run.live && numbered(i) && <Sign is={MARKS[p.state].is} />}{MARKS[p.state].label}</small>
            </li>
          );
        })}
      </ol>
      <p className="sr-only">{run.full && (route ? `回る順番は、${names(list.map((p) => p.it))}です。` : warn ? `注意する所は、${names(list.map((p) => p.it).filter((p) => p.state === 'warn'))}です。` : '')}</p>
    </MockFrame>
  );
}
