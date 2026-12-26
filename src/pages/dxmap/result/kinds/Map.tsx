import { Fragment } from 'react';
import { Row, Sign, Val, cls, pair, pc, uniq } from '../parts';
import type { KindProps, Mark, MockData, SignKind } from '../types';

type Place = MockData['map']['points'][number];
const SIGNS: Record<Mark, SignKind> = { done: 'ok', now: 'now', plan: 'plan', warn: 'ng' }, STATES: Record<Mark, string> = { done: '済み', now: '進行中', plan: '予定', warn: '注意' };
const CITY = 'M3 4h11v13H3zM17 5h8v9h-8zM40 3h13v11H40zM57 6h7v14h-7zM80 4h15v12H80zM4 30h9v16H4zM22 27h12v13H22zM44 26h9v17h-9zM66 30h14v11H66zM88 26h9v20h-9zM6 58h13v11H6zM27 54h8v16h-8zM46 55h15v10H46zM70 53h9v15h-9zM86 58h11v9H86zM5 80h9v14H5zM20 78h14v11H20zM42 80h9v14h-9zM58 77h13v14H58zM80 79h15v13H80z';
/** 地の絵。町 / 間取り / 採石場の段 */
const GROUNDS = {
  town: [['ct', CITY], ['rv', 'M-4 72C18 60 24 92 48 78S78 40 104 52']],
  floor: [['rm', 'M4 5H96V95H4z'], ['wa', 'M4 5H96V95H4zM4 38H30M4 66H26M30 5V24M52 5V26M74 5V24M44 95V74M66 95V78M84 52H96M40 48H52V66H40z']],
  pit: [['st', 'M-2 20C16 6 40 4 62 8S96 22 102 30M-2 34C16 18 38 16 58 20S88 34 102 46M-2 50C14 32 36 28 54 32S80 46 102 62M-2 66C12 48 34 40 50 44S72 58 88 78 98 94 102 96'], ['pd', 'M50 88C56 78 74 78 80 85S76 97 64 97 46 95 50 88z']],
} as const;
const spot = (p: Place) => [10 + p.x * 0.8, 12 + p.y * 0.76] as const;

/** 場所と回る順番 */
export function Map({ b, a, d }: KindProps<'map'>) {
  const { ground, route } = b, before = uniq(b.points, (p) => p.name);
  // 並び替えただけの行は、値が同じでも「順番が変わった」ので印を付ける
  const list = pair(b.points, a.points, (p) => p.name, d).map((r) => (d && route && before.indexOf(r.k) !== r.at ? { ...r, hit: true } : r));
  const legs = (points: Place[]) => points.slice(1).map((q, i) => { const [x, y] = spot(points[i]), [u, v] = spot(q); return { k: `${points[i].name}>${q.name}`, d: ground === 'pit' ? `M${x} ${y}L${u} ${v}` : `M${x} ${y}H${u}V${v}` }; });
  const old = legs(b.points), now = legs(list.map((r) => r.it)), has = (legs: { k: string }[], k: string) => legs.some((y) => y.k === k);
  return (
    <div className="k-map">
      <div className={`vw ${ground}`} aria-hidden="true">
        <svg data-fs="図" viewBox="0 0 100 100" preserveAspectRatio="none">
          {GROUNDS[ground].map(([name, path]) => <path key={name} className={name} d={path} />)}
          {ground !== 'pit' && <path className="rd" d={[...old, ...legs(a.points)].map((x) => x.d).join('')} />}
          {route && <Fragment>
            {d && old.filter((x) => !has(now, x.k)).map((x) => <path key={`前${x.k}`} className="was-line" d={x.d} />)}
            {now.map((x) => <path key={x.k} className={cls('lg', d && !has(old, x.k) && 'new-line')} d={x.d} />)}
          </Fragment>}
        </svg>
        {list.map((r) => { const [x, y] = spot(r.it); return <span key={r.k} className={cls('pin', r.it.state, r.hit && 'hit')} data-r data-f={`点${r.k}`} style={{ left: pc(x), top: pc(y) }}><b>{r.at + 1}</b></span>; })}
      </div>
      <div className="ls">
        {list.map((r) => (
          <Row key={r.k} r={r} className={r.it.state === 'warn' ? 'x' : ''}>
            <span className="no" data-f={`番${r.k}`}>{r.at + 1}</span>
            <div><b className="nm" data-f={`名${r.k}`}>{r.it.name}</b><Val k={`記${r.k}`} was={r.b?.note} now={r.a?.note} d={d} className="nt" /></div>
            <span className={cls('mk s13', r.it.state === 'warn' ? 'warn' : 'i2')} data-f={`状${r.k}`}><Sign is={SIGNS[r.it.state]} />{STATES[r.it.state]}</span>
          </Row>
        ))}
      </div>
    </div>
  );
}
