import { ticksOf, type Which } from '../../three/dxmap/gate';
import './ring.css';

/** 四つ角の並びと、それを囲む四角。目の外へ、光のにじみの分だけ広げる */
const draw = (which: Which) => {
  const ticks = ticksOf(which), all = ticks.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), pad = (Math.max(...xs) - Math.min(...xs)) * 0.06, left = Math.min(...xs) - pad, top = Math.min(...ys) - pad, n = (v: number) => v.toFixed(4);
  return { ticks: ticks.map((t) => t.map((p) => p.map(n).join()).join(' ')), left: n(left), top: n(top), wide: n(Math.max(...xs) + pad - left), tall: n(Math.max(...ys) + pad - top) };
};
const RINGS = { orrery: draw('orrery'), palm: draw('palm') };

/** 読み込みの輪。出す・灯す・満たすは、gate.ts が html の属性で決める */
export function Ring({ which }: { which: Which }) {
  const { ticks, left, top, wide, tall } = RINGS[which];
  return (
    <div className="dxm-gate" data-which={which} role="progressbar" aria-label="読み込んでいます" aria-valuemin={0} aria-valuemax={100} style={{ '--l': left, '--t': top, '--w': wide, '--h': tall } as React.CSSProperties}>
      <svg viewBox={`${left} ${top} ${wide} ${tall}`} aria-hidden="true">{ticks.map((points, i) => <polygon key={i} points={points} style={{ '--i': i } as React.CSSProperties} />)}</svg>
      <p aria-hidden="true">読み込んでいます</p>
    </div>
  );
}
